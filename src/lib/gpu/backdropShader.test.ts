import { tgpu } from 'typegpu';
import { describe, expect, it } from 'vitest';
import {
	BackdropUniforms,
	backdropFragment,
	backdropVertex,
	contourLine,
	createDefaultUniforms,
	sampleTopography,
	sectionAccentOklab,
	smin
} from './backdropShader';
import { sampleAccentRGB } from './fallback2d';

describe('TypeGPU backdrop shader WGSL resolution', () => {
	it('resolves vertex and fragment entrypoints into valid WGSL', () => {
		const wgsl = tgpu.resolve([backdropVertex, backdropFragment]);

		expect(wgsl).toBeTruthy();
		expect(wgsl.length).toBeGreaterThan(500);
		expect(wgsl).toContain('@vertex');
		expect(wgsl).toContain('@fragment');
	});

	it('emits BackdropUniforms struct with interactive fields and uniform binding', () => {
		const wgsl = tgpu.resolve([backdropFragment]);

		expect(wgsl).toContain('struct BackdropUniforms');
		expect(wgsl).toContain('var<uniform>');
		for (const field of [
			'resolution',
			'pointer',
			'pointerVel',
			'focusPos',
			'time',
			'scroll',
			'scrollVel',
			'focusStrength',
			'accentPhase',
			'reducedMotion'
		]) {
			expect(wgsl).toContain(field);
		}
	});

	it('links SDF, topographic Perlin noise, and Oklab color conversion helpers', () => {
		const wgsl = tgpu.resolve([backdropFragment]);

		expect(wgsl).toContain('fn smin');
		expect(wgsl).toContain('fn sectionAccentOklab');
		expect(wgsl).toContain('fn sampleTopography');
		expect(wgsl).toContain('fn contourLine');
		expect(wgsl).toContain('fwidth(');
		expect(wgsl.toLowerCase()).toContain('oklab');
	});

	it('resolves individual GPU helper functions cleanly', () => {
		const helpersWgsl = tgpu.resolve([smin, sectionAccentOklab, sampleTopography, contourLine]);
		expect(helpersWgsl).toContain('fn smin');
		expect(helpersWgsl).toContain('fn sampleTopography');
	});

	it('provides valid default uniform values matching the BackdropUniforms schema', () => {
		const defaults = createDefaultUniforms();
		expect(BackdropUniforms.propTypes.resolution).toBeDefined();
		expect(defaults.resolution.x).toBeGreaterThan(0);
		expect(defaults.resolution.y).toBeGreaterThan(0);
		expect(defaults.time).toBe(0);
		expect(defaults.reducedMotion).toBe(0);
	});
});

describe('Canvas 2D fallback palette helper', () => {
	it('interpolates smoothly and clamps out-of-range accent phases', () => {
		const start = sampleAccentRGB(0);
		const mid = sampleAccentRGB(1.5);
		const end = sampleAccentRGB(3);

		expect(start).toEqual([43, 92, 138]);
		expect(end).toEqual([181, 116, 74]);
		expect(sampleAccentRGB(-2)).toEqual(start);
		expect(sampleAccentRGB(99)).toEqual(end);
		for (const channel of mid) {
			expect(channel).toBeGreaterThanOrEqual(0);
			expect(channel).toBeLessThanOrEqual(255);
		}
	});
});
