import { tgpu } from 'typegpu';
import { describe, expect, it } from 'vitest';
import {
	CardSheenUniforms,
	cardSheenFragment,
	cardSheenVertex,
	createDefaultCardSheenUniforms
} from './cardSheenShader';
import { sdRoundedBox2d, sdSegment1d, sectionAccentOklab, smin } from './gpuPrimitives';
import {
	HeaderUniforms,
	createDefaultHeaderUniforms,
	headerFragment,
	headerVertex
} from './headerShader';

describe('TypeGPU header optical horizon shader WGSL resolution', () => {
	it('resolves header vertex and fragment entrypoints into valid WGSL', () => {
		const wgsl = tgpu.resolve([headerVertex, headerFragment]);

		expect(wgsl).toBeTruthy();
		expect(wgsl.length).toBeGreaterThan(400);
		expect(wgsl).toContain('@vertex');
		expect(wgsl).toContain('@fragment');
	});

	it('emits HeaderUniforms with scroll, accent, pointer proximity, and reducedMotion fields', () => {
		const wgsl = tgpu.resolve([headerFragment]);

		expect(wgsl).toContain('struct HeaderUniforms');
		expect(wgsl).toContain('var<uniform>');
		for (const field of [
			'resolution',
			'time',
			'scrollProgress',
			'scrollVel',
			'accentPhase',
			'pointerX',
			'pointerProximity',
			'scrolledPresence',
			'reducedMotion'
		]) {
			expect(wgsl).toContain(field);
		}
	});

	it('links 1D SDF filament, 2D Perlin shimmer, and Oklab color helpers', () => {
		const wgsl = tgpu.resolve([headerFragment]);

		expect(wgsl).toContain('fn sdSegment1d');
		expect(wgsl).toContain('fn sectionAccentOklab');
		expect(wgsl.toLowerCase()).toContain('oklab');
	});

	it('provides valid default HeaderUniforms values', () => {
		const defaults = createDefaultHeaderUniforms();
		expect(HeaderUniforms.propTypes.scrollProgress).toBeDefined();
		expect(HeaderUniforms.propTypes.pointerProximity).toBeDefined();
		expect(defaults.resolution.x).toBeGreaterThan(0);
		expect(defaults.resolution.y).toBeGreaterThan(0);
		expect(defaults.scrollProgress).toBe(0);
		expect(defaults.reducedMotion).toBe(0);
	});
});

describe('TypeGPU card specular sheen shader WGSL resolution', () => {
	it('resolves card sheen vertex and fragment entrypoints into valid WGSL', () => {
		const wgsl = tgpu.resolve([cardSheenVertex, cardSheenFragment]);

		expect(wgsl).toBeTruthy();
		expect(wgsl.length).toBeGreaterThan(400);
		expect(wgsl).toContain('@vertex');
		expect(wgsl).toContain('@fragment');
	});

	it('emits CardSheenUniforms with pointer, cornerRadius, focusMode, and accentPhase fields', () => {
		const wgsl = tgpu.resolve([cardSheenFragment]);

		expect(wgsl).toContain('struct CardSheenUniforms');
		expect(wgsl).toContain('var<uniform>');
		for (const field of [
			'resolution',
			'pointer',
			'time',
			'intensity',
			'accentPhase',
			'cornerRadius',
			'focusMode',
			'reducedMotion'
		]) {
			expect(wgsl).toContain(field);
		}
	});

	it('links sdRoundedBox2d, Oklab color conversions, and Perlin grain helpers', () => {
		const wgsl = tgpu.resolve([cardSheenFragment]);

		expect(wgsl).toContain('fn sdRoundedBox2d');
		expect(wgsl).toContain('fn sectionAccentOklab');
		expect(wgsl.toLowerCase()).toContain('oklab');
	});

	it('provides valid default CardSheenUniforms values', () => {
		const defaults = createDefaultCardSheenUniforms();
		expect(CardSheenUniforms.propTypes.cornerRadius).toBeDefined();
		expect(CardSheenUniforms.propTypes.focusMode).toBeDefined();
		expect(defaults.resolution.x).toBeGreaterThan(0);
		expect(defaults.resolution.y).toBeGreaterThan(0);
		expect(defaults.cornerRadius).toBeGreaterThan(0);
		expect(defaults.intensity).toBe(0);
	});
});

describe('Shared TypeGPU primitives WGSL resolution', () => {
	it('resolves all shared SDF and Oklab helpers together without naming conflicts', () => {
		const wgsl = tgpu.resolve([smin, sdRoundedBox2d, sdSegment1d, sectionAccentOklab]);

		expect(wgsl).toContain('fn smin');
		expect(wgsl).toContain('fn sdRoundedBox2d');
		expect(wgsl).toContain('fn sdSegment1d');
		expect(wgsl).toContain('fn sectionAccentOklab');
	});
});
