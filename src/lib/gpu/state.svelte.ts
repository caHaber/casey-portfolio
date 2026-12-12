import { getContext, setContext } from 'svelte';
import type { NavSectionId } from './motion';

const BACKDROP_KEY = Symbol('backdropState');

export type RendererMode = 'initializing' | 'webgpu' | 'canvas2d' | 'static';
export type FocusMode = 'pointer' | 'keyboard';

export interface FocusOptions {
	accentPhase?: number;
	cornerRadius?: number;
	mode?: FocusMode;
	sheenHost?: HTMLElement | null;
}

export interface BackdropState {
	/** Currently hovered or keyboard-focused card element, or null. */
	readonly focusElement: HTMLElement | null;
	/** Optional host container inside the active card for the shared TypeGPU specular sheen canvas. */
	readonly focusSheenHost: HTMLElement | null;
	/** Rounded corner radius (px) of the focused card for exact SDF coupling. */
	readonly focusCornerRadius: number;
	/** Whether focus came from pointer hover or keyboard navigation. */
	readonly focusMode: FocusMode;
	/** Normalized [0, 1] pointer coordinates inside the currently focused card. */
	readonly focusLocalX: number;
	readonly focusLocalY: number;
	/** Target section accent phase (0 = Hero, 1 = Atlassian, 2 = Chartio, 3 = Two Six Labs, 4 = Research/Education). */
	readonly accentPhase: number;
	/** Calibrated per-card Oklab accent phase requested by a focused/hovered card, or null to follow scroll section. */
	readonly hoverAccent: number | null;
	/** Active primary navigation section for sticky header indicator coupling. */
	readonly activeSection: NavSectionId;
	/** Whether the page has scrolled past the initial hero chrome threshold. */
	readonly scrolled: boolean;
	/** Current normalized document scroll progress in [0, 1]. */
	readonly scrollProgress: number;
	/** Registered sticky header optical strip canvas, or null. */
	readonly headerCanvas: HTMLCanvasElement | null;
	/** Measured header height (px) for pointer proximity & backdrop header calm coupling. */
	readonly headerHeight: number;
	/** Active GPU renderer mode reported by AmbientCanvas. */
	readonly rendererMode: RendererMode;

	/** Register an interactive focus element (hovered or keyboard-focused card). */
	setFocus(el: HTMLElement | null, options?: number | FocusOptions): void;
	/** Update normalized local pointer coordinates inside the currently focused card. */
	setFocusPointer(el: HTMLElement, x: number, y: number): void;
	/** Clear focus only if `el` is the currently active focus element. */
	clearFocus(el: HTMLElement): void;
	/** Update the ambient accent phase based on visible scroll section. */
	setSectionAccent(phase: number, navSection?: NavSectionId): void;
	/** Register/unregister the sticky header's optical horizon canvas. */
	setHeaderSurface(canvas: HTMLCanvasElement | null, heightPx?: number): void;
	/** Update shared scroll telemetry from the main rAF/scroll observer. */
	setScrollMetrics(progress: number, scrolled: boolean): void;
	/** Update the reported renderer mode from AmbientCanvas. */
	setRendererMode(mode: RendererMode): void;
}

export function createBackdropState(): BackdropState {
	let focusElement = $state<HTMLElement | null>(null);
	let focusSheenHost = $state<HTMLElement | null>(null);
	let focusCornerRadius = $state(18);
	let focusMode = $state<FocusMode>('pointer');
	let focusLocalX = $state(0.28);
	let focusLocalY = $state(0.24);
	let accentPhase = $state(0);
	let hoverAccent = $state<number | null>(null);
	let activeSection = $state<NavSectionId>('top');
	let scrolled = $state(false);
	let scrollProgress = $state(0);
	let headerCanvas = $state<HTMLCanvasElement | null>(null);
	let headerHeight = $state(64);
	let rendererMode = $state<RendererMode>('initializing');

	const state: BackdropState = {
		get focusElement() {
			return focusElement;
		},
		get focusSheenHost() {
			return focusSheenHost;
		},
		get focusCornerRadius() {
			return focusCornerRadius;
		},
		get focusMode() {
			return focusMode;
		},
		get focusLocalX() {
			return focusLocalX;
		},
		get focusLocalY() {
			return focusLocalY;
		},
		get accentPhase() {
			return accentPhase;
		},
		get hoverAccent() {
			return hoverAccent;
		},
		get activeSection() {
			return activeSection;
		},
		get scrolled() {
			return scrolled;
		},
		get scrollProgress() {
			return scrollProgress;
		},
		get headerCanvas() {
			return headerCanvas;
		},
		get headerHeight() {
			return headerHeight;
		},
		get rendererMode() {
			return rendererMode;
		},
		setFocus(el, options) {
			focusElement = el;
			if (!el) {
				focusSheenHost = null;
				hoverAccent = null;
				return;
			}
			if (typeof options === 'number') {
				hoverAccent = options;
				focusCornerRadius = 18;
				focusMode = 'pointer';
				focusSheenHost = null;
			} else {
				hoverAccent = options?.accentPhase ?? null;
				focusCornerRadius = options?.cornerRadius ?? 18;
				focusMode = options?.mode ?? 'pointer';
				focusSheenHost = options?.sheenHost ?? null;
				if (focusMode === 'keyboard') {
					focusLocalX = 0.24;
					focusLocalY = 0.2;
				}
			}
		},
		setFocusPointer(el, x, y) {
			if (focusElement !== el) return;
			focusLocalX = x;
			focusLocalY = y;
			focusMode = 'pointer';
		},
		clearFocus(el) {
			if (focusElement === el) {
				focusElement = null;
				focusSheenHost = null;
				hoverAccent = null;
			}
		},
		setSectionAccent(phase, navSection) {
			accentPhase = phase;
			if (navSection) {
				activeSection = navSection;
			}
		},
		setHeaderSurface(canvas, heightPx) {
			headerCanvas = canvas;
			if (heightPx && heightPx > 0) {
				headerHeight = heightPx;
			}
		},
		setScrollMetrics(progress, isScrolled) {
			scrollProgress = progress;
			scrolled = isScrolled;
		},
		setRendererMode(mode) {
			rendererMode = mode;
		}
	};

	setContext(BACKDROP_KEY, state);
	return state;
}

export function getBackdropState(): BackdropState {
	return getContext<BackdropState>(BACKDROP_KEY);
}
