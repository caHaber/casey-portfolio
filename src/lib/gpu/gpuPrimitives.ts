import { hexToOklab } from '@typegpu/color';
import { d, std, tgpu } from 'typegpu';

/**
 * Shared editorial Oklab palette derived from Casey Haber's warm linen & ocean-navy identity.
 * Converted at compile time via `@typegpu/color`'s `hexToOklab`.
 */
export const PAPER_LAB = hexToOklab('#f5f0e8');
export const PAPER_WARM_LAB = hexToOklab('#efe8db');
export const PEARL_HIGHLIGHT_LAB = hexToOklab('#fffdf8');
export const INK_CONTOUR_LAB = hexToOklab('#2b5c8a');
export const HAIRLINE_NEUTRAL_LAB = hexToOklab('#8a7c66');

// Section-coupled Oklab accents:
// 0 = Hero (Ocean), 1 = Atlassian (Cobalt), 2 = Chartio (Teal),
// 3 = Two Six Labs (Warm Ochre-Slate), 4 = Research & Education (Archival Indigo-Slate)
export const ACCENT_HERO_LAB = hexToOklab('#2b5c8a');
export const ACCENT_ATLASSIAN_LAB = hexToOklab('#2f649e');
export const ACCENT_CHARTIO_LAB = hexToOklab('#2e8294');
export const ACCENT_TWOSIX_LAB = hexToOklab('#b5744a');
export const ACCENT_RESEARCH_LAB = hexToOklab('#4f6088');
export const ACCENT_HIGHLIGHT_LAB = hexToOklab('#4a95a8');
export const ACCENT_WARM_GLINT_LAB = hexToOklab('#d4a373');

/** Smooth polynomial minimum for organic SDF blending between interactive light fields. */
export const smin = tgpu.fn(
	[d.f32, d.f32, d.f32],
	d.f32
)((a, b, k) => {
	'use gpu';
	const h = std.max(k - std.abs(a - b), d.f32(0)) / k;
	return std.min(a, b) - h * h * k * 0.25;
});

/**
 * Exact 2D rounded-box signed distance function centered at the origin.
 * Returns negative inside the box, zero on the perimeter, positive outside.
 */
export const sdRoundedBox2d = tgpu.fn(
	[d.vec2f, d.vec2f, d.f32],
	d.f32
)((p, halfSize, radius) => {
	'use gpu';
	const safeR = std.min(radius, std.min(halfSize.x, halfSize.y));
	const q = std.sub(std.sub(std.abs(p), halfSize), d.vec2f(-safeR, -safeR));
	const outside = std.length(std.max(q, d.vec2f(0, 0)));
	const inside = std.min(std.max(q.x, q.y), d.f32(0));
	return outside + inside - safeR;
});

/**
 * 1D unsigned distance from scalar `x` to the closed interval `[start, end]`.
 * Useful for crisp anti-aliased optical progress filaments.
 */
export const sdSegment1d = tgpu.fn(
	[d.f32, d.f32, d.f32],
	d.f32
)((x, start, end) => {
	'use gpu';
	const clamped = std.clamp(x, start, end);
	return std.abs(x - clamped);
});

/**
 * Continuous 5-stop Oklab accent color along the portfolio's section journey:
 * 0 = Hero -> 1 = Atlassian -> 2 = Chartio -> 3 = Two Six Labs -> 4 = Research/Education.
 */
export const sectionAccentOklab = tgpu.fn(
	[d.f32],
	d.vec3f
)((phase) => {
	'use gpu';
	const p = std.clamp(phase, d.f32(0), d.f32(4));
	const t01 = std.clamp(p, d.f32(0), d.f32(1));
	const t12 = std.clamp(p - d.f32(1), d.f32(0), d.f32(1));
	const t23 = std.clamp(p - d.f32(2), d.f32(0), d.f32(1));
	const t34 = std.clamp(p - d.f32(3), d.f32(0), d.f32(1));

	const c01 = std.mix(ACCENT_HERO_LAB, ACCENT_ATLASSIAN_LAB, t01);
	const c12 = std.mix(c01, ACCENT_CHARTIO_LAB, t12);
	const c23 = std.mix(c12, ACCENT_TWOSIX_LAB, t23);
	return std.mix(c23, ACCENT_RESEARCH_LAB, t34);
});
