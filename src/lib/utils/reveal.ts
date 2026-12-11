/**
 * Svelte action that smoothly reveals elements as they enter the viewport.
 * Immediately reveals when IntersectionObserver is unavailable or reduced motion is preferred.
 */
export function reveal(node: HTMLElement, options: { delay?: number } = {}) {
	if (options.delay) {
		node.style.setProperty('--reveal-delay', `${options.delay}ms`);
	}

	const prefersReduced =
		typeof window !== 'undefined' &&
		window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

	if (prefersReduced || typeof IntersectionObserver === 'undefined') {
		node.setAttribute('data-reveal', 'visible');
		return {};
	}

	node.setAttribute('data-reveal', '');

	const observer = new IntersectionObserver(
		(entries) => {
			for (const entry of entries) {
				if (entry.isIntersecting) {
					node.setAttribute('data-reveal', 'visible');
					observer.unobserve(node);
				}
			}
		},
		{ rootMargin: '0px 0px -6% 0px', threshold: 0.06 }
	);

	observer.observe(node);

	return {
		destroy() {
			observer.disconnect();
		}
	};
}
