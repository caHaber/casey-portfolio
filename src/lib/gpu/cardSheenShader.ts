import { oklabToRgb } from '@typegpu/color';
import { perlin2d } from '@typegpu/noise';
import { common, d, std, tgpu } from 'typegpu';
import {
	ACCENT_WARM_GLINT_LAB,
	PEARL_HIGHLIGHT_LAB,
	sdRoundedBox2d,
	sectionAccentOklab
} from './gpuPrimitives';

/**
 * Uniform buffer layout driving the tactile TypeGPU card specular edge & satin surface sheen.
 * Ordered vec2f fields first (8-byte aligned), followed by f32 scalars (4-byte aligned).
 */
export const CardSheenUniforms = d.struct({
	resolution: d.vec2f,
	pointer: d.vec2f,
	time: d.f32,
	intensity: d.f32,
	accentPhase: d.f32,
	cornerRadius: d.f32,
	focusMode: d.f32,
	reducedMotion: d.f32
});

export type CardSheenUniformData = d.Infer<typeof CardSheenUniforms>;

export const cardSheenLayout = tgpu.bindGroupLayout({
	uniforms: { uniform: CardSheenUniforms }
});

export const cardSheenVertex = common.fullScreenTriangle;

/**
 * Tactile specular edge and calibrated Oklab satin surface sheen for hovered/focused cards.
 *
 * Uses pixel-exact `sdRoundedBox2d` to place a crisp 1.25px anisotropic specular highlight
 * along the card's beveled perimeter plus an ultra-restrained paper-grain surface sheen
 * that never compromises typography contrast.
 *
 * Outputs premultiplied RGBA for `alphaMode: 'premultiplied'`.
 */
export const cardSheenFragment = tgpu.fragmentFn({
	in: { uv: d.vec2f },
	out: d.vec4f
})(({ uv }) => {
	'use gpu';
	const u = cardSheenLayout.$.uniforms;
	const safeW = std.max(u.resolution.x, d.f32(1));
	const safeH = std.max(u.resolution.y, d.f32(1));
	const size = d.vec2f(safeW, safeH);

	const animT = std.select(u.time, d.f32(1.0), u.reducedMotion > 0.5);

	// Pixel coordinates centered on the card
	const px = d.vec2f((uv.x - 0.5) * safeW, (uv.y - 0.5) * safeH);
	const halfSize = std.sub(std.mul(size, 0.5), d.vec2f(0.75, 0.75));
	const dist = sdRoundedBox2d(px, halfSize, u.cornerRadius);

	// Cleanly mask strictly inside the rounded card perimeter
	const insideMask = d.f32(1) - std.smoothstep(-0.35, 0.55, dist);

	// Precision 1.25px beveled specular border ring + soft 10px inner bevel wash
	const rimLine = d.f32(1) - std.smoothstep(0.0, 1.65, std.abs(dist + 0.65));
	const innerBevel = std.exp(-std.max(-dist, d.f32(0)) * 0.14) * insideMask;

	// Pointer light position in pixel space
	const ptrPx = d.vec2f((u.pointer.x - 0.5) * safeW, (u.pointer.y - 0.5) * safeH);
	const diag = std.max(std.length(size), d.f32(1));
	const ptrNormDist = std.length(std.sub(px, ptrPx)) / diag;

	// Directional light falloff for pointer hover vs balanced architectural rim for keyboard focus
	const ptrRimFalloff = std.exp(-ptrNormDist * ptrNormDist * 9.5);
	const ptrSheenFalloff = std.exp(-ptrNormDist * ptrNormDist * 4.2);
	const keyboardRim = d.f32(0.42) + d.f32(0.28) * (d.f32(1) - uv.y);

	const rimDirectional = std.mix(0.18 + ptrRimFalloff * 0.82, keyboardRim, u.focusMode);
	const sheenDirectional = std.mix(ptrSheenFalloff, 0.32 * (d.f32(1) - uv.y * 0.6), u.focusMode);

	// Subtle archival cotton-paper grain modulated by Perlin 2D noise
	const grain =
		perlin2d.sample(d.vec2f(px.x * 0.018 + animT * 0.05, px.y * 0.018 - animT * 0.03)) * 0.5 + 0.5;
	const topCatchlight = std.smoothstep(0.32, 0.0, uv.y) * rimLine * 0.22;

	// Calibrated Oklab specular palette: accent-tinted rim blending into warm pearl glint
	const accentLab = sectionAccentOklab(u.accentPhase);
	const rimWarmLab = std.mix(accentLab, ACCENT_WARM_GLINT_LAB, 0.18 + grain * 0.12);
	const rimColorLab = std.mix(
		rimWarmLab,
		PEARL_HIGHLIGHT_LAB,
		std.clamp(ptrRimFalloff * 0.42 + topCatchlight, d.f32(0), d.f32(0.58))
	);
	const sheenColorLab = std.mix(PEARL_HIGHLIGHT_LAB, accentLab, 0.24);

	const rimAlpha = (rimLine * rimDirectional * 0.56 + topCatchlight * 0.32) * insideMask;
	const bevelAlpha = innerBevel * rimDirectional * 0.065;
	const surfaceAlpha = insideMask * sheenDirectional * (0.042 + grain * 0.018);

	const totalRaw = rimAlpha + bevelAlpha + surfaceAlpha;
	const rimWeight = rimAlpha / std.max(totalRaw, d.f32(0.0001));
	const finalLab = std.mix(sheenColorLab, rimColorLab, rimWeight);
	const alpha = std.clamp(totalRaw * u.intensity, d.f32(0), d.f32(0.68));

	const rgb = std.clamp(oklabToRgb(finalLab), d.vec3f(0), d.vec3f(1));
	return d.vec4f(rgb.x * alpha, rgb.y * alpha, rgb.z * alpha, alpha);
});

/** Default uniform payload used on initialization and in unit tests. */
export function createDefaultCardSheenUniforms(): CardSheenUniformData {
	return {
		resolution: d.vec2f(960, 320),
		pointer: d.vec2f(0.28, 0.24),
		time: 0,
		intensity: 0,
		accentPhase: 1,
		cornerRadius: 18,
		focusMode: 0,
		reducedMotion: 0
	};
}
