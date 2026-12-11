import { hexToOklab, oklabToRgb } from '@typegpu/color';
import { perlin3d } from '@typegpu/noise';
import { common, d, std, tgpu } from 'typegpu';

/**
 * Uniform buffer layout driving the full-viewport TypeGPU cartographic light-field.
 * Ordered vec2f fields first (8-byte aligned), followed by f32 scalars (4-byte aligned).
 */
export const BackdropUniforms = d.struct({
	resolution: d.vec2f,
	pointer: d.vec2f,
	pointerVel: d.vec2f,
	focusPos: d.vec2f,
	time: d.f32,
	scroll: d.f32,
	scrollVel: d.f32,
	focusStrength: d.f32,
	accentPhase: d.f32,
	reducedMotion: d.f32
});

export type BackdropUniformData = d.Infer<typeof BackdropUniforms>;

export const backdropLayout = tgpu.bindGroupLayout({
	uniforms: { uniform: BackdropUniforms }
});

/**
 * Editorial Oklab palette derived from Casey's warm linen & ocean-navy identity.
 * Converted at compile time via `@typegpu/color`'s `hexToOklab`.
 */
const PAPER_LAB = hexToOklab('#f5f0e8');
const PAPER_WARM_LAB = hexToOklab('#efe8db');
const INK_CONTOUR_LAB = hexToOklab('#2b5c8a');

// Section-coupled Oklab accents: Hero (ocean) -> Atlassian (cobalt) -> Chartio (teal) -> Two Six (amber-slate)
const ACCENT_HERO_LAB = hexToOklab('#2b5c8a');
const ACCENT_ATLASSIAN_LAB = hexToOklab('#2f649e');
const ACCENT_CHARTIO_LAB = hexToOklab('#2e8294');
const ACCENT_TWOSIX_LAB = hexToOklab('#b5744a');
const ACCENT_HIGHLIGHT_LAB = hexToOklab('#4a95a8');

/** Smooth polynomial minimum for organic SDF blending between interactive fields. */
export const smin = tgpu.fn(
	[d.f32, d.f32, d.f32],
	d.f32
)((a, b, k) => {
	'use gpu';
	const h = std.max(k - std.abs(a - b), d.f32(0)) / k;
	return std.min(a, b) - h * h * k * 0.25;
});

/** Select a continuous Oklab accent color along the portfolio's section journey. */
export const sectionAccentOklab = tgpu.fn(
	[d.f32],
	d.vec3f
)((phase) => {
	'use gpu';
	const p = std.clamp(phase, d.f32(0), d.f32(3));
	const t01 = std.clamp(p, d.f32(0), d.f32(1));
	const t12 = std.clamp(p - 1.0, d.f32(0), d.f32(1));
	const t23 = std.clamp(p - 2.0, d.f32(0), d.f32(1));

	const c01 = std.mix(ACCENT_HERO_LAB, ACCENT_ATLASSIAN_LAB, t01);
	const c12 = std.mix(c01, ACCENT_CHARTIO_LAB, t12);
	return std.mix(c12, ACCENT_TWOSIX_LAB, t23);
});

/**
 * Two-octave domain-warped 3D Perlin elevation field.
 * Produces smooth cartographic topography that drifts slowly with time and scroll depth.
 */
export const sampleTopography = tgpu.fn(
	[d.vec2f, d.f32, d.f32],
	d.f32
)((p, t, scroll) => {
	'use gpu';
	const drift = d.vec2f(t * 0.055, scroll * 1.45 - t * 0.032);
	const baseCoord = std.add(std.mul(p, 1.35), drift);

	// Domain warp vector from first octave
	const wx = perlin3d.sample(d.vec3f(baseCoord.x, baseCoord.y, t * 0.09));
	const wy = perlin3d.sample(d.vec3f(baseCoord.x + 5.2, baseCoord.y + 1.3, t * 0.09 + 2.7));
	const warped = std.add(baseCoord, std.mul(d.vec2f(wx, wy), 0.42));

	// Two-octave fBm elevation
	const n1 = perlin3d.sample(d.vec3f(warped.x, warped.y, t * 0.075));
	const n2 = perlin3d.sample(d.vec3f(warped.x * 2.05 + 3.1, warped.y * 2.05 - 1.7, t * 0.11));
	return n1 * 0.68 + n2 * 0.32;
});

/** Anti-aliased iso-contour line intensity using screen-space derivatives. */
export const contourLine = tgpu.fn(
	[d.f32, d.f32, d.f32],
	d.f32
)((fieldVal, spacing, thickness) => {
	'use gpu';
	const scaled = fieldVal * spacing;
	const dist = std.abs(std.fract(scaled - 0.5) - 0.5);
	const fw = std.max(std.fwidth(scaled), d.f32(0.0005));
	return 1.0 - std.smoothstep(fw * (thickness - 0.6), fw * (thickness + 0.8), dist);
});

export const backdropVertex = common.fullScreenTriangle;

/**
 * Full-viewport fragment shader rendering a warm linen paper surface layered with:
 * - Perceptually uniform Oklab atmospheric light washes
 * - Domain-warped topographic iso-contour bands (data-viz motif)
 * - Smooth SDF interactive pointer & hovered-card luminescence
 */
