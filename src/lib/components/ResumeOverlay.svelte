<script lang="ts">
	import Resume from '$lib/docs/resume.md';

	let { onclose }: { onclose: () => void } = $props();

	// Resume styles, injected at runtime so they apply globally (Svelte's
	// scope-hashing would otherwise miss the markdown-rendered nodes).
	const RESUME_CSS = `
		.resume-doc {
			max-width: 820px;
			margin: 0 auto;
			padding: 48px 56px 80px;
			background: #fdfaf3;
			box-shadow: 0 8px 36px rgba(22, 24, 26, 0.08);
			border: 1px solid #e4ddd0;
			border-radius: 12px;
			color: #16181a;
			font-family: 'Parclo Serif', Georgia, 'Times New Roman', serif;
			line-height: 1.6;
		}
		.resume-doc > :first-child { margin-top: 0; }
		.resume-doc h1 {
			font-size: 2.3rem;
			font-weight: 800;
			letter-spacing: -0.02em;
			margin: 0 0 0.15em;
			line-height: 1.1;
		}
		.resume-doc h1 + p strong { font-weight: 600; color: #2b5c8a; }
		.resume-doc h2 {
			font-size: 0.9rem;
			font-weight: 700;
			text-transform: uppercase;
			letter-spacing: 0.08em;
			color: #5a5245;
			margin: 2.2em 0 0.6em;
			padding-bottom: 0.3em;
			border-bottom: 1px solid #d5cfc4;
		}
		.resume-doc h3 {
			font-size: 1.05rem;
			font-weight: 700;
			margin: 1.5em 0 0.3em;
		}
		.resume-doc p { margin: 0.5em 0; overflow-wrap: anywhere; }
		.resume-doc h3 + p em {
			color: #5a5245;
			font-style: italic;
			font-size: 0.92em;
		}
		.resume-doc strong { font-weight: 700; }
		.resume-doc a {
			color: #2b5c8a;
			text-decoration: underline;
			text-underline-offset: 2px;
			text-decoration-thickness: 1px;
		}
		.resume-doc a:hover { color: #1b4368; }
		.resume-doc hr {
			border: none;
			border-top: 1px solid #e8e2d8;
			margin: 1.8em 0;
		}
		.resume-doc ul { padding-left: 1.4em; margin: 0.7em 0; }
		.resume-doc li { margin: 0.45em 0; line-height: 1.55; }
		.resume-doc table {
			border-collapse: collapse;
			margin: 0.6em 0 1em;
			width: 100%;
		}
		.resume-doc thead { display: none; }
		.resume-doc td {
			padding: 0.35em 0.8em 0.35em 0;
			vertical-align: top;
			border: none;
		}
		.resume-doc tbody tr td:first-child {
			font-weight: 600;
			white-space: nowrap;
			color: #5a5245;
			width: 1%;
			padding-right: 1.5em;
		}
		@media (max-width: 640px) {
			.resume-doc {
				padding: 28px 20px 56px;
			}
			.resume-doc h1 {
				font-size: 1.8rem;
			}
			.resume-doc tbody tr {
				display: flex;
				flex-direction: column;
				margin-bottom: 0.6em;
			}
			.resume-doc tbody tr td:first-child {
				width: auto;
				padding-right: 0;
			}
		}
	`;

	$effect(() => {
		const tag = document.createElement('style');
		tag.textContent = RESUME_CSS;
		document.head.appendChild(tag);
		const prevOverflow = document.body.style.overflow;
		document.body.style.overflow = 'hidden';
		return () => {
			tag.remove();
			document.body.style.overflow = prevOverflow;
		};
	});

	function onkey(e: KeyboardEvent) {
		if (e.key === 'Escape') onclose();
	}
</script>

<svelte:window onkeydown={onkey} />

<div class="overlay" role="dialog" aria-modal="true" aria-label="Resume">
	<header class="bar">
		<span class="bar-title">Casey Haber — Resume</span>
		<div class="bar-actions">
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
			<a class="action download" href="/resume.pdf" download="casey-haber-resume.pdf">
				Download PDF
			</a>
			<button class="action close" type="button" onclick={onclose} aria-label="Close resume">
				×
			</button>
		</div>
	</header>
	<div class="scroll">
		<article class="resume-doc">
			<Resume />
		</article>
	</div>
</div>

<style>
	.overlay {
		position: fixed;
		inset: 0;
		background: rgba(245, 240, 232, 0.94);
		backdrop-filter: blur(12px);
		-webkit-backdrop-filter: blur(12px);
		z-index: 1000;
		display: flex;
		flex-direction: column;
		animation: overlayFade 0.2s ease both;
	}

	@keyframes overlayFade {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.overlay {
			animation: none;
		}
	}

	.bar {
		flex: 0 0 auto;
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 12px;
		padding: 14px 24px;
		background: rgba(245, 240, 232, 0.92);
		backdrop-filter: blur(10px);
		border-bottom: 1px solid #e2dccf;
		position: sticky;
		top: 0;
		z-index: 1;
	}

	.bar-title {
		font-family: var(--font-sans);
		font-size: 0.85rem;
		font-weight: 600;
		color: var(--ink-muted);
	}

	.bar-actions {
		display: flex;
		align-items: center;
		gap: 12px;
	}

	.action {
		font-family: var(--font-sans);
		cursor: pointer;
		border: none;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		text-decoration: none;
	}

	.download {
		background: var(--accent);
		color: #fdfaf3;
		padding: 8px 16px;
		font-size: 0.85rem;
		font-weight: 600;
		border-radius: 999px;
		letter-spacing: 0.01em;
		transition: background-color 0.15s ease;
	}

	.download:hover {
		background: var(--accent-strong);
	}

	.close {
		background: transparent;
		color: var(--ink);
		font-size: 1.6rem;
		line-height: 1;
		width: 36px;
		height: 36px;
		border-radius: 999px;
		transition:
			color 0.15s ease,
			background-color 0.15s ease;
	}

	.close:hover {
		color: var(--accent);
		background: rgba(43, 92, 138, 0.09);
	}

	.scroll {
		flex: 1 1 auto;
		overflow: auto;
		padding: 28px 16px 72px;
	}

	@media (max-width: 640px) {
		.bar {
			padding: 12px 16px;
		}
		.bar-title {
			font-size: 0.8rem;
		}
		.scroll {
			padding: 16px 12px 48px;
		}
	}
</style>
