<script lang="ts">
	import { getContext } from 'svelte';
	import Portfolio from '$lib/components/Portfolio.svelte';
	import { getBackdropState } from '$lib/gpu/state.svelte';

	const openResume = getContext<() => void>('openResume');
	const backdrop = getBackdropState();

	let heroEl: HTMLElement | undefined = $state();

	$effect(() => {
		if (!heroEl || typeof IntersectionObserver === 'undefined') return;
		const observer = new IntersectionObserver(
			(entries) => {
				for (const entry of entries) {
					if (entry.isIntersecting) {
						backdrop.setSectionAccent(0, 'top');
					}
				}
			},
			{ threshold: 0.35 }
		);
		observer.observe(heroEl);
		return () => observer.disconnect();
	});
</script>

<svelte:head>
	<title>Casey Haber — Lead Visualization Engineer</title>
</svelte:head>

<section class="hero" bind:this={heroEl}>
	<div class="hero-inner">
		<p class="eyebrow">
			<span class="eyebrow-pulse" aria-hidden="true"></span>
			<span>Lead Visualization Engineer · San Francisco</span>
		</p>

		<h1 class="hero-title">Casey Haber</h1>

		<p class="hero-bio">
			Platform engineer with a decade of leading data visualization experiences — from research
			tools, to enterprise BI, to maintaining libraries that serve millions. Part product lead, part
			systems architect, mostly chart enthusiast.
		</p>

		<div class="hero-actions">
			<button type="button" class="btn-primary" onclick={openResume}>
				<span>View Resume</span>
				<span class="btn-arrow" aria-hidden="true">↗</span>
			</button>
			<a href="#work" class="btn-secondary">
				<span>Selected Work</span>
				<span class="btn-arrow" aria-hidden="true">↓</span>
			</a>
		</div>

		<dl class="highlights" aria-label="Career highlights">
			<div class="highlight-item">
				<dt>Scale</dt>
				<dd>4M+ MAU across 28+ teams at Atlassian</dd>
			</div>
			<div class="highlight-item">
				<dt>Recognition</dt>
				<dd>Best Paper Award · VDA 2020</dd>
			</div>
			<div class="highlight-item">
				<dt>Invention</dt>
				<dd>US Patent 11,487,538</dd>
			</div>
		</dl>
	</div>
</section>

<Portfolio />

<style>
	.hero {
		min-height: min(90vh, 830px);
		display: flex;
		align-items: center;
		padding: 136px 24px 72px;
	}

	.hero-inner {
		max-width: 1040px;
		width: 100%;
		margin: 0 auto;
	}

	.eyebrow {
		display: inline-flex;
		align-items: center;
		gap: 10px;
		font-family: var(--font-sans);
		font-size: 0.77rem;
		font-weight: 600;
		letter-spacing: 0.085em;
		text-transform: uppercase;
		color: var(--accent);
		margin-bottom: 22px;
		animation: heroRise 0.7s cubic-bezier(0.22, 1, 0.36, 1) both;
	}

	.eyebrow-pulse {
		width: 7px;
		height: 7px;
		border-radius: 50%;
		background: var(--accent-teal);
		box-shadow: 0 0 0 4px rgba(46, 130, 148, 0.16);
	}

	.hero-title {
		font-family: var(--font-serif);
		font-size: clamp(3.15rem, 8.2vw, 5.95rem);
		font-weight: 800;
		line-height: 0.97;
		letter-spacing: -0.034em;
		color: var(--ink);
		margin-bottom: 24px;
		animation: heroRise 0.75s cubic-bezier(0.22, 1, 0.36, 1) 80ms both;
	}

	.hero-bio {
		max-width: 645px;
		font-size: clamp(1.12rem, 2.2vw, 1.38rem);
		font-weight: 400;
		line-height: 1.63;
		color: var(--ink-muted);
		margin-bottom: 36px;
		animation: heroRise 0.78s cubic-bezier(0.22, 1, 0.36, 1) 160ms both;
	}

	.hero-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 14px;
		margin-bottom: 58px;
		animation: heroRise 0.8s cubic-bezier(0.22, 1, 0.36, 1) 240ms both;
	}

	.btn-primary,
	.btn-secondary {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		font-family: var(--font-sans);
		font-size: 0.9rem;
		font-weight: 600;
		padding: 12px 23px;
		border-radius: 999px;
		text-decoration: none;
		cursor: pointer;
		transition:
			transform 0.24s cubic-bezier(0.22, 1, 0.36, 1),
			background-color 0.2s ease,
			border-color 0.2s ease,
			box-shadow 0.24s ease,
			color 0.2s ease;
	}

	.btn-primary {
		background: var(--accent);
		color: #fdfaf3;
		border: 1px solid var(--accent);
		box-shadow:
			inset 0 1px 0 rgba(255, 255, 255, 0.16),
			0 6px 20px -4px rgba(43, 92, 138, 0.26);
	}

	.btn-primary:hover {
		background: var(--accent-strong);
		border-color: var(--accent-strong);
		transform: translateY(-2px);
		box-shadow: 0 12px 28px -6px rgba(43, 92, 138, 0.32);
	}

	.btn-secondary {
		background: var(--paper-elevated);
		color: var(--ink);
		border: 1px solid var(--border-warm);
		box-shadow: inset 0 1px 0 rgba(255, 253, 248, 0.78);
		backdrop-filter: blur(10px);
		-webkit-backdrop-filter: blur(10px);
	}

	.btn-secondary:hover {
		background: var(--paper-elevated-hover);
		border-color: rgba(43, 92, 138, 0.36);
		color: var(--accent-strong);
		transform: translateY(-2px);
		box-shadow:
			inset 0 1px 0 rgba(255, 253, 248, 0.9),
			0 10px 24px -12px rgba(22, 24, 26, 0.12);
	}

	.btn-arrow {
		font-size: 0.95em;
		transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
	}

	.btn-primary:hover .btn-arrow {
		transform: translate(2px, -2px);
	}

	.btn-secondary:hover .btn-arrow {
		transform: translateY(2px);
	}

	.highlights {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 18px 28px;
		padding-top: 26px;
		border-top: 1px solid var(--border-warm);
		animation: heroRise 0.85s cubic-bezier(0.22, 1, 0.36, 1) 320ms both;
	}

	.highlight-item {
		padding-right: 12px;
	}

	.highlight-item dt {
		font-family: var(--font-mono);
		font-size: 0.7rem;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.09em;
		color: var(--ink-subtle);
		margin-bottom: 5px;
	}

	.highlight-item dd {
		font-size: 0.97rem;
		font-weight: 500;
		color: var(--ink);
		line-height: 1.46;
	}

	@keyframes heroRise {
		from {
			opacity: 0;
			transform: translateY(16px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.eyebrow,
		.hero-title,
		.hero-bio,
		.hero-actions,
		.highlights {
			animation: none;
		}
		.btn-primary,
		.btn-secondary,
		.btn-arrow {
			transition: none;
		}
		.btn-primary:hover,
		.btn-secondary:hover,
		.btn-primary:hover .btn-arrow,
		.btn-secondary:hover .btn-arrow {
			transform: none;
		}
	}

	@media (max-width: 767px) {
		.hero {
			min-height: auto;
			padding: 108px 18px 44px;
		}

		.hero-actions {
			margin-bottom: 40px;
		}

		.highlights {
			grid-template-columns: 1fr;
			gap: 16px;
		}
	}
</style>