export const backdropFragment = tgpu.fragmentFn({
	in: { uv: d.vec2f },
	out: d.vec4f
})(({ uv }) => {
	'use gpu';
	const u = backdropLayout.$.uniforms;
	const safeH = std.max(u.resolution.y, d.f32(1));
	const aspect = u.resolution.x / safeH;

	// Aspect-corrected centered coordinates in [-aspect/2, aspect/2] x [-0.5, 0.5]
	const centered = std.sub(uv, d.vec2f(0.5, 0.5));
	const p = d.vec2f(centered.x * aspect, centered.y);

	const ptrCentered = std.sub(u.pointer, d.vec2f(0.5, 0.5));
	const ptr = d.vec2f(ptrCentered.x * aspect, ptrCentered.y);

	const focusCentered = std.sub(u.focusPos, d.vec2f(0.5, 0.5));
	const focus = d.vec2f(focusCentered.x * aspect, focusCentered.y);

	// Freeze motion gracefully when reducedMotion > 0.5
	const animT = std.select(u.time, d.f32(1.4), u.reducedMotion > 0.5);

	// Smooth SDF wells for pointer aura & hovered project card
	const ptrDist = std.length(std.sub(p, ptr));
	const ptrSpeed = std.clamp(std.length(u.pointerVel) * 0.45, d.f32(0), d.f32(1));
	const focusDist = std.length(std.sub(p, focus));

	// Blend interactive SDF wells with smooth polynomial min
	const focusSdf = focusDist - 0.16 * u.focusStrength;
	const ptrSdf = ptrDist - (0.08 + ptrSpeed * 0.05);
	const blendedWell = smin(ptrSdf, focusSdf + (1.0 - u.focusStrength) * 2.5, 0.24);

	// Gentle radial warp around pointer so contour lines bend organically near cursor
	const toPtr = std.sub(p, ptr);
	const ptrInfluence = std.exp(-ptrDist * ptrDist * 8.5);
	const ripple = std.sin(ptrDist * 18.0 - animT * 2.4) * 0.014 * (0.35 + ptrSpeed);
	const warpedP = std.add(p, std.mul(toPtr, ptrInfluence * (0.09 + ripple)));

	// Evaluate topographic field
	const elevation = sampleTopography(warpedP, animT, u.scroll);
	const fieldHeight =
		elevation + ptrInfluence * 0.24 - std.clamp(blendedWell, d.f32(-0.4), d.f32(0.4)) * 0.18;

	// Primary + secondary topographic iso-contour bands
	const majorContours = contourLine(fieldHeight, 7.0, 1.35);
	const minorContours = contourLine(fieldHeight, 21.0, 0.95);

	// Soft atmospheric Oklab washes
	const accentLab = sectionAccentOklab(u.accentPhase);
	const paperBase = std.mix(PAPER_LAB, PAPER_WARM_LAB, std.smoothstep(d.f32(0), d.f32(1), uv.y));

	// Large slow-moving light-field wash anchored to elevation highs
	const washMask = std.smoothstep(-0.35, 0.65, elevation) * 0.14;
	const secondaryWash = std.smoothstep(0.1, 0.85, -elevation) * 0.075;

	// Pointer glow & hovered-card light-well in Oklab space
	const ptrGlow = std.exp(-ptrDist * ptrDist * 5.2) * (0.095 + ptrSpeed * 0.065);
	const cardGlow = std.exp(-focusDist * focusDist * 4.2) * u.focusStrength * 0.15;

	// Compose in perceptually uniform Oklab space
	let colorLab = std.mix(paperBase, accentLab, washMask);
	colorLab = std.mix(colorLab, ACCENT_HIGHLIGHT_LAB, secondaryWash);
	colorLab = std.mix(colorLab, accentLab, std.clamp(ptrGlow + cardGlow, d.f32(0), d.f32(0.24)));

	// Contour visibility intensifies softly near the pointer, hovered card, and viewport margins
	const marginWeight = std.smoothstep(0.18, 0.72, std.abs(centered.x) * 2.0) * 0.45 + 0.55;
	const interactiveBoost = 1.0 + ptrInfluence * 0.9 + cardGlow * 2.6 + std.abs(u.scrollVel) * 0.18;
	const majorAlpha = std.clamp(
		majorContours * 0.135 * marginWeight * interactiveBoost,
		d.f32(0),
		d.f32(0.32)
	);
	const minorAlpha = std.clamp(
		minorContours * 0.042 * marginWeight * interactiveBoost,
		d.f32(0),
		d.f32(0.11)
	);

	const contourTint = std.mix(INK_CONTOUR_LAB, accentLab, 0.55);
	colorLab = std.mix(colorLab, contourTint, minorAlpha);
	colorLab = std.mix(colorLab, contourTint, majorAlpha);

	// Subtle warm editorial vignette around extreme corners
	const vignette = std.smoothstep(0.55, 1.35, std.length(centered) * 1.45) * 0.045;
	colorLab = std.mix(colorLab, PAPER_WARM_LAB, vignette);

	// Convert Oklab back to gamut-clipped sRGB
	const rgb = std.clamp(oklabToRgb(colorLab), d.vec3f(0), d.vec3f(1));
	return d.vec4f(rgb.x, rgb.y, rgb.z, 1.0);
});

/** Default uniform payload used on initialization and in unit tests. */
export function createDefaultUniforms(): BackdropUniformData {
	return {
		resolution: d.vec2f(1280, 800),
		pointer: d.vec2f(0.5, 0.4),
		pointerVel: d.vec2f(0, 0),
		focusPos: d.vec2f(0.5, 0.5),
		time: 0,
		scroll: 0,
		scrollVel: 0,
		focusStrength: 0,
		accentPhase: 0,
		reducedMotion: 0
	};
}
