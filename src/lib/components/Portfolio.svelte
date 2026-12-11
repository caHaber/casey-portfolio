<script lang="ts">
	import { experience, research } from '$lib/data/projects';
	import { getBackdropState } from '$lib/gpu/state.svelte';
	import { reveal } from '$lib/utils/reveal';
	import ProjectCard from './ProjectCard.svelte';

	const backdrop = getBackdropState();

	function trackSectionAccent(node: HTMLElement, accentIndex: number) {
		if (typeof IntersectionObserver === 'undefined') return {};
		const observer = new IntersectionObserver(
			(entries) => {
				for (const entry of entries) {
					if (entry.isIntersecting) {
						backdrop.setSectionAccent(accentIndex);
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
</script>

<div class="portfolio" id="work">
	{#each experience as section, sectionIdx (section.company)}
		<section
			class="experience-section"
			use:trackSectionAccent={sectionIdx + 1}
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
						reversed={(sectionIdx + projectIdx) % 2 === 1}
						accentIndex={sectionIdx + 1}
						index={projectIdx}
					/>
				{/each}
			</div>
		</section>
	{/each}

	<section
		id="research"
		class="editorial-block"
		use:trackSectionAccent={3}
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
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
					<a href={item.href} target="_blank" rel="noopener noreferrer" class="research-card">
						<div class="research-top">
							<span class="research-title">{item.title}</span>
							<span class="research-arrow" aria-hidden="true">↗</span>
						</div>
						<p class="research-desc">{item.description}</p>
					</a>
				</li>
			{/each}
		</ul>
	</section>

	<section id="education" class="editorial-block" aria-labelledby="education-heading">
		<header class="section-header" use:reveal>
			<div class="section-heading-group">
				<span class="section-index" aria-hidden="true">05</span>
				<div>
					<h2 id="education-heading">Education</h2>
					<p class="role">University of San Francisco</p>
				</div>
			</div>
		</header>

		<div class="edu-card" use:reveal>
			<h3>B.S. Computer Science, Minor in Design · University of San Francisco</h3>
			<ul class="edu-list">
				<li>Teaching Assistant — Data Visualization (CS360), Assembly &amp; CPU Design (CS315).</li>
				<li>
					Research Assistant — Data visualization research (multi-class scatterplot defaults,
					published at ACM BELIV) and African American Studies research.
				</li>
			</ul>
		</div>
	</section>
</div>

<style>
	.portfolio {
		position: relative;
		z-index: 2;
		max-width: 1024px;
		margin: 0 auto;
		padding: 16px 24px 112px;
		display: flex;
		flex-direction: column;
		gap: 88px;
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
		margin-bottom: 28px;
		border-bottom: 1px solid var(--border-warm);
	}

	.section-heading-group {
		display: flex;
		align-items: baseline;
		gap: 16px;
	}

	.section-index {
		font-family: var(--font-mono);
		font-size: 0.78rem;
		font-weight: 600;
		color: var(--accent);
		opacity: 0.75;
		letter-spacing: 0.04em;
	}

	h2 {
		font-family: var(--font-serif);
		font-size: clamp(1.65rem, 3.2vw, 2.2rem);
		font-weight: 800;
		letter-spacing: -0.02em;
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
		font-size: 0.8rem;
		font-weight: 500;
		color: var(--ink-subtle);
		background: rgba(253, 250, 243, 0.72);
		border: 1px solid var(--border-warm);
		padding: 5px 12px;
		border-radius: 999px;
		white-space: nowrap;
	}

	.project-stack {
		display: flex;
		flex-direction: column;
		gap: 24px;
	}

	.research-list {
		list-style: none;
		display: grid;
		gap: 14px;
	}

	.research-card {
		display: block;
		padding: 20px 24px;
		border-radius: 14px;
		background: var(--paper-elevated);
		border: 1px solid var(--border);
		backdrop-filter: blur(8px);
		-webkit-backdrop-filter: blur(8px);
		text-decoration: none;
		color: inherit;
		transition:
			transform 0.25s cubic-bezier(0.22, 1, 0.36, 1),
			border-color 0.2s ease,
			background-color 0.2s ease,
			box-shadow 0.25s ease;
	}

	.research-card:hover {
		transform: translateY(-2px);
		background: rgba(253, 250, 243, 0.94);
		border-color: rgba(43, 92, 138, 0.3);
		box-shadow: 0 10px 26px rgba(22, 24, 26, 0.06);
	}

	.research-top {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 12px;
		margin-bottom: 6px;
	}

	.research-title {
		font-size: 1.08rem;
		font-weight: 700;
		color: var(--accent-strong);
	}

	.research-arrow {
		font-family: var(--font-sans);
		font-size: 0.9rem;
		color: var(--accent);
		opacity: 0.65;
		transition:
			transform 0.2s ease,
			opacity 0.2s ease;
	}

	.research-card:hover .research-arrow {
		opacity: 1;
		transform: translate(2px, -2px);
	}

	.research-desc {
		font-size: 0.94rem;
		line-height: 1.62;
		color: var(--ink-muted);
	}

	.edu-card {
		padding: 24px 28px;
		border-radius: 14px;
		background: var(--paper-elevated);
		border: 1px solid var(--border);
		backdrop-filter: blur(8px);
		-webkit-backdrop-filter: blur(8px);
	}

	.edu-card h3 {
		font-size: 1.12rem;
		font-weight: 700;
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
		padding-left: 1.25em;
		font-size: 0.95rem;
		line-height: 1.6;
		color: var(--ink-muted);
	}

	.edu-list li::before {
		content: '—';
		position: absolute;
		left: 0;
		color: var(--accent);
		opacity: 0.7;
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
			padding: 16px 18px;
		}

		.edu-card {
			padding: 18px 20px;
		}
	}
</style>
