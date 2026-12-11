/**
 * Graceful Canvas 2D fallback renderer when WebGPU (`navigator.gpu`) is unavailable
 * (e.g., headless Chromium, Safari without WebGPU, or software renderers).
 *
 * Mirrors the TypeGPU shader's warm linen aesthetic (#f5f0e8), ocean-navy/teal/amber
 * section washes, flowing topographic iso-contour ribbons, and interactive pointer/card glow.
 */

export interface FallbackFrameState {
	width: number;
	height: number;
	time: number;
	scroll: number;
	scrollVel: number;
	pointerX: number;
	pointerY: number;
	pointerSpeed: number;
	focusX: number;
	focusY: number;
	focusStrength: number;
	accentPhase: number;
	reducedMotion: boolean;
}

const ACCENT_PALETTE: [number, number, number][] = [
	[43, 92, 138], // Hero: #2b5c8a
	[47, 100, 158], // Atlassian: #2f649e
	[46, 130, 148], // Chartio: #2e8294
	[181, 116, 74] // Two Six Labs: #b5744a
];

function lerp(a: number, b: number, t: number): number {
	return a + (b - a) * t;
}

export function sampleAccentRGB(phase: number): [number, number, number] {
	const clamped = Math.max(0, Math.min(ACCENT_PALETTE.length - 1, phase));
	const idx = Math.min(Math.floor(clamped), ACCENT_PALETTE.length - 2);
	const frac = clamped - idx;
	const a = ACCENT_PALETTE[idx];
	const b = ACCENT_PALETTE[idx + 1];
	return [
		Math.round(lerp(a[0], b[0], frac)),
		Math.round(lerp(a[1], b[1], frac)),
		Math.round(lerp(a[2], b[2], frac))
	];
}

export interface Fallback2DRenderer {
	resize(cssWidth: number, cssHeight: number, dpr: number): void;
	render(state: FallbackFrameState): void;
	destroy(): void;
}

export function createFallback2DRenderer(canvas: HTMLCanvasElement): Fallback2DRenderer | null {
	const ctx = canvas.getContext('2d', { alpha: false });
	if (!ctx) return null;

	let dpr = 1;

	return {
		resize(cssWidth, cssHeight, nextDpr) {
			dpr = Math.min(nextDpr || 1, 2);
			const w = Math.max(1, Math.round(cssWidth * dpr));
			const h = Math.max(1, Math.round(cssHeight * dpr));
			if (canvas.width !== w || canvas.height !== h) {
				canvas.width = w;
				canvas.height = h;
			}
		},

		render(state) {
			const w = Math.max(1, state.width);
			const h = Math.max(1, state.height);
			const t = state.reducedMotion ? 1.4 : state.time;

			ctx.save();
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

			// Warm archival linen base gradient
			const baseGrad = ctx.createLinearGradient(0, 0, 0, h);
			baseGrad.addColorStop(0, '#f5f0e8');
			baseGrad.addColorStop(1, '#efe8db');
			ctx.fillStyle = baseGrad;
			ctx.fillRect(0, 0, w, h);

			const [r, g, b] = sampleAccentRGB(state.accentPhase);

			// Ambient atmospheric light-field blooms
			const bloom1X = w * (0.24 + Math.sin(t * 0.14) * 0.08);
			const bloom1Y = h * (0.28 + Math.cos(t * 0.11 + state.scroll * 2.2) * 0.1);
			const rad1 = Math.max(w, h) * 0.58;
			const g1 = ctx.createRadialGradient(bloom1X, bloom1Y, 0, bloom1X, bloom1Y, rad1);
			g1.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.11)`);
			g1.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, 0.035)`);
			g1.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
			ctx.fillStyle = g1;
			ctx.fillRect(0, 0, w, h);

			const bloom2X = w * (0.78 + Math.cos(t * 0.12) * 0.07);
			const bloom2Y = h * (0.68 - Math.sin(t * 0.09 + state.scroll * 1.8) * 0.12);
			const rad2 = Math.max(w, h) * 0.52;
			const g2 = ctx.createRadialGradient(bloom2X, bloom2Y, 0, bloom2X, bloom2Y, rad2);
			g2.addColorStop(0, 'rgba(74, 149, 168, 0.09)');
			g2.addColorStop(0.6, 'rgba(74, 149, 168, 0.025)');
			g2.addColorStop(1, 'rgba(74, 149, 168, 0)');
			ctx.fillStyle = g2;
			ctx.fillRect(0, 0, w, h);

			// Interactive pointer aura
			const px = state.pointerX * w;
			const py = state.pointerY * h;
			const ptrRadius = Math.max(w, h) * (0.26 + Math.min(state.pointerSpeed * 0.08, 0.1));
			const gp = ctx.createRadialGradient(px, py, 0, px, py, ptrRadius);
			gp.addColorStop(
				0,
				`rgba(${r}, ${g}, ${b}, ${0.08 + Math.min(state.pointerSpeed * 0.04, 0.06)})`
			);
			gp.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
			ctx.fillStyle = gp;
			ctx.fillRect(0, 0, w, h);

			// Hovered project card light-well
			if (state.focusStrength > 0.01) {
				const fx = state.focusX * w;
				const fy = state.focusY * h;
				const fr = Math.max(w, h) * 0.34;
				const gf = ctx.createRadialGradient(fx, fy, 0, fx, fy, fr);
				gf.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${(0.13 * state.focusStrength).toFixed(3)})`);
				gf.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
				ctx.fillStyle = gf;
				ctx.fillRect(0, 0, w, h);
			}

			// Flowing topographic iso-contour ribbons
			const lineCount = 11;
			const stepX = Math.max(24, Math.round(w / 40));
			ctx.lineWidth = 1.1;

			for (let i = 0; i < lineCount; i++) {
				const ratio = (i + 0.5) / lineCount;
				const baseY = ratio * h;
				const alpha = 0.05 + Math.sin(ratio * Math.PI) * 0.055;
				ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
				ctx.beginPath();

				for (let x = -stepX; x <= w + stepX; x += stepX) {
					const nx = x / w;
					const wave1 = Math.sin(nx * 4.2 + t * 0.32 + i * 0.65 + state.scroll * 2.4) * 24;
					const wave2 = Math.cos(nx * 7.8 - t * 0.22 + i * 1.15) * 11;
					const dx = x - px;
					const dy = baseY - py;
					const distSq = dx * dx + dy * dy;
					const pointerBend = Math.exp(-distSq / 52000) * (dy >= 0 ? 18 : -18);
					const y = baseY + wave1 + wave2 + pointerBend;

					if (x === -stepX) {
						ctx.moveTo(x, y);
					} else {
						ctx.lineTo(x, y);
					}
				}
				ctx.stroke();
			}

			ctx.restore();
		},

		destroy() {
			// Nothing to release for Canvas 2D context
		}
	};
}
