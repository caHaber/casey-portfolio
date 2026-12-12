<script lang="ts">
	import type { Project } from '$lib/data/projects';
	import {
		accentPhaseToRgbChannels,
		computeLocalPointer,
		resolveCardAccentPhase
	} from '$lib/gpu/motion';
	import { getBackdropState } from '$lib/gpu/state.svelte';
	import { reveal } from '$lib/utils/reveal';

	let {
		project,
		company = '',
		reversed = false,
		accentIndex = 1,
		index = 0
	}: {
		project: Project;
		company?: string;
		reversed?: boolean;
		accentIndex?: number;
		index?: number;
	} = $props();

	const backdrop = getBackdropState();
	let cardEl: HTMLElement | undefined = $state();
	let sheenHostEl: HTMLElement | undefined = $state();
	let cachedRect: DOMRect | null = null;
	let pointerPx = $state(26);
	let pointerPy = $state(22);

	const cardAccentPhase = $derived(resolveCardAccentPhase(accentIndex, index));
	const cardAccentRgb = $derived(accentPhaseToRgbChannels(cardAccentPhase));
	const cardNumeral = $derived(String(index + 1).padStart(2, '0'));

	const activateFocus = (mode: 'pointer' | 'keyboard') => {
		if (!cardEl) return;
		backdrop.setFocus(cardEl, {
			accentPhase: cardAccentPhase,
			cornerRadius: 18,
			mode,
			sheenHost: sheenHostEl ?? null
		});
	};

	const onPointerEnter = (e: PointerEvent) => {
		if (!cardEl) return;
		cachedRect = cardEl.getBoundingClientRect();
		const local = computeLocalPointer(e.clientX, e.clientY, cachedRect);
		pointerPx = local.x * 100;
		pointerPy = local.y * 100;
		activateFocus('pointer');
		backdrop.setFocusPointer(cardEl, local.x, local.y);
	};

	const onPointerMove = (e: PointerEvent) => {
		if (!cardEl) return;
		if (!cachedRect) {
			cachedRect = cardEl.getBoundingClientRect();
		}
		const local = computeLocalPointer(e.clientX, e.clientY, cachedRect);
		pointerPx = local.x * 100;
		pointerPy = local.y * 100;
		backdrop.setFocusPointer(cardEl, local.x, local.y);
	};

	const onPointerLeave = () => {
		cachedRect = null;
		if (cardEl && !cardEl.contains(document.activeElement)) {
			backdrop.clearFocus(cardEl);
		}
	};

	const onFocusIn = () => {
		if (!cardEl) return;
		pointerPx = 24;
		pointerPy = 20;
		activateFocus('keyboard');
	};

	const onFocusOut = (e: FocusEvent) => {
		if (!cardEl) return;
		const nextTarget = e.relatedTarget as Node | null;
		if (nextTarget && cardEl.contains(nextTarget)) return;
		cachedRect = null;
		backdrop.clearFocus(cardEl);
	};
</script>

<article
	class="card tactile-surface"
	class:reversed
	bind:this={cardEl}
	use:reveal={{ delay: Math.min(index * 70, 210) }}
	style={`--card-accent-rgb: ${cardAccentRgb}; --card-px: ${pointerPx.toFixed(1)}%; --card-py: ${pointerPy.toFixed(1)}%;`}
	onpointerenter={onPointerEnter}
	onpointermove={onPointerMove}
	onpointerleave={onPointerLeave}
	onfocusin={onFocusIn}
	onfocusout={onFocusOut}
