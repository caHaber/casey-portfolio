import { sampleAccentRGB } from './motion';

/**
 * Graceful Canvas 2D fallback renderer for the sticky top header's optical horizon strip.
 * Mirrors `headerShader.ts` (warm hairline, scroll-progress filament + meniscus, pointer refraction)
 * with zero console errors when WebGPU is unavailable.
 */

export interface HeaderFallbackState {
	width: number;
	height: number;
	scrollProgress: number;
	scrollVel: number;
	accentPhase: number;
	pointerX: number;
	pointerProximity: number;
	scrolledPresence: number;
	reducedMotion: boolean;
}

export interface HeaderFallback2DRenderer {
	resize(cssWidth: number, cssHeight: number, dpr: number): void;
	render(state: HeaderFallbackState): void;
	destroy(): void;
}

export function createHeaderFallback2DRenderer(
	canvas: HTMLCanvasElement
): HeaderFallback2DRenderer | null {
	const ctx = canvas.getContext('2d', { alpha: true });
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
			const progress = Math.max(0, Math.min(1, state.scrollProgress));
			const [r, g, b] = sampleAccentRGB(state.accentPhase);

			ctx.save();
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			ctx.clearRect(0, 0, w, h);

			const hairlineY = h - 1;

			// Archival warm-ink structural hairline
			const baseAlpha = 0.12 + state.scrolledPresence * 0.16;
			ctx.fillStyle = `rgba(138, 124, 102, ${baseAlpha.toFixed(3)})`;
			ctx.fillRect(0, hairlineY, w, 1);

			// Scroll-progress optical filament + subtle upward horizon glow
			if (progress > 0.002) {
				const progW = progress * w;

				const bloomGrad = ctx.createLinearGradient(0, 0, 0, h);
				bloomGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0)`);
				bloomGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0.14)`);
				ctx.fillStyle = bloomGrad;
				ctx.fillRect(0, 0, progW, h);

				const lineGrad = ctx.createLinearGradient(0, 0, Math.max(1, progW), 0);
				lineGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.45)`);
				lineGrad.addColorStop(0.78, `rgba(${r}, ${g}, ${b}, 0.78)`);
				lineGrad.addColorStop(1, 'rgba(212, 163, 115, 0.82)');
				ctx.fillStyle = lineGrad;
				ctx.fillRect(0, hairlineY - 0.25, progW, 1.25);

				// Leading refractive meniscus bead (vertically attenuated so it never clips at y=0)
				if (state.scrolledPresence > 0.02) {
					const tipRadius = 28;
					ctx.save();
					ctx.translate(progW, h);
					ctx.scale(1, Math.min(0.28, (h * 0.92) / tipRadius));
					const tipGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, tipRadius);
					tipGrad.addColorStop(
						0,
						`rgba(255, 253, 248, ${(0.52 * state.scrolledPresence).toFixed(3)})`
					);
					tipGrad.addColorStop(
						0.38,
						`rgba(${r}, ${g}, ${b}, ${(0.28 * state.scrolledPresence).toFixed(3)})`
					);
					tipGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
					ctx.fillStyle = tipGrad;
					ctx.beginPath();
					ctx.arc(0, 0, tipRadius, 0, Math.PI * 2);
					ctx.fill();
					ctx.restore();
				}
			}

			// Pointer proximity caustic falloff along the header bar (elliptical to melt into glass)
			if (state.pointerProximity > 0.01) {
				const px = state.pointerX * w;
				const spread = Math.max(120, w * 0.16);
				ctx.save();
				ctx.translate(px, h);
				ctx.scale(1, Math.min(0.08, (h * 0.92) / spread));
				const ptrGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, spread);
				ptrGrad.addColorStop(
					0,
					`rgba(255, 253, 248, ${(0.42 * state.pointerProximity).toFixed(3)})`
				);
				ptrGrad.addColorStop(
					0.32,
					`rgba(${r}, ${g}, ${b}, ${(0.3 * state.pointerProximity).toFixed(3)})`
				);
				ptrGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
				ctx.fillStyle = ptrGrad;
				ctx.beginPath();
				ctx.arc(0, 0, spread, 0, Math.PI * 2);
				ctx.fill();
				ctx.restore();
			}

			ctx.restore();
		},

		destroy() {
			// Nothing to release for Canvas 2D context
		}
	};
}
