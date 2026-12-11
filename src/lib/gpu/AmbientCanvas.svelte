<script lang="ts">
	import { onMount } from 'svelte';
	import { perlin3d } from '@typegpu/noise';
	import { common, d, tgpu, type TgpuRoot } from 'typegpu';
	import {
		BackdropUniforms,
		backdropFragment,
		backdropLayout,
		backdropVertex
	} from './backdropShader';
	import { createFallback2DRenderer, type Fallback2DRenderer } from './fallback2d';
	import { getBackdropState } from './state.svelte';

	const backdrop = getBackdropState();

	let canvas: HTMLCanvasElement | undefined = $state();
	let rendererMode = $state<'initializing' | 'webgpu' | 'canvas2d' | 'static'>('initializing');

	onMount(() => {
		if (!canvas) return;
		const canvasEl = canvas;

		let destroyed = false;
		let rafId = 0;

		const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
		let reducedMotion = reducedMotionQuery.matches;

		// Smoothly damped runtime motion state
		let targetPtrX = 0.5;
		let targetPtrY = 0.38;
		let ptrX = 0.5;
		let ptrY = 0.38;
		let ptrVelX = 0;
		let ptrVelY = 0;

		let scrollProgress = 0;
		let targetScroll = 0;
		let scrollVel = 0;
		let lastScrollY = window.scrollY;

		let focusX = 0.5;
		let focusY = 0.5;
		let focusStrength = 0;
		let accentPhase = 0;

		const readScrollProgress = () => {
			const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
			return Math.max(0, Math.min(1, window.scrollY / maxScroll));
		};
		targetScroll = readScrollProgress();
		scrollProgress = targetScroll;

		const onPointerMove = (e: PointerEvent) => {
			const w = Math.max(1, window.innerWidth);
			const h = Math.max(1, window.innerHeight);
			targetPtrX = Math.max(0, Math.min(1, e.clientX / w));
			targetPtrY = Math.max(0, Math.min(1, e.clientY / h));
		};

		const onScroll = () => {
			const nextY = window.scrollY;
			const delta = nextY - lastScrollY;
			lastScrollY = nextY;
			targetScroll = readScrollProgress();
			scrollVel = Math.max(-2.5, Math.min(2.5, scrollVel + delta * 0.004));
		};

		window.addEventListener('pointermove', onPointerMove, { passive: true });
		window.addEventListener('scroll', onScroll, { passive: true });

		let gpuRoot: TgpuRoot | null = null;
		let gpuAutoResizer: { detach(): void } | null = null;
		let perlinCache: { destroy(): void } | null = null;
		let fallback2d: Fallback2DRenderer | null = null;
		let drawFrame: ((elapsedSec: number) => void) | null = null;

		const stepMotion = (dt: number) => {
			const kFast = 1 - Math.exp(-8.5 * dt);
			const kMed = 1 - Math.exp(-4.8 * dt);
			const kSlow = 1 - Math.exp(-3.2 * dt);

			const prevX = ptrX;
			const prevY = ptrY;
			ptrX += (targetPtrX - ptrX) * kFast;
			ptrY += (targetPtrY - ptrY) * kFast;

			const instVelX = dt > 0.0001 ? (ptrX - prevX) / dt : 0;
			const instVelY = dt > 0.0001 ? (ptrY - prevY) / dt : 0;
			ptrVelX += (instVelX - ptrVelX) * kFast;
			ptrVelY += (instVelY - ptrVelY) * kFast;

			scrollProgress += (targetScroll - scrollProgress) * kMed;
			scrollVel *= Math.exp(-6.0 * dt);

			// Update focus target from hovered card if present
			const focusEl = backdrop.focusElement;
			let targetFocusStrength = 0;
			if (focusEl && focusEl.isConnected) {
				const rect = focusEl.getBoundingClientRect();
				const w = Math.max(1, window.innerWidth);
				const h = Math.max(1, window.innerHeight);
				const nextFx = Math.max(0, Math.min(1, (rect.left + rect.width * 0.5) / w));
				const nextFy = Math.max(0, Math.min(1, (rect.top + rect.height * 0.5) / h));
				focusX += (nextFx - focusX) * kFast;
				focusY += (nextFy - focusY) * kFast;
				targetFocusStrength = 1;
			}
			focusStrength += (targetFocusStrength - focusStrength) * kMed;

			const targetAccent = backdrop.hoverAccent ?? backdrop.accentPhase;
			accentPhase += (targetAccent - accentPhase) * kSlow;
		};

		const startLoop = () => {
			if (destroyed || !drawFrame) return;
			if (reducedMotion) {
				drawFrame(1.4);
				return;
			}
			let startTime = performance.now();
			let lastTime = startTime;

			const tick = (now: number) => {
				if (destroyed) return;
				const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
				lastTime = now;
				stepMotion(dt);
				drawFrame?.((now - startTime) / 1000);
				rafId = requestAnimationFrame(tick);
			};

			rafId = requestAnimationFrame(tick);
		};

		const onReducedMotionChange = (e: MediaQueryListEvent) => {
			reducedMotion = e.matches;
			cancelAnimationFrame(rafId);
			rafId = 0;
			startLoop();
		};
		reducedMotionQuery.addEventListener('change', onReducedMotionChange);

		const onFallbackResize = () => {
			if (!fallback2d) return;
			fallback2d.resize(window.innerWidth, window.innerHeight, window.devicePixelRatio || 1);
			if (reducedMotion && drawFrame) {
				drawFrame(1.4);
			}
		};

		const initFallback2D = () => {
			if (destroyed) return;
			fallback2d = createFallback2DRenderer(canvasEl);
			if (!fallback2d) {
				rendererMode = 'static';
				return;
			}
			rendererMode = 'canvas2d';
			fallback2d.resize(window.innerWidth, window.innerHeight, window.devicePixelRatio || 1);
			window.addEventListener('resize', onFallbackResize, { passive: true });

			drawFrame = (elapsedSec: number) => {
				fallback2d?.render({
					width: window.innerWidth,
					height: window.innerHeight,
					time: elapsedSec,
					scroll: scrollProgress,
					scrollVel,
					pointerX: ptrX,
					pointerY: ptrY,
					pointerSpeed: Math.hypot(ptrVelX, ptrVelY),
					focusX,
					focusY,
					focusStrength,
					accentPhase,
					reducedMotion
				});
			};

			startLoop();
		};

		const initWebGPU = async () => {
			if (typeof navigator === 'undefined' || !('gpu' in navigator) || !navigator.gpu) {
				initFallback2D();
				return;
			}

			try {
				const root = await tgpu.init({
					adapter: { powerPreference: 'low-power' }
				});
				if (destroyed) {
					root.destroy();
					return;
				}
				gpuRoot = root;

				const presentationFormat = navigator.gpu.getPreferredCanvasFormat();
				const context = root.configureContext({
					canvas: canvasEl,
					format: presentationFormat,
					alphaMode: 'opaque'
				});

				// Precompute 3D Perlin gradient cache for fast real-time sampling
				const cache = perlin3d.staticCache({
					root,
					size: d.vec3u(24, 24, 16)
				});
				perlinCache = cache;

				const uniformBuffer = root.createBuffer(BackdropUniforms).$usage('uniform');
				const bindGroup = root.createBindGroup(backdropLayout, {
					uniforms: uniformBuffer
				});

				const pipeline = root.pipe(cache.inject()).createRenderPipeline({
					vertex: backdropVertex,
					fragment: backdropFragment,
					targets: { format: presentationFormat }
				});

				await pipeline.initAsync();
				if (destroyed) return;

				const boundPipeline = pipeline.with(bindGroup);
				rendererMode = 'webgpu';

				drawFrame = (elapsedSec: number) => {
					if (destroyed) return;
					uniformBuffer.write({
						resolution: d.vec2f(Math.max(1, window.innerWidth), Math.max(1, window.innerHeight)),
						pointer: d.vec2f(ptrX, ptrY),
						pointerVel: d.vec2f(ptrVelX, ptrVelY),
						focusPos: d.vec2f(focusX, focusY),
						time: elapsedSec,
						scroll: scrollProgress,
						scrollVel,
						focusStrength,
						accentPhase,
						reducedMotion: reducedMotion ? 1 : 0
					});

					const encoder = root.createCommandEncoder();
					boundPipeline.with(encoder).withColorAttachment({ view: context }).draw(3);
					encoder.submit();
				};

				gpuAutoResizer = common.attachAutoResizer({
					root,
					canvas: canvasEl,
					onResize() {
						if (reducedMotion && drawFrame) {
							drawFrame(1.4);
						}
					}
				});

				startLoop();
			} catch {
				// Gracefully fall back to Canvas 2D with zero console errors
				perlinCache?.destroy();
				perlinCache = null;
				gpuRoot?.destroy();
				gpuRoot = null;
				initFallback2D();
			}
		};

		void initWebGPU();

		return () => {
			destroyed = true;
			cancelAnimationFrame(rafId);
			window.removeEventListener('pointermove', onPointerMove);
			window.removeEventListener('scroll', onScroll);
			window.removeEventListener('resize', onFallbackResize);
			reducedMotionQuery.removeEventListener('change', onReducedMotionChange);
			gpuAutoResizer?.detach();
			perlinCache?.destroy();
			fallback2d?.destroy();
			gpuRoot?.destroy();
		};
	});
</script>

<canvas bind:this={canvas} class="ambient-canvas" data-renderer={rendererMode} aria-hidden="true"
></canvas>

<style>
	.ambient-canvas {
		position: fixed;
		inset: 0;
		width: 100vw;
		height: 100vh;
		z-index: 0;
		pointer-events: none;
		display: block;
	}
</style>
