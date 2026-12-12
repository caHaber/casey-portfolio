<script lang="ts">
	import { experience, research } from '$lib/data/projects';
	import {
		accentPhaseToRgbChannels,
		computeLocalPointer,
		resolveCardAccentPhase,
		type NavSectionId
	} from '$lib/gpu/motion';
	import { getBackdropState } from '$lib/gpu/state.svelte';
	import { reveal } from '$lib/utils/reveal';
	import ProjectCard from './ProjectCard.svelte';

	const backdrop = getBackdropState();

	const researchKinds = ['Award', 'Workshop', 'Patent'] as const;

	function trackSectionAccent(
		node: HTMLElement,
		params: { phase: number; navSection: NavSectionId }
	) {
		if (typeof IntersectionObserver === 'undefined') return {};
		const observer = new IntersectionObserver(
			(entries) => {
				for (const entry of entries) {
					if (entry.isIntersecting) {
						backdrop.setSectionAccent(params.phase, params.navSection);
					}
				}
			},
			{ rootMargin: '-25% 0px -45% 0px', threshold: 0.01 }
		);
		observer.observe(node);
		return {
			destroy() {
				observer.disconnect();
			}
		};
	}

	/**
	 * Lightweight Svelte action that couples any secondary editorial card
	 * (research highlights, education block) to the shared TypeGPU backdrop focal well
	 * and specular card-sheen surface with zero per-frame layout thrash.
	 */
	function coupleSurface(node: HTMLElement, accentPhase: number) {
		const accentRgb = accentPhaseToRgbChannels(accentPhase);
		node.style.setProperty('--card-accent-rgb', accentRgb);

		let cachedRect: DOMRect | null = null;
		const findSheenHost = () => node.querySelector<HTMLElement>('.sheen-host');

		const activate = (mode: 'pointer' | 'keyboard') => {
			backdrop.setFocus(node, {
				accentPhase,
				cornerRadius: 15,
				mode,
				sheenHost: findSheenHost()
			});
		};

		const onPointerEnter = (e: PointerEvent) => {
			cachedRect = node.getBoundingClientRect();
			const local = computeLocalPointer(e.clientX, e.clientY, cachedRect);
			node.style.setProperty('--card-px', `${(local.x * 100).toFixed(1)}%`);
			node.style.setProperty('--card-py', `${(local.y * 100).toFixed(1)}%`);
			activate('pointer');
			backdrop.setFocusPointer(node, local.x, local.y);
		};

		const onPointerMove = (e: PointerEvent) => {
			if (!cachedRect) {
				cachedRect = node.getBoundingClientRect();
			}
			const local = computeLocalPointer(e.clientX, e.clientY, cachedRect);
			node.style.setProperty('--card-px', `${(local.x * 100).toFixed(1)}%`);
			node.style.setProperty('--card-py', `${(local.y * 100).toFixed(1)}%`);
			backdrop.setFocusPointer(node, local.x, local.y);
		};

		const onPointerLeave = () => {
			cachedRect = null;
			if (!node.contains(document.activeElement)) {
				backdrop.clearFocus(node);
			}
		};

		const onFocusIn = () => {
			node.style.setProperty('--card-px', '24%');
			node.style.setProperty('--card-py', '22%');
			activate('keyboard');
		};

		const onFocusOut = (e: FocusEvent) => {
			const nextTarget = e.relatedTarget as Node | null;
			if (nextTarget && node.contains(nextTarget)) return;
			cachedRect = null;
			backdrop.clearFocus(node);
		};

		node.addEventListener('pointerenter', onPointerEnter);
		node.addEventListener('pointermove', onPointerMove);
		node.addEventListener('pointerleave', onPointerLeave);
		node.addEventListener('focusin', onFocusIn);
		node.addEventListener('focusout', onFocusOut);

		return {
			destroy() {
				node.removeEventListener('pointerenter', onPointerEnter);
				node.removeEventListener('pointermove', onPointerMove);
				node.removeEventListener('pointerleave', onPointerLeave);
				node.removeEventListener('focusin', onFocusIn);
				node.removeEventListener('focusout', onFocusOut);
				backdrop.clearFocus(node);
			}
		};
	}
</script>