>
	<div class="sheen-host" bind:this={sheenHostEl} aria-hidden="true"></div>

	<!-- eslint-disable svelte/no-navigation-without-resolve -->
	<a
		href={project.href}
		target="_blank"
		rel="noopener noreferrer"
		class="media-frame"
		aria-label={`Open ${project.title}`}
	>
		<div class="media-plate">
			<img src={project.image} alt={project.title} loading="lazy" />
		</div>
	</a>

	<div class="content">
		<div class="card-meta" aria-hidden="true">
			<span class="card-numeral">{cardNumeral}</span>
			{#if company}
				<span class="meta-dash"></span>
				<span class="meta-company">{company}</span>
			{/if}
		</div>

		<h3>
			<a href={project.href} target="_blank" rel="noopener noreferrer" class="title-link">
				<span>{project.title}</span>
				<span class="ext-arrow" aria-hidden="true">↗</span>
			</a>
		</h3>
		<!-- eslint-enable svelte/no-navigation-without-resolve -->

		<p class="description">{project.description}</p>

		<div class="tags">
			{#each project.tags as tag (tag)}
				<span class="tag">{tag}</span>
			{/each}
		</div>
	</div>
</article>

<style>
	.card {
		display: grid;
		grid-template-columns: minmax(0, 1.12fr) minmax(0, 1fr);
		gap: 2.35rem;
		align-items: center;
		padding: 1.55rem;
		border-radius: 18px;
		background: var(--paper-elevated);
		border: 1px solid rgba(var(--card-accent-rgb), 0.13);
		backdrop-filter: blur(12px) saturate(1.08);
		-webkit-backdrop-filter: blur(12px) saturate(1.08);
		box-shadow:
			inset 0 1px 0 rgba(255, 253, 248, 0.72),
			var(--shadow-card);
		transition:
			transform 0.38s cubic-bezier(0.22, 1, 0.36, 1),
			box-shadow 0.38s cubic-bezier(0.22, 1, 0.36, 1),
			border-color 0.28s ease,
			background-color 0.28s ease;
	}

	.card:hover,
	.card:focus-within {
		transform: translateY(-3px);
		background: var(--paper-elevated-hover);
		border-color: rgba(var(--card-accent-rgb), 0.3);
		box-shadow:
			inset 0 1px 0 rgba(255, 253, 248, 0.9),
			0 18px 42px -18px rgba(var(--card-accent-rgb), 0.18),
			var(--shadow-card-hover);
	}

	.card.reversed .media-frame {
		order: 2;
	}

	.card.reversed .content {
		order: 1;
	}

	.media-frame {
		position: relative;
		z-index: 4;
		display: block;
		border-radius: 12px;
		padding: 6px;
		background: rgba(242, 236, 224, 0.72);
		border: 1px solid rgba(22, 24, 26, 0.065);
		box-shadow:
			inset 0 1px 0 rgba(255, 253, 248, 0.8),
			0 4px 14px -8px rgba(22, 24, 26, 0.12);
		transition:
			border-color 0.28s ease,
			background-color 0.28s ease,
			box-shadow 0.32s ease;
	}

	.card:hover .media-frame,
	.card:focus-within .media-frame {
		border-color: rgba(var(--card-accent-rgb), 0.22);
		background: rgba(248, 243, 234, 0.92);
	}

	.media-plate {
		border-radius: 8px;
		overflow: hidden;
		background: #ebe4d7;
		aspect-ratio: 16 / 10;
		box-shadow: inset 0 0 0 1px rgba(22, 24, 26, 0.05);
	}

	img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
		transition: transform 0.6s cubic-bezier(0.22, 1, 0.36, 1);
	}

	.card:hover img {
		transform: scale(1.024);
	}

	.content {
		position: relative;
		z-index: 4;
		display: flex;
		flex-direction: column;
		gap: 0.72rem;
		min-width: 0;
		padding: 0.15rem 0.25rem;
	}

	.card-meta {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		font-family: var(--font-mono);
		font-size: 0.7rem;
		font-weight: 600;
		letter-spacing: 0.07em;
		text-transform: uppercase;
		color: var(--ink-subtle);
	}

	.card-numeral {
		color: rgb(var(--card-accent-rgb));
	}

	.meta-dash {
		width: 14px;
		height: 1px;
		background: rgba(var(--card-accent-rgb), 0.35);
	}

	.meta-company {
		opacity: 0.86;
	}

	h3 {
		font-family: var(--font-serif);
		font-size: 1.38rem;
		font-weight: 700;
		letter-spacing: -0.018em;
		line-height: 1.22;
	}

	.title-link {
		display: inline-flex;
		align-items: baseline;
		gap: 7px;
		color: var(--ink);
		text-decoration: none;
		transition: color 0.2s ease;
	}

	.title-link:hover {
		color: rgb(var(--card-accent-rgb));
	}

	.ext-arrow {
		font-family: var(--font-sans);
		font-size: 0.82em;
		color: rgb(var(--card-accent-rgb));
		opacity: 0.62;
		transition:
			transform 0.24s cubic-bezier(0.22, 1, 0.36, 1),
			opacity 0.22s ease;
	}

	.card:hover .ext-arrow,
	.card:focus-within .ext-arrow {
		opacity: 1;
		transform: translate(2px, -2px);
	}

	.description {
		font-size: 0.96rem;
		font-weight: 400;
		line-height: 1.67;
		color: var(--ink-muted);
	}

	.tags {
		display: flex;
		flex-wrap: wrap;
		gap: 0.45rem;
		margin-top: 0.35rem;
	}

	.tag {
		font-family: var(--font-sans);
		font-size: 0.72rem;
		font-weight: 600;
		letter-spacing: 0.02em;
		padding: 0.3em 0.76em;
		background: rgba(var(--card-accent-rgb), 0.068);
		border: 1px solid rgba(var(--card-accent-rgb), 0.15);
		color: var(--accent-strong);
		border-radius: 999px;
		transition:
			background-color 0.22s ease,
			border-color 0.22s ease;
	}

	.card:hover .tag,
	.card:focus-within .tag {
		background: rgba(var(--card-accent-rgb), 0.095);
		border-color: rgba(var(--card-accent-rgb), 0.24);
	}

	@media (prefers-reduced-motion: reduce) {
		.card,
		.media-frame,
		img,
		.ext-arrow,
		.tag {
			transition: none;
		}
		.card:hover,
		.card:focus-within,
		.card:hover img,
		.card:hover .ext-arrow,
		.card:focus-within .ext-arrow {
			transform: none;
		}
	}

	@media (max-width: 767px) {
		.card {
			grid-template-columns: 1fr;
			gap: 1.15rem;
			padding: 1.05rem;
			border-radius: 16px;
		}

		.card.reversed .media-frame,
		.card.reversed .content {
			order: initial;
		}

		.content {
			padding: 0.1rem 0.15rem;
		}

		h3 {
			font-size: 1.24rem;
		}
	}
</style>
