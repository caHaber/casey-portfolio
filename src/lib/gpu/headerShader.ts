import { oklabToRgb } from '@typegpu/color';
import { perlin2d } from '@typegpu/noise';
import { common, d, std, tgpu } from 'typegpu';
import {
	ACCENT_HIGHLIGHT_LAB,
	ACCENT_WARM_GLINT_LAB,
	HAIRLINE_NEUTRAL_LAB,
	PEARL_HIGHLIGHT_LAB,
	sdSegment1d,
	sectionAccentOklab
} from './gpuPrimitives';

/**
 * Uniform buffer layout driving the sticky header's TypeGPU optical horizon strip.
 * Ordered vec2f first (8-byte aligned), followed by f32 scalars (4-byte aligned).
 */
export const HeaderUniforms = d.struct({
	resolution: d.vec2f,
	time: d.f32,
	scrollProgress: d.f32,
	scrollVel: d.f32,
	accentPhase: d.f32,
	pointerX: d.f32,
	pointerProximity: d.f32,
	scrolledPresence: d.f32,
	reducedMotion: d.f32
});

export type HeaderUniformData = d.Infer<typeof HeaderUniforms>;

export const headerLayout = tgpu.bindGroupLayout({
	uniforms: { uniform: HeaderUniforms }
});

export const headerVertex = common.fullScreenTriangle;

/**
 * Restrained optical horizon / hairline refraction fragment shader for the sticky top header.
 *
 * Layers:
 * - Archival warm-ink structural hairline once scrolled
 * - Analytic 1D SDF scroll-progress filament with soft refractive meniscus bead
 * - Spring-damped pointer-proximity Oklab caustic light falloff & whisper-quiet Perlin shimmer
 *
 * Outputs premultiplied RGBA for `alphaMode: 'premultiplied'`.
 */
export const headerFragment = tgpu.fragmentFn({
	in: { uv: d.vec2f },
	out: d.vec4f
})(({ uv }) => {
	'use gpu';
	const u = headerLayout.$.uniforms;
	const safeW = std.max(u.resolution.x, d.f32(1));
	const safeH = std.max(u.resolution.y, d.f32(1));

	const animT = std.select(u.time, d.f32(0.8), u.reducedMotion > 0.5);
	const distBottom = (d.f32(1) - uv.y) * safeH;

	// Crisp 1px optical hairline at the bottom edge + feather-soft upward horizon glow
	// that smoothly attenuates to zero before the top of the strip (zero hard top clip).
	const hairlineMask = d.f32(1) - std.smoothstep(0.35, 1.45, distBottom);
	const topFade = std.smoothstep(d.f32(0), 0.78, uv.y);
	const horizonBloom = std.exp(-distBottom * 0.72) * topFade;

	// Section-coupled Oklab palette
	const accentLab = sectionAccentOklab(u.accentPhase);
	const shimmer = perlin2d.sample(d.vec2f(uv.x * 5.5 + animT * 0.14, animT * 0.08)) * 0.5 + 0.5;

	// Subtle horizontal refraction along the filament
	const progress = std.clamp(u.scrollProgress, d.f32(0), d.f32(1));
	const segDist = sdSegment1d(uv.x, d.f32(0), progress);
	const pxFeather = 1.6 / safeW;
	const inProgress =
		(d.f32(1) - std.smoothstep(d.f32(0), pxFeather, segDist)) *
		std.smoothstep(0.002, 0.025, progress);

	// Luminous refractive meniscus bead at the leading edge of scroll progress
	const tipDx = (uv.x - progress) * safeW;
	const tipGlow =
		std.exp(-(tipDx * tipDx) / 520.0) * std.smoothstep(0.004, 0.04, progress) * u.scrolledPresence;

	// Spring-damped pointer proximity caustic light falloff along the header bar
	const ptrDx = uv.x - u.pointerX;
	const ptrWide = std.exp(-ptrDx * ptrDx * 18.0) * u.pointerProximity;
	const ptrCore = std.exp(-ptrDx * ptrDx * 92.0) * u.pointerProximity;

	// Subtle Oklab chromatic refraction shift near pointer & meniscus (glass edge feel)
	const causticWarm = std.mix(accentLab, ACCENT_WARM_GLINT_LAB, 0.26 + shimmer * 0.14);
	const causticCool = std.mix(accentLab, ACCENT_HIGHLIGHT_LAB, 0.34);
	const filamentLab = std.mix(causticCool, causticWarm, std.smoothstep(0.15, 0.85, uv.x));

	// Compose base hairline color in Oklab space
	let colorLab = std.mix(
		HAIRLINE_NEUTRAL_LAB,
		filamentLab,
		std.clamp(inProgress * 0.92 + ptrWide * 0.72, d.f32(0), d.f32(1))
	);
	colorLab = std.mix(
		colorLab,
		PEARL_HIGHLIGHT_LAB,
		std.clamp(ptrCore * 0.48 + tipGlow * 0.52, d.f32(0), d.f32(0.65))
	);

	// Calibrated restraint on opacity: sharp hairline, whisper-soft atmospheric bleed
	const scrollVelBoost = std.clamp(std.abs(u.scrollVel) * 0.12, d.f32(0), d.f32(0.18));
	const baseRuleAlpha = (0.14 + u.scrolledPresence * 0.16) * hairlineMask;
	const progressAlpha = inProgress * (hairlineMask * (0.62 + scrollVelBoost) + horizonBloom * 0.11);
	const tipAlpha = tipGlow * (hairlineMask * 0.35 + horizonBloom * 0.22);
	const pointerAlpha =
		ptrWide * (hairlineMask * 0.42 + horizonBloom * 0.16) +
		ptrCore * (hairlineMask * 0.28 + horizonBloom * 0.14);

	const alpha = std.clamp(
		baseRuleAlpha + progressAlpha + tipAlpha + pointerAlpha,
		d.f32(0),
		d.f32(0.92)
	);

	const rgb = std.clamp(oklabToRgb(colorLab), d.vec3f(0), d.vec3f(1));
	return d.vec4f(rgb.x * alpha, rgb.y * alpha, rgb.z * alpha, alpha);
});

/** Default uniform payload used on initialization and in unit tests. */
export function createDefaultHeaderUniforms(): HeaderUniformData {
	return {
		resolution: d.vec2f(1280, 6),
		time: 0,
		scrollProgress: 0,
		scrollVel: 0,
		accentPhase: 0,
		pointerX: 0.5,
		pointerProximity: 0,
		scrolledPresence: 0,
		reducedMotion: 0
	};
}