<div class="portfolio" id="work">
	{#each experience as section, sectionIdx (section.company)}
		{@const sectionPhase = sectionIdx + 1}
		{@const sectionRgb = accentPhaseToRgbChannels(sectionPhase)}
		<section
			class="experience-section"
			style={`--section-accent-rgb: ${sectionRgb};`}
			use:trackSectionAccent={{ phase: sectionPhase, navSection: 'work' }}
			aria-labelledby={`company-${sectionIdx}`}
		>
			<header class="section-header" use:reveal>
				<div class="section-heading-group">
					<span class="section-index" aria-hidden="true">0{sectionIdx + 1}</span>
					<div>
						<h2 id={`company-${sectionIdx}`}>{section.company}</h2>
						<p class="role">{section.role}</p>
					</div>
				</div>
				<span class="period">{section.period}</span>
			</header>

			<div class="project-stack">
				{#each section.projects as project, projectIdx (project.title)}
					<ProjectCard
						{project}
						company={section.company}
						reversed={(sectionIdx + projectIdx) % 2 === 1}
						accentIndex={sectionPhase}
						index={projectIdx}
					/>
				{/each}
			</div>
		</section>
	{/each}

	<section
		id="research"
		class="editorial-block"
		style={`--section-accent-rgb: ${accentPhaseToRgbChannels(3.6)};`}
		use:trackSectionAccent={{ phase: 3.6, navSection: 'research' }}
		aria-labelledby="research-heading"
	>
		<header class="section-header" use:reveal>
			<div class="section-heading-group">
				<span class="section-index" aria-hidden="true">04</span>
				<div>
					<h2 id="research-heading">Research &amp; Publications</h2>
					<p class="role">Peer-reviewed visualization research &amp; patents</p>
				</div>
			</div>
		</header>

		<ul class="research-list">
			{#each research as item, idx (item.title)}
				<li use:reveal={{ delay: idx * 70 }}>
					<!-- eslint-disable svelte/no-navigation-without-resolve -->
					<a
						href={item.href}
						target="_blank"
						rel="noopener noreferrer"
						class="research-card tactile-surface"
						use:coupleSurface={resolveCardAccentPhase(3.6, idx)}
					>
						<!-- eslint-enable svelte/no-navigation-without-resolve -->
						<div class="sheen-host" aria-hidden="true"></div>
						<div class="research-inner">
							<div class="research-top">
								<div class="research-heading-wrap">
									<span class="research-badge" aria-hidden="true">
										{researchKinds[idx] ?? 'Research'}
									</span>
									<span class="research-title">{item.title}</span>
								</div>
								<span class="research-arrow" aria-hidden="true">↗</span>
							</div>
							<p class="research-desc">{item.description}</p>
						</div>
					</a>
				</li>
			{/each}
		</ul>
	</section>

	<section
		id="education"
		class="editorial-block"
		style={`--section-accent-rgb: ${accentPhaseToRgbChannels(4)};`}
		use:trackSectionAccent={{ phase: 4, navSection: 'education' }}
		aria-labelledby="education-heading"
	>
		<header class="section-header" use:reveal>
			<div class="section-heading-group">
				<span class="section-index" aria-hidden="true">05</span>
				<div>
					<h2 id="education-heading">Education</h2>
					<p class="role">University of San Francisco</p>
				</div>
			</div>
		</header>

		<div class="edu-card tactile-surface" use:reveal use:coupleSurface={4}>
			<div class="sheen-host" aria-hidden="true"></div>
			<div class="edu-inner">
				<div class="edu-header">
					<h3>B.S. Computer Science, Minor in Design · University of San Francisco</h3>
				</div>
				<ul class="edu-list">
					<li>
						Teaching Assistant — Data Visualization (CS360), Assembly &amp; CPU Design (CS315).
					</li>
					<li>
						Research Assistant — Data visualization research (multi-class scatterplot defaults,
						published at ACM BELIV) and African American Studies research.
					</li>
				</ul>
			</div>
		</div>
	</section>
</div>

<style>
	.portfolio {
		position: relative;
		z-index: 2;
		max-width: 1040px;
		margin: 0 auto;
		padding: 16px 24px 116px;
		display: flex;
		flex-direction: column;
		gap: 92px;
	}

	.experience-section,
	.editorial-block {
		scroll-margin-top: 96px;
	}

	.section-header {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		justify-content: space-between;
		gap: 12px 24px;
		padding-bottom: 18px;
		margin-bottom: 30px;
		border-bottom: 1px solid var(--border-warm);
	}

	.section-heading-group {
		display: flex;
		align-items: baseline;
		gap: 16px;
	}

	.section-index {
		display: inline-flex;
		align-items: center;
		gap: 7px;
		font-family: var(--font-mono);
		font-size: 0.78rem;
		font-weight: 600;
		color: rgb(var(--section-accent-rgb));
		letter-spacing: 0.05em;
	}

	.section-index::before {
		content: '';
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: rgb(var(--section-accent-rgb));
		opacity: 0.72;
	}

	h2 {
		font-family: var(--font-serif);
		font-size: clamp(1.65rem, 3.2vw, 2.25rem);
		font-weight: 800;
		letter-spacing: -0.022em;
		line-height: 1.15;
		color: var(--ink);
	}

	.role {
		font-size: 0.98rem;
		font-weight: 400;
		color: var(--ink-muted);
		margin-top: 4px;
	}

	.period {
		font-family: var(--font-mono);
		font-size: 0.78rem;
		font-weight: 500;
		color: var(--ink-subtle);
		background: rgba(253, 250, 243, 0.78);
		border: 1px solid rgba(var(--section-accent-rgb), 0.18);
		box-shadow: inset 0 1px 0 rgba(255, 253, 248, 0.8);
		padding: 5px 12px;
		border-radius: 999px;
		white-space: nowrap;
	}

	.project-stack {
		display: flex;
		flex-direction: column;
		gap: 26px;
	}

	.research-list {
		list-style: none;
		display: grid;
		gap: 14px;
	}

	.research-card {
		display: block;
		padding: 21px 25px;
		border-radius: 15px;
		background: var(--paper-elevated);
		border: 1px solid rgba(var(--card-accent-rgb), 0.14);
		backdrop-filter: blur(10px) saturate(1.06);
		-webkit-backdrop-filter: blur(10px) saturate(1.06);
		box-shadow:
			inset 0 1px 0 rgba(255, 253, 248, 0.75),
			var(--shadow-card);
		text-decoration: none;
		color: inherit;
		transition:
			transform 0.3s cubic-bezier(0.22, 1, 0.36, 1),
			border-color 0.24s ease,
			background-color 0.24s ease,
			box-shadow 0.3s ease;
	}

	.research-card:hover,
	.research-card:focus-visible {
		transform: translateY(-2px);
		background: var(--paper-elevated-hover);
		border-color: rgba(var(--card-accent-rgb), 0.32);
		box-shadow:
			inset 0 1px 0 rgba(255, 253, 248, 0.9),
			0 14px 32px -14px rgba(var(--card-accent-rgb), 0.18),
			var(--shadow-card-hover);
	}

	.research-inner {
		position: relative;
		z-index: 4;
	}

	.research-top {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 14px;
		margin-bottom: 8px;
	}

	.research-heading-wrap {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 10px;
	}

	.research-badge {
		font-family: var(--font-mono);
		font-size: 0.68rem;
		font-weight: 600;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: rgb(var(--card-accent-rgb));
		background: rgba(var(--card-accent-rgb), 0.08);
		border: 1px solid rgba(var(--card-accent-rgb), 0.16);
		padding: 2px 8px;
		border-radius: 999px;
	}

	.research-title {
		font-size: 1.09rem;
		font-weight: 700;
		letter-spacing: -0.012em;
		color: var(--ink);
		transition: color 0.2s ease;
	}

	.research-card:hover .research-title,
	.research-card:focus-visible .research-title {
		color: var(--accent-strong);
	}

	.research-arrow {
		font-family: var(--font-sans);
		font-size: 0.9rem;
		color: rgb(var(--card-accent-rgb));
		opacity: 0.65;
		flex-shrink: 0;
		transition:
			transform 0.22s cubic-bezier(0.22, 1, 0.36, 1),
			opacity 0.22s ease;
	}

	.research-card:hover .research-arrow,
	.research-card:focus-visible .research-arrow {
		opacity: 1;
		transform: translate(2px, -2px);
	}

	.research-desc {
		font-size: 0.94rem;
		line-height: 1.64;
		color: var(--ink-muted);
	}

	.edu-card {
		padding: 26px 28px;
		border-radius: 15px;
		background: var(--paper-elevated);
		border: 1px solid rgba(var(--card-accent-rgb), 0.14);
		backdrop-filter: blur(10px) saturate(1.06);
		-webkit-backdrop-filter: blur(10px) saturate(1.06);
		box-shadow:
			inset 0 1px 0 rgba(255, 253, 248, 0.75),
			var(--shadow-card);
		transition:
			border-color 0.26s ease,
			background-color 0.26s ease,
			box-shadow 0.3s ease;
	}

	.edu-card:hover {
		background: var(--paper-elevated-hover);
		border-color: rgba(var(--card-accent-rgb), 0.26);
		box-shadow:
			inset 0 1px 0 rgba(255, 253, 248, 0.9),
			var(--shadow-card-hover);
	}

	.edu-inner {
		position: relative;
		z-index: 4;
	}

	.edu-card h3 {
		font-size: 1.14rem;
		font-weight: 700;
		letter-spacing: -0.012em;
		color: var(--ink);
		margin-bottom: 14px;
		line-height: 1.35;
	}

	.edu-list {
		list-style: none;
		display: flex;
		flex-direction: column;
		gap: 10px;
	}

	.edu-list li {
		position: relative;
		padding-left: 1.35em;
		font-size: 0.95rem;
		line-height: 1.62;
		color: var(--ink-muted);
	}

	.edu-list li::before {
		content: '—';
		position: absolute;
		left: 0;
		color: rgb(var(--card-accent-rgb));
		opacity: 0.75;
	}

	@media (prefers-reduced-motion: reduce) {
		.research-card,
		.research-title,
		.research-arrow,
		.edu-card {
			transition: none;
		}
		.research-card:hover,
		.research-card:focus-visible,
		.research-card:hover .research-arrow,
		.research-card:focus-visible .research-arrow {
			transform: none;
		}
	}

	@media (max-width: 767px) {
		.portfolio {
			padding: 8px 18px 80px;
			gap: 64px;
		}

		.section-header {
			margin-bottom: 20px;
		}

		.section-heading-group {
			gap: 10px;
		}

		.research-card {
			padding: 17px 18px;
		}

		.edu-card {
			padding: 20px 20px;
		}
	}
</style>
