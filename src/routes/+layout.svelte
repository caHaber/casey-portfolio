<script lang="ts">
	import '../app.css';
	import { setContext } from 'svelte';
	import AmbientCanvas from '$lib/gpu/AmbientCanvas.svelte';
	import { createBackdropState } from '$lib/gpu/state.svelte';
	import ResumeOverlay from '$lib/components/ResumeOverlay.svelte';

	let { children } = $props();
	let resumeOpen = $state(false);
	let scrolled = $state(false);

	createBackdropState();

	setContext('openResume', () => {
		resumeOpen = true;
	});

	$effect(() => {
		const onScroll = () => {
			scrolled = window.scrollY > 24;
		};
		onScroll();
		window.addEventListener('scroll', onScroll, { passive: true });
		return () => window.removeEventListener('scroll', onScroll);
	});
</script>

<svelte:head>
	<link rel="icon" type="image/svg+xml" href="/favicon.svg" />
	<meta
		name="description"
		content="Casey Haber — Lead Visualization Engineer. Platform-first data visualization libraries, dashboards, and interactive research."
	/>
</svelte:head>

<AmbientCanvas />

<header class="site-header" class:scrolled>
	<div class="header-inner">
		<a href="#top" class="brand" aria-label="Casey Haber — back to top">
			<span class="brand-dot" aria-hidden="true"></span>
			<span class="brand-name">Casey Haber</span>
		</a>

		<nav class="header-nav" aria-label="Primary navigation">
			<div class="section-links">
				<a href="#work">Work</a>
				<a href="#research">Research</a>
				<a href="#education">Education</a>
			</div>

			<div class="header-actions">
				<button type="button" class="resume-pill" onclick={() => (resumeOpen = true)}>
					Resume
				</button>

				<div class="social-links" aria-label="Social links">
					<a
						href="https://github.com/cahaber"
						target="_blank"
						rel="noopener noreferrer"
						aria-label="GitHub"
						title="GitHub"
					>
						<svg viewBox="0 0 16 16" aria-hidden="true">
							<path
								d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"
								fill="currentColor"
							/>
						</svg>
					</a>
					<a
						href="https://www.linkedin.com/in/casey-haber-143716b2"
						target="_blank"
						rel="noopener noreferrer"
						aria-label="LinkedIn"
						title="LinkedIn"
					>
						<svg viewBox="0 0 16 16" aria-hidden="true">
							<path
								d="M0 1.146C0 .513.526 0 1.175 0h13.65C15.474 0 16 .513 16 1.146v13.708c0 .633-.526 1.146-1.175 1.146H1.175C.526 16 0 15.487 0 14.854V1.146zm4.943 12.248V6.169H2.542v7.225h2.401zm-1.2-8.212c.837 0 1.358-.554 1.358-1.248-.015-.709-.52-1.248-1.342-1.248-.822 0-1.359.54-1.359 1.248 0 .694.521 1.248 1.327 1.248h.016zm4.908 8.212V9.359c0-.216.016-.432.08-.586.173-.431.568-.878 1.232-.878.869 0 1.216.662 1.216 1.634v3.865h2.401V9.25c0-2.22-1.184-3.252-2.764-3.252-1.274 0-1.845.7-2.165 1.193v.025h-.016a5.54 5.54 0 0 1 .016-.025V6.169h-2.4c.03.678 0 7.225 0 7.225h2.4z"
								fill="currentColor"
							/>
						</svg>
					</a>
					<a href="mailto:haber.casey@gmail.com" aria-label="Email" title="Email Casey">
						<svg viewBox="0 0 16 16" aria-hidden="true">
							<rect
								x="1"
								y="3"
								width="14"
								height="10"
								rx="1.4"
								fill="none"
								stroke="currentColor"
								stroke-width="1.4"
							/>
							<path
								d="M2 4l6 4.5L14 4"
								fill="none"
								stroke="currentColor"
								stroke-width="1.4"
								stroke-linecap="round"
								stroke-linejoin="round"
							/>
						</svg>
					</a>
				</div>
			</div>
		</nav>
	</div>
</header>

<main id="top" class="page-shell">
	{@render children()}
</main>

<footer class="site-footer">
	<div class="footer-inner">
		<div class="footer-left">
			<span class="footer-name">Casey Haber</span>
			<span class="footer-sep" aria-hidden="true">·</span>
			<span class="footer-role">Lead Visualization Engineer · San Francisco</span>
		</div>
		<div class="footer-links">
			<button type="button" class="footer-link-btn" onclick={() => (resumeOpen = true)}>
				Resume
			</button>
			<a href="https://github.com/cahaber" target="_blank" rel="noopener noreferrer">GitHub</a>
			<a
				href="https://www.linkedin.com/in/casey-haber-143716b2"
				target="_blank"
				rel="noopener noreferrer"
			>
				LinkedIn
			</a>
			<a href="mailto:haber.casey@gmail.com">Email</a>
		</div>
	</div>
