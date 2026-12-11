<script lang="ts">
	import type { Project } from '$lib/data/projects';
	import { getBackdropState } from '$lib/gpu/state.svelte';
	import { reveal } from '$lib/utils/reveal';

	let {
		project,
		reversed = false,
		accentIndex = 1,
		index = 0
	}: {
		project: Project;
		reversed?: boolean;
		accentIndex?: number;
		index?: number;
	} = $props();

	const backdrop = getBackdropState();
	let cardEl: HTMLElement | undefined = $state();

	const onEnter = () => {
		if (cardEl) backdrop.setFocus(cardEl, accentIndex);
	};

	const onLeave = () => {
		if (cardEl) backdrop.clearFocus(cardEl);
	};
</script>

<article
	class="card"
	class:reversed
	bind:this={cardEl}
	use:reveal={{ delay: Math.min(index * 70, 210) }}
	onmouseenter={onEnter}
	onmouseleave={onLeave}
	onfocusin={onEnter}
	onfocusout={onLeave}
>
	<!-- eslint-disable svelte/no-navigation-without-resolve -->
	<a
		href={project.href}
		target="_blank"
		rel="noopener noreferrer"
		class="media-frame"
		aria-label={`Open ${project.title}`}
	>
		<img src={project.image} alt={project.title} loading="lazy" />
	</a>

	<div class="content">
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
		grid-template-columns: minmax(0, 1.08fr) minmax(0, 1fr);
		gap: 2.25rem;
		align-items: center;
		padding: 1.5rem;
		border-radius: 16px;
		background: var(--paper-elevated);
		border: 1px solid var(--border);
		backdrop-filter: blur(10px);
		-webkit-backdrop-filter: blur(10px);
		box-shadow: 0 2px 14px rgba(22, 24, 26, 0.035);
		transition:
			transform 0.35s cubic-bezier(0.22, 1, 0.36, 1),
			box-shadow 0.35s cubic-bezier(0.22, 1, 0.36, 1),
			border-color 0.25s ease,
			background-color 0.25s ease;
	}

	.card:hover {
		transform: translateY(-4px);
		background: rgba(253, 250, 243, 0.92);
		border-color: rgba(43, 92, 138, 0.28);
		box-shadow: 0 14px 36px rgba(22, 24, 26, 0.075);
	}

	.card.reversed .media-frame {
		order: 2;
	}

	.card.reversed .content {
		order: 1;
	}

	.media-frame {
		display: block;
		border-radius: 10px;
		overflow: hidden;
		background: #ebe4d7;
		border: 1px solid rgba(22, 24, 26, 0.07);
		aspect-ratio: 16 / 10;
	}

	img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
		transition: transform 0.55s cubic-bezier(0.22, 1, 0.36, 1);
	}

	.card:hover img {
		transform: scale(1.03);
	}

	.content {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		min-width: 0;
	}

	h3 {
		font-family: var(--font-serif);
		font-size: 1.32rem;
		font-weight: 700;
		letter-spacing: -0.015em;
		line-height: 1.25;
	}

	.title-link {
		display: inline-flex;
		align-items: baseline;
		gap: 6px;
		color: var(--ink);
		text-decoration: none;
		transition: color 0.18s ease;
	}

	.title-link:hover {
		color: var(--accent);
	}

	.ext-arrow {
		font-family: var(--font-sans);
		font-size: 0.85em;
		color: var(--accent);
		opacity: 0.6;
		transition:
			transform 0.22s ease,
			opacity 0.22s ease;
	}

	.card:hover .ext-arrow {
		opacity: 1;
		transform: translate(2px, -2px);
	}

	.description {
		font-size: 0.96rem;
		font-weight: 400;
		line-height: 1.66;
		color: var(--ink-muted);
	}

	.tags {
		display: flex;
		flex-wrap: wrap;
		gap: 0.45rem;
		margin-top: 0.25rem;
	}

	.tag {
		font-family: var(--font-sans);
		font-size: 0.73rem;
		font-weight: 600;
		letter-spacing: 0.02em;
		padding: 0.28em 0.72em;
		background: rgba(43, 92, 138, 0.075);
		color: var(--accent-strong);
		border-radius: 999px;
	}

	@media (prefers-reduced-motion: reduce) {
		.card,
		img,
		.ext-arrow {
			transition: none;
		}
		.card:hover,
		.card:hover img {
			transform: none;
		}
	}

	@media (max-width: 767px) {
		.card {
			grid-template-columns: 1fr;
			gap: 1.15rem;
			padding: 1.05rem;
		}

		.card.reversed .media-frame,
		.card.reversed .content {
			order: initial;
		}
	}
</style>
