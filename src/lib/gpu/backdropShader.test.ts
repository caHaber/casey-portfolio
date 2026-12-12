import { tgpu } from 'typegpu';
import { describe, expect, it } from 'vitest';
import {
	BackdropUniforms,
	backdropFragment,
	backdropVertex,
	contourLine,
	createDefaultUniforms,
	sampleTopography,
	sdRoundedBox2d,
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

	it('emits BackdropUniforms struct with card-SDF and header-coupling fields', () => {
		const wgsl = tgpu.resolve([backdropFragment]);

		expect(wgsl).toContain('struct BackdropUniforms');
		expect(wgsl).toContain('var<uniform>');
		for (const field of [
			'resolution',
			'pointer',
			'pointerVel',
			'focusPos',
			'focusHalfSize',
			'time',
			'scroll',
			'scrollVel',
			'focusStrength',
			'focusRadius',
			'accentPhase',
			'headerPresence',
			'reducedMotion'
		]) {
			expect(wgsl).toContain(field);
		}
	});

	it('links rounded-box SDF, topographic Perlin noise, and Oklab color conversion helpers', () => {
		const wgsl = tgpu.resolve([backdropFragment]);

		expect(wgsl).toContain('fn smin');
		expect(wgsl).toContain('fn sdRoundedBox2d');
		expect(wgsl).toContain('fn sectionAccentOklab');
		expect(wgsl).toContain('fn sampleTopography');
		expect(wgsl).toContain('fn contourLine');
		expect(wgsl).toContain('fwidth(');
		expect(wgsl.toLowerCase()).toContain('oklab');
	});

	it('resolves individual GPU helper functions cleanly', () => {
		const helpersWgsl = tgpu.resolve([
			smin,
			sdRoundedBox2d,
			sectionAccentOklab,
			sampleTopography,
			contourLine
		]);
		expect(helpersWgsl).toContain('fn smin');
		expect(helpersWgsl).toContain('fn sdRoundedBox2d');
		expect(helpersWgsl).toContain('fn sampleTopography');
	});

	it('provides valid default uniform values matching the BackdropUniforms schema', () => {
		const defaults = createDefaultUniforms();
		expect(BackdropUniforms.propTypes.resolution).toBeDefined();
		expect(BackdropUniforms.propTypes.focusHalfSize).toBeDefined();
		expect(BackdropUniforms.propTypes.focusRadius).toBeDefined();
		expect(BackdropUniforms.propTypes.headerPresence).toBeDefined();
		expect(defaults.resolution.x).toBeGreaterThan(0);
		expect(defaults.resolution.y).toBeGreaterThan(0);
		expect(defaults.focusHalfSize.x).toBeGreaterThan(0);
		expect(defaults.focusHalfSize.y).toBeGreaterThan(0);
		expect(defaults.time).toBe(0);
		expect(defaults.reducedMotion).toBe(0);
	});
});

describe('Canvas 2D fallback palette helper', () => {
	it('interpolates smoothly and clamps out-of-range accent phases across all 5 stops', () => {
		const start = sampleAccentRGB(0);
		const mid = sampleAccentRGB(1.5);
		const twoSix = sampleAccentRGB(3);
		const end = sampleAccentRGB(4);

		expect(start).toEqual([43, 92, 138]);
		expect(twoSix).toEqual([181, 116, 74]);
		expect(end).toEqual([79, 96, 136]);
		expect(sampleAccentRGB(-2)).toEqual(start);
		expect(sampleAccentRGB(99)).toEqual(end);
		for (const channel of mid) {
			expect(channel).toBeGreaterThanOrEqual(0);
			expect(channel).toBeLessThanOrEqual(255);
		}
	});
});
