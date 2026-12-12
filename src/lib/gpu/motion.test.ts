import { describe, expect, it } from 'vitest';
import {
	accentPhaseToRgbChannels,
	clamp01,
	computeHeaderProximity,
	computeLocalPointer,
	damp,
	resolveCardAccentPhase,
	sampleAccentRGB,
	stepSpring
} from './motion';

describe('spring and damping motion helpers', () => {
	it('converges smoothly toward target without diverging under large dt spikes', () => {
		let state = { value: 0, velocity: 0 };
		for (let i = 0; i < 120; i++) {
			state = stepSpring(state, 1, 95, 19.5, 1 / 60);
		}
		expect(state.value).toBeCloseTo(1, 3);
		expect(Math.abs(state.velocity)).toBeLessThan(0.01);

		// Large dt spike is clamped safely
		const spiked = stepSpring({ value: 0, velocity: 0 }, 1, 95, 19.5, 2.5);
		expect(Number.isFinite(spiked.value)).toBe(true);
		expect(spiked.value).toBeGreaterThan(0);
		expect(spiked.value).toBeLessThan(1);
	});

	it('frame-rate independent damp moves monotonically toward target', () => {
		const next = damp(0, 1, 6, 0.016);
		expect(next).toBeGreaterThan(0);
		expect(next).toBeLessThan(1);
		expect(damp(0.4, 1, 6, 0)).toBe(0.4);
	});

	it('clamps scalar values to [0, 1]', () => {
		expect(clamp01(-0.5)).toBe(0);
		expect(clamp01(0.35)).toBe(0.35);
		expect(clamp01(4)).toBe(1);
	});
});

describe('header and card optical coupling helpers', () => {
	it('computes header proximity peaking inside header and decaying smoothly below', () => {
		expect(computeHeaderProximity(12, 64)).toBe(1);
		expect(computeHeaderProximity(64, 64)).toBe(1);

		const mid = computeHeaderProximity(120, 64);
		expect(mid).toBeGreaterThan(0);
		expect(mid).toBeLessThan(1);

		expect(computeHeaderProximity(500, 64)).toBe(0);
	});

	it('computes clamped local pointer coordinates within card rect and handles degenerate rects', () => {
		const rect = { left: 100, top: 200, width: 400, height: 200 };
		expect(computeLocalPointer(300, 300, rect)).toEqual({ x: 0.5, y: 0.5 });
		expect(computeLocalPointer(0, 0, rect)).toEqual({ x: 0, y: 0 });
		expect(computeLocalPointer(999, 999, rect)).toEqual({ x: 1, y: 1 });

		const fallback = computeLocalPointer(50, 50, { left: 0, top: 0, width: 0, height: 0 });
		expect(fallback.x).toBeGreaterThan(0);
		expect(fallback.y).toBeGreaterThan(0);
	});

	it('derives bounded per-project accent harmony phases and CSS channel strings', () => {
		const p0 = resolveCardAccentPhase(1, 0);
		const p1 = resolveCardAccentPhase(1, 1);
		const p2 = resolveCardAccentPhase(1, 2);

		expect(p0).not.toBe(p1);
		expect(p1).not.toBe(p2);
		for (const p of [p0, p1, p2, resolveCardAccentPhase(0, 0), resolveCardAccentPhase(4, 2)]) {
			expect(p).toBeGreaterThanOrEqual(0);
			expect(p).toBeLessThanOrEqual(4);
		}

		expect(accentPhaseToRgbChannels(0)).toBe('43, 92, 138');
		expect(sampleAccentRGB(2)).toEqual([46, 130, 148]);
	});
});