</footer>

{#if resumeOpen}
	<ResumeOverlay onclose={() => (resumeOpen = false)} />
{/if}

<style>
	.site-header {
		position: fixed;
		top: 0;
		left: 0;
		right: 0;
		z-index: 40;
		padding: 18px 24px;
		transition:
			background-color 0.28s ease,
			border-color 0.28s ease,
			padding 0.28s ease,
			box-shadow 0.28s ease;
		border-bottom: 1px solid transparent;
	}

	.site-header.scrolled {
		padding: 12px 24px;
		background: rgba(245, 240, 232, 0.78);
		backdrop-filter: blur(14px);
		-webkit-backdrop-filter: blur(14px);
		border-bottom-color: var(--border-warm);
		box-shadow: 0 4px 24px rgba(22, 24, 26, 0.04);
	}

	.header-inner {
		max-width: 1024px;
		margin: 0 auto;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
	}

	.brand {
		display: inline-flex;
		align-items: center;
		gap: 9px;
		text-decoration: none;
		color: var(--ink);
		font-weight: 700;
		font-size: 1.02rem;
		letter-spacing: -0.015em;
		white-space: nowrap;
	}

	.brand-dot {
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: var(--accent);
		box-shadow: 0 0 0 3px rgba(43, 92, 138, 0.16);
	}

	.header-nav {
		display: flex;
		align-items: center;
		gap: 24px;
	}

	.section-links {
		display: flex;
		align-items: center;
		gap: 20px;
		font-family: var(--font-sans);
		font-size: 0.84rem;
		font-weight: 500;
	}

	.section-links a {
		color: var(--ink-muted);
		text-decoration: none;
		transition: color 0.18s ease;
	}

	.section-links a:hover {
		color: var(--accent);
	}

	.header-actions {
		display: flex;
		align-items: center;
		gap: 14px;
	}

	.resume-pill {
		font-family: var(--font-sans);
		font-size: 0.8rem;
		font-weight: 600;
		letter-spacing: 0.01em;
		padding: 7px 14px;
		border-radius: 999px;
		border: 1px solid rgba(43, 92, 138, 0.28);
		background: rgba(253, 250, 243, 0.85);
		color: var(--accent-strong);
		cursor: pointer;
		transition:
			background-color 0.2s ease,
			border-color 0.2s ease,
			color 0.2s ease,
			transform 0.2s ease;
	}

	.resume-pill:hover {
		background: var(--accent);
		border-color: var(--accent);
		color: #fdfaf3;
		transform: translateY(-1px);
	}

	.social-links {
		display: flex;
		align-items: center;
		gap: 6px;
	}

	.social-links a {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 32px;
		height: 32px;
		border-radius: 999px;
		color: var(--ink-muted);
		transition:
			color 0.18s ease,
			background-color 0.18s ease,
			transform 0.18s ease;
	}

	.social-links a:hover {
		color: var(--accent);
		background: rgba(43, 92, 138, 0.09);
		transform: translateY(-1px);
	}

	.social-links svg {
		width: 16px;
		height: 16px;
		display: block;
	}

	.page-shell {
		position: relative;
		z-index: 2;
		width: 100%;
	}

	.site-footer {
		position: relative;
		z-index: 2;
		border-top: 1px solid var(--border-warm);
		background: rgba(245, 240, 232, 0.65);
		backdrop-filter: blur(8px);
		-webkit-backdrop-filter: blur(8px);
		padding: 28px 24px 40px;
	}

	.footer-inner {
		max-width: 1024px;
		margin: 0 auto;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 14px 24px;
		font-family: var(--font-sans);
		font-size: 0.84rem;
		color: var(--ink-muted);
	}

	.footer-left {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
	}

	.footer-name {
		font-family: var(--font-serif);
		font-weight: 700;
		font-size: 0.95rem;
		color: var(--ink);
	}

	.footer-sep {
		color: var(--ink-subtle);
	}

	.footer-links {
		display: flex;
		align-items: center;
		gap: 18px;
	}

	.footer-links a,
	.footer-link-btn {
		color: var(--ink-muted);
		text-decoration: none;
		background: none;
		border: none;
		font: inherit;
		cursor: pointer;
		transition: color 0.18s ease;
	}

	.footer-links a:hover,
	.footer-link-btn:hover {
		color: var(--accent);
	}

	@media (max-width: 767px) {
		.site-header {
			padding: 12px 16px;
		}

		.site-header.scrolled {
			padding: 10px 16px;
		}

		.section-links {
			display: none;
		}

		.header-nav {
			gap: 10px;
		}

		.header-actions {
			gap: 8px;
		}

		.social-links a {
			width: 30px;
			height: 30px;
		}

		.site-footer {
			padding: 24px 18px 36px;
		}
	}
</style>
