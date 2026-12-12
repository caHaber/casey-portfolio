<script lang="ts">
	import '../app.css';
	import { setContext } from 'svelte';
	import AmbientCanvas from '$lib/gpu/AmbientCanvas.svelte';
	import { accentPhaseToRgbChannels, type NavSectionId } from '$lib/gpu/motion';
	import { createBackdropState } from '$lib/gpu/state.svelte';
	import ResumeOverlay from '$lib/components/ResumeOverlay.svelte';

	let { children } = $props();
	let resumeOpen = $state(false);
	let headerEl: HTMLElement | undefined = $state();
	let opticalCanvasEl: HTMLCanvasElement | undefined = $state();

	const backdrop = createBackdropState();

	const navLinks: readonly { id: NavSectionId; href: string; label: string }[] = [
		{ id: 'work', href: '#work', label: 'Work' },
		{ id: 'research', href: '#research', label: 'Research' },
		{ id: 'education', href: '#education', label: 'Education' }
	];

	const headerAccentRgb = $derived(
		accentPhaseToRgbChannels(backdrop.hoverAccent ?? backdrop.accentPhase)
	);

	setContext('openResume', () => {
		resumeOpen = true;
	});

	$effect(() => {
		if (!opticalCanvasEl || !headerEl) return;
		const updateHeader = () => {
			if (!opticalCanvasEl || !headerEl) return;
			backdrop.setHeaderSurface(opticalCanvasEl, headerEl.offsetHeight);
		};
		updateHeader();
		window.addEventListener('resize', updateHeader, { passive: true });
		return () => {
			window.removeEventListener('resize', updateHeader);
			backdrop.setHeaderSurface(null);
		};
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

<header
	bind:this={headerEl}
	class="site-header"
	class:scrolled={backdrop.scrolled}
	style={`--header-accent-rgb: ${headerAccentRgb};`}
>
	<div class="header-inner">
		<a href="#top" class="brand" aria-label="Casey Haber — back to top">
			<span class="brand-mark" aria-hidden="true">
				<span class="brand-dot"></span>
			</span>
			<span class="brand-name">Casey Haber</span>
		</a>

		<nav class="header-nav" aria-label="Primary navigation">
			<div class="section-links">
				{#each navLinks as link (link.id)}
					{@const isActive = backdrop.activeSection === link.id}
					<!-- eslint-disable svelte/no-navigation-without-resolve -->
					<a
						href={link.href}
						class="nav-link"
						class:active={isActive}
						aria-current={isActive ? 'location' : undefined}
					>
						<span>{link.label}</span>
						<span class="nav-indicator" aria-hidden="true"></span>
					</a>
					<!-- eslint-enable svelte/no-navigation-without-resolve -->
				{/each}
			</div>

			<span class="nav-divider" aria-hidden="true"></span>

			<div class="header-actions">
				<button type="button" class="resume-pill" onclick={() => (resumeOpen = true)}>
					<span>Resume</span>
					<span class="resume-arrow" aria-hidden="true">↗</span>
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

	<canvas
		bind:this={opticalCanvasEl}
		class="header-optical-canvas"
		data-renderer={backdrop.rendererMode}
		aria-hidden="true"
	></canvas>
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
		padding: 18px 24px 20px;
		background: rgba(245, 240, 232, 0.24);
		backdrop-filter: blur(8px);
		-webkit-backdrop-filter: blur(8px);
		transition:
			background-color 0.34s cubic-bezier(0.22, 1, 0.36, 1),
			padding 0.34s cubic-bezier(0.22, 1, 0.36, 1),
			box-shadow 0.34s cubic-bezier(0.22, 1, 0.36, 1);
	}

	.site-header.scrolled {
		padding: 12px 24px 14px;
		background: rgba(247, 243, 235, 0.82);
		backdrop-filter: blur(18px) saturate(1.15);
		-webkit-backdrop-filter: blur(18px) saturate(1.15);
		box-shadow:
			inset 0 1px 0 rgba(255, 253, 248, 0.65),
			0 6px 28px -10px rgba(22, 24, 26, 0.08);
	}

	.header-optical-canvas {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		width: 100%;
		height: 7px;
		pointer-events: none;
		display: block;
	}

	.header-inner {
		max-width: 1040px;
		margin: 0 auto;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
	}

	.brand {
		display: inline-flex;
		align-items: center;
		gap: 10px;
		text-decoration: none;
		color: var(--ink);
		font-weight: 700;
		font-size: 1.02rem;
		letter-spacing: -0.02em;
		white-space: nowrap;
		padding: 4px 2px;
		transition: color 0.2s ease;
	}

	.brand:hover {
		color: rgb(var(--header-accent-rgb));
	}

	.brand-mark {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 16px;
		height: 16px;
		border-radius: 50%;
		background: rgba(var(--header-accent-rgb), 0.12);
		transition:
			background-color 0.45s ease,
			transform 0.25s cubic-bezier(0.22, 1, 0.36, 1);
	}

	.brand:hover .brand-mark {
		transform: scale(1.08);
	}

	.brand-dot {
		width: 6.5px;
		height: 6.5px;
		border-radius: 50%;
		background: rgb(var(--header-accent-rgb));
		transition: background-color 0.45s ease;
	}

	.header-nav {
		display: flex;
		align-items: center;
		gap: 18px;
	}

	.section-links {
		display: flex;
		align-items: center;
		gap: 6px;
		font-family: var(--font-sans);
		font-size: 0.83rem;
		font-weight: 500;
		letter-spacing: 0.005em;
	}

	.nav-link {
		position: relative;
		display: inline-flex;
		flex-direction: column;
		align-items: center;
		padding: 6px 12px;
		border-radius: 999px;
		color: var(--ink-muted);
		text-decoration: none;
		transition:
			color 0.2s ease,
			background-color 0.24s ease;
	}

	.nav-link:hover {
		color: var(--ink);
		background: rgba(var(--header-accent-rgb), 0.065);
	}

	.nav-link.active {
		color: var(--ink);
		font-weight: 600;
		background: rgba(var(--header-accent-rgb), 0.095);
	}

	.nav-indicator {
		position: absolute;
		bottom: 2px;
		width: 14px;
		height: 1.5px;
		border-radius: 999px;
		background: rgb(var(--header-accent-rgb));
		opacity: 0;
		transform: scaleX(0.35);
		transition:
			opacity 0.26s ease,
			transform 0.3s cubic-bezier(0.22, 1, 0.36, 1),
			background-color 0.45s ease;
	}

	.nav-link.active .nav-indicator {
		opacity: 0.9;
		transform: scaleX(1);
	}

	.nav-divider {
		width: 1px;
		height: 18px;
		background: var(--border-warm);
		opacity: 0.8;
	}

	.header-actions {
		display: flex;
		align-items: center;
		gap: 12px;
	}

	.resume-pill {
		display: inline-flex;
		align-items: center;
		gap: 5px;
		font-family: var(--font-sans);
		font-size: 0.8rem;
		font-weight: 600;
		letter-spacing: 0.012em;
		padding: 7px 14px;
		border-radius: 999px;
		border: 1px solid rgba(var(--header-accent-rgb), 0.28);
		background: rgba(253, 250, 243, 0.88);
		color: var(--accent-strong);
		box-shadow: inset 0 1px 0 rgba(255, 253, 248, 0.85);
		cursor: pointer;
		transition:
			background-color 0.22s ease,
			border-color 0.22s ease,
			color 0.22s ease,
			box-shadow 0.22s ease,
			transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
	}

	.resume-pill:hover {
		background: var(--accent);
		border-color: var(--accent);
		color: #fdfaf3;
		box-shadow: 0 6px 18px -6px rgba(var(--header-accent-rgb), 0.42);
		transform: translateY(-1px);
	}

	.resume-arrow {
		font-size: 0.85em;
		opacity: 0.72;
		transition:
			transform 0.22s cubic-bezier(0.22, 1, 0.36, 1),
			opacity 0.2s ease;
	}

	.resume-pill:hover .resume-arrow {
		opacity: 1;
		transform: translate(1.5px, -1.5px);
	}

	.social-links {
		display: flex;
		align-items: center;
		gap: 4px;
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
			background-color 0.2s ease,
			transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
	}

	.social-links a:hover {
		color: rgb(var(--header-accent-rgb));
		background: rgba(var(--header-accent-rgb), 0.09);
		transform: translateY(-1px);
	}

	.social-links svg {
		width: 15px;
		height: 15px;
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
		background: rgba(245, 240, 232, 0.7);
		backdrop-filter: blur(10px);
		-webkit-backdrop-filter: blur(10px);
		padding: 30px 24px 44px;
	}

	.footer-inner {
		max-width: 1040px;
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
		font-size: 0.96rem;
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

	@media (prefers-reduced-motion: reduce) {
		.site-header,
		.brand-mark,
		.brand-dot,
		.nav-link,
		.nav-indicator,
		.resume-pill,
		.resume-arrow,
		.social-links a {
			transition: none;
		}
		.brand:hover .brand-mark,
		.resume-pill:hover,
		.resume-pill:hover .resume-arrow,
		.social-links a:hover {
			transform: none;
		}
	}

	@media (max-width: 767px) {
		.site-header {
			padding: 12px 16px 14px;
		}

		.site-header.scrolled {
			padding: 10px 16px 12px;
		}

		.section-links,
		.nav-divider {
			display: none;
		}

		.header-nav {
			gap: 8px;
		}

		.header-actions {
			gap: 8px;
		}

		.resume-pill {
			padding: 6px 12px;
			font-size: 0.78rem;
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
