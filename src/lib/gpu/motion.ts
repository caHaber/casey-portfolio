/**
 * Pure motion, spring-damping, and calibrated accent-harmony helpers
 * shared across the TypeGPU orchestrator, Canvas 2D fallbacks, and Svelte UI surfaces.
 */

export type NavSectionId = 'top' | 'work' | 'research' | 'education';

export interface SpringState {
	value: number;
	velocity: number;
}

/**
 * Advances a critically/under-damped 1D spring towards `target` using semi-implicit Euler
 * integration with a clamped timestep for numerical stability across tab switches.
 */
export function stepSpring(
	state: SpringState,
	target: number,
	stiffness: number,
	damping: number,
	dt: number
): SpringState {
	const safeDt = Math.min(0.05, Math.max(0.0001, dt));
	const force = (target - state.value) * stiffness;
	const accel = force - state.velocity * damping;
	const nextVel = state.velocity + accel * safeDt;
	const nextVal = state.value + nextVel * safeDt;
	return { value: nextVal, velocity: nextVel };
}

/** Frame-rate independent exponential smoothing step. */
export function damp(current: number, target: number, lambda: number, dt: number): number {
	const safeDt = Math.min(0.05, Math.max(0, dt));
	const factor = 1 - Math.exp(-lambda * safeDt);
	return current + (target - current) * factor;
}

export function clamp01(value: number): number {
	return Math.max(0, Math.min(1, value));
}

/**
 * Calibrated editorial accent stops matching the Oklab palette in `gpuPrimitives.ts`:
 * 0 = Hero (Ocean Navy)
 * 1 = Atlassian (Cobalt Ink)
 * 2 = Chartio (Harbor Teal)
 * 3 = Two Six Labs (Warm Ochre-Slate)
 * 4 = Research & Education (Archival Indigo-Slate)
 */
export const ACCENT_RGB_STOPS: readonly [number, number, number][] = [
	[43, 92, 138], // #2b5c8a
	[47, 100, 158], // #2f649e
	[46, 130, 148], // #2e8294
	[181, 116, 74], // #b5744a
	[79, 96, 136] // #4f6088
];

/**
 * Interpolates a calibrated RGB accent triple for any continuous section/project phase in [0, 4].
 */
export function sampleAccentRGB(phase: number): [number, number, number] {
	const maxIdx = ACCENT_RGB_STOPS.length - 1;
	const clamped = Math.max(0, Math.min(maxIdx, phase));
	const idx = Math.min(Math.floor(clamped), maxIdx - 1);
	const frac = clamped - idx;
	const a = ACCENT_RGB_STOPS[idx];
	const b = ACCENT_RGB_STOPS[idx + 1];
	return [
		Math.round(a[0] + (b[0] - a[0]) * frac),
		Math.round(a[1] + (b[1] - a[1]) * frac),
		Math.round(a[2] + (b[2] - a[2]) * frac)
	];
}

/** Formats a continuous accent phase as a CSS `r, g, b` channel string for `rgba(var(--accent-rgb), a)`. */
export function accentPhaseToRgbChannels(phase: number): string {
	const [r, g, b] = sampleAccentRGB(phase);
	return `${r}, ${g}, ${b}`;
}

/**
 * Derives a subtle per-project Oklab accent harmony phase around a section's base accent.
 * Keeps cards within the same company cohesive while giving each project distinct tonal warmth.
 */
export function resolveCardAccentPhase(sectionPhase: number, projectIndex: number): number {
	const offsets = [-0.14, 0.04, 0.16, -0.06];
	const offset = offsets[((projectIndex % offsets.length) + offsets.length) % offsets.length];
	return Math.max(0, Math.min(4, sectionPhase + offset));
}

/**
 * Computes normalized `[0, 1]` pointer coordinates within a bounding box,
 * falling back to an editorial upper-left focal anchor when rect dimensions are degenerate.
 */
export function computeLocalPointer(
	clientX: number,
	clientY: number,
	rect: { left: number; top: number; width: number; height: number }
): { x: number; y: number } {
	if (rect.width <= 0 || rect.height <= 0) {
		return { x: 0.28, y: 0.24 };
	}
	return {
		x: clamp01((clientX - rect.left) / rect.width),
		y: clamp01((clientY - rect.top) / rect.height)
	};
}

/**
 * Computes vertical proximity `[0, 1]` of the pointer to the sticky top header band.
 * Peaks at 1.0 inside the header and smoothly decays across the upper viewport margin.
 */
export function computeHeaderProximity(clientY: number, headerHeight: number): number {
	const band = Math.max(48, headerHeight);
	if (clientY <= band) return 1;
	const falloff = band * 2.4;
	const dist = clientY - band;
	if (dist >= falloff) return 0;
	const t = 1 - dist / falloff;
	// Smooth cubic ease-out falloff
	return t * t * (3 - 2 * t);
}
