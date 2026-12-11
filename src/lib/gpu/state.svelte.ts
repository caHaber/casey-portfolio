import { getContext, setContext } from 'svelte';

const BACKDROP_KEY = Symbol('backdropState');

export interface BackdropState {
	/** Currently hovered project card or interactive focus element, or null. */
	readonly focusElement: HTMLElement | null;
	/** Target section accent phase (0 = Hero, 1 = Atlassian, 2 = Chartio, 3 = Two Six Labs, 4 = Research). */
	readonly accentPhase: number;
	/** Accent index requested by a hovered card, or null to follow scroll section. */
	readonly hoverAccent: number | null;
	/** Register an interactive focus element (e.g. a hovered project card). */
	setFocus(el: HTMLElement | null, accentIndex?: number): void;
	/** Clear focus only if `el` is the currently active focus element. */
	clearFocus(el: HTMLElement): void;
	/** Update the ambient accent phase based on visible scroll section. */
	setSectionAccent(phase: number): void;
}

export function createBackdropState(): BackdropState {
	let focusElement = $state<HTMLElement | null>(null);
	let accentPhase = $state(0);
	let hoverAccent = $state<number | null>(null);

	const state: BackdropState = {
		get focusElement() {
			return focusElement;
		},
		get accentPhase() {
			return accentPhase;
		},
		get hoverAccent() {
			return hoverAccent;
		},
		setFocus(el, accentIndex) {
			focusElement = el;
			hoverAccent = el != null && accentIndex != null ? accentIndex : null;
		},
		clearFocus(el) {
			if (focusElement === el) {
				focusElement = null;
				hoverAccent = null;
			}
		},
		setSectionAccent(phase) {
			accentPhase = phase;
		}
	};

	setContext(BACKDROP_KEY, state);
	return state;
}

export function getBackdropState(): BackdropState {
	return getContext<BackdropState>(BACKDROP_KEY);
}
