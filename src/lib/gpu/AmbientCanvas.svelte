<script lang="ts">
	import { onMount } from 'svelte';
	import { perlin2d, perlin3d } from '@typegpu/noise';
	import { common, d, tgpu, type TgpuRoot } from 'typegpu';
	import {
		BackdropUniforms,
		backdropFragment,
		backdropLayout,
		backdropVertex
	} from './backdropShader';
	import {
		CardSheenUniforms,
		cardSheenFragment,
		cardSheenLayout,
		cardSheenVertex
	} from './cardSheenShader';
	import { createFallback2DRenderer, type Fallback2DRenderer } from './fallback2d';
	import {
		createHeaderFallback2DRenderer,
		type HeaderFallback2DRenderer
	} from './headerFallback2d';
	import { HeaderUniforms, headerFragment, headerLayout, headerVertex } from './headerShader';
	import { clamp01, computeHeaderProximity, damp, stepSpring, type SpringState } from './motion';
	import { getBackdropState, type RendererMode } from './state.svelte';

	const backdrop = getBackdropState();

	let canvas: HTMLCanvasElement | undefined = $state();
	let rendererMode = $state<RendererMode>('initializing');

	const setMode = (mode: RendererMode) => {
		rendererMode = mode;
		backdrop.setRendererMode(mode);
	};

	onMount(() => {
		if (!canvas) return;
		const canvasEl = canvas;

		let destroyed = false;
		let rafId = 0;
		let reducedFrameQueued = false;

		const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
		let reducedMotion = reducedMotionQuery.matches;

		// Smoothly spring-damped runtime motion state shared across all GPU/2D surfaces
		let targetPtrX = 0.5;
		let targetPtrY = 0.38;
		let ptrX = 0.5;
		let ptrY = 0.38;
		let ptrVelX = 0;
		let ptrVelY = 0;
		let pointerClientY = 9999;

		let targetScroll = 0;
		let scrollSpring: SpringState = { value: 0, velocity: 0 };
		let scrollVel = 0;
		let lastScrollY = window.scrollY;
		let lastReportedScrolled = window.scrollY > 24;

		let headerPresence = lastReportedScrolled ? 1 : 0;
		let headerPtrXSpring: SpringState = { value: 0.5, velocity: 0 };
		let headerProxSpring: SpringState = { value: 0, velocity: 0 };

		let focusX = 0.5;
		let focusY = 0.5;
		let focusHalfW = 0.28;
		let focusHalfH = 0.16;
		let focusRadiusNorm = 0.022;
		let focusStrengthSpring: SpringState = { value: 0, velocity: 0 };
		let focusLocalX = 0.28;
		let focusLocalY = 0.24;
		let focusModeVal = 0;
		let focusCornerPx = 18;
		let accentPhase = 0;

		const readScrollProgress = () => {
			const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
			return clamp01(window.scrollY / maxScroll);
		};

		targetScroll = readScrollProgress();
		scrollSpring = { value: targetScroll, velocity: 0 };
		backdrop.setScrollMetrics(targetScroll, lastReportedScrolled);

		let drawFrame: ((elapsedSec: number) => void) | null = null;

		const scheduleReducedFrame = () => {
			if (!reducedMotion || destroyed || reducedFrameQueued || !drawFrame) return;
			reducedFrameQueued = true;
			requestAnimationFrame(() => {
				reducedFrameQueued = false;
				if (destroyed || !drawFrame) return;
				scrollSpring = { value: targetScroll, velocity: 0 };
				headerPresence = window.scrollY > 24 ? 1 : 0;
				accentPhase = backdrop.hoverAccent ?? backdrop.accentPhase;
				drawFrame(1.4);
			});
		};

		const onPointerMove = (e: PointerEvent) => {
			const w = Math.max(1, window.innerWidth);
			const h = Math.max(1, window.innerHeight);
			targetPtrX = clamp01(e.clientX / w);
			targetPtrY = clamp01(e.clientY / h);
			pointerClientY = e.clientY;
		};

		const onPointerLeaveWindow = () => {
			pointerClientY = 9999;
		};

		const onScroll = () => {
			const nextY = window.scrollY;
			const delta = nextY - lastScrollY;
			lastScrollY = nextY;
			targetScroll = readScrollProgress();
			scrollVel = Math.max(-2.5, Math.min(2.5, scrollVel + delta * 0.004));

			const isScrolled = nextY > 24;
			if (isScrolled !== lastReportedScrolled) {
				lastReportedScrolled = isScrolled;
				backdrop.setScrollMetrics(targetScroll, isScrolled);
			}
			scheduleReducedFrame();
		};

		window.addEventListener('pointermove', onPointerMove, { passive: true });
		document.documentElement.addEventListener('pointerleave', onPointerLeaveWindow, {
			passive: true
		});
		window.addEventListener('scroll', onScroll, { passive: true });

		// Shared GPU & 2D resources
		let gpuRoot: TgpuRoot | null = null;
		let gpuAutoResizer: { detach(): void } | null = null;
		let perlin3dCache: { destroy(): void } | null = null;
		let perlin2dCache: { destroy(): void } | null = null;
		let fallback2d: Fallback2DRenderer | null = null;
		let headerFallback2d: HeaderFallback2DRenderer | null = null;
		let boundHeaderCanvasEl: HTMLCanvasElement | null = null;
		let headerCssW = 0;
		let headerCssH = 0;
		let cardSheenCanvasEl: HTMLCanvasElement | null = null;
		let attachedSheenHost: HTMLElement | null = null;
		let sheenCssW = 0;
		let sheenCssH = 0;

		const sizeCanvasToElement = (el: HTMLCanvasElement, host: HTMLElement, maxDim = 2048) => {
			const rect = host.getBoundingClientRect();
			const cssW = Math.max(0, rect.width);
			const cssH = Math.max(0, rect.height);
			const dpr = Math.min(window.devicePixelRatio || 1, 2);
			const physW = Math.min(maxDim, Math.max(0, Math.round(cssW * dpr)));
			const physH = Math.min(maxDim, Math.max(0, Math.round(cssH * dpr)));
			if (physW > 0 && physH > 0 && (el.width !== physW || el.height !== physH)) {
				el.width = physW;
				el.height = physH;
			}
			return { cssW, cssH, physW, physH };
		};

		const stepMotion = (dt: number) => {
			const prevX = ptrX;
			const prevY = ptrY;
			ptrX = damp(ptrX, targetPtrX, 9.2, dt);
			ptrY = damp(ptrY, targetPtrY, 9.2, dt);

			const instVelX = dt > 0.0001 ? (ptrX - prevX) / dt : 0;
			const instVelY = dt > 0.0001 ? (ptrY - prevY) / dt : 0;
			ptrVelX = damp(ptrVelX, instVelX, 8.5, dt);
			ptrVelY = damp(ptrVelY, instVelY, 8.5, dt);

			// Critically damped spring for scroll progress & header presence
			scrollSpring = stepSpring(scrollSpring, targetScroll, 95, 19.5, dt);
			scrollVel *= Math.exp(-6.2 * dt);

			const targetHeaderPresence = window.scrollY > 24 ? 1 : 0;
			headerPresence = damp(headerPresence, targetHeaderPresence, 6.8, dt);

			// Spring-damped header pointer refraction
			const targetHeaderProx = computeHeaderProximity(pointerClientY, backdrop.headerHeight);
			headerPtrXSpring = stepSpring(headerPtrXSpring, targetPtrX, 110, 21, dt);
			headerProxSpring = stepSpring(headerProxSpring, targetHeaderProx, 75, 17.5, dt);

			// Active card SDF focal well & local specular coordinates
			const focusEl = backdrop.focusElement;
			let targetFocusStrength = 0;
			if (focusEl && focusEl.isConnected) {
				const rect = focusEl.getBoundingClientRect();
				const w = Math.max(1, window.innerWidth);
				const h = Math.max(1, window.innerHeight);
				const nextFx = clamp01((rect.left + rect.width * 0.5) / w);
				const nextFy = clamp01((rect.top + rect.height * 0.5) / h);
				const nextHalfW = Math.max(0.04, Math.min(0.49, (rect.width * 0.5) / w));
				const nextHalfH = Math.max(0.025, Math.min(0.49, (rect.height * 0.5) / h));
				const nextRad = Math.max(0.008, Math.min(0.06, backdrop.focusCornerRadius / h));

				if (focusStrengthSpring.value < 0.05) {
					// Snap focal rect cleanly when activating from idle so halo blooms in-place
					focusX = nextFx;
					focusY = nextFy;
					focusHalfW = nextHalfW;
					focusHalfH = nextHalfH;
					focusRadiusNorm = nextRad;
				} else {
					focusX = damp(focusX, nextFx, 13, dt);
					focusY = damp(focusY, nextFy, 13, dt);
					focusHalfW = damp(focusHalfW, nextHalfW, 11, dt);
					focusHalfH = damp(focusHalfH, nextHalfH, 11, dt);
					focusRadiusNorm = damp(focusRadiusNorm, nextRad, 11, dt);
				}

				focusCornerPx = backdrop.focusCornerRadius;
				focusLocalX = damp(focusLocalX, backdrop.focusLocalX, 14, dt);
				focusLocalY = damp(focusLocalY, backdrop.focusLocalY, 14, dt);
				focusModeVal = damp(focusModeVal, backdrop.focusMode === 'keyboard' ? 1 : 0, 10, dt);
				targetFocusStrength = 1;
			}
			focusStrengthSpring = stepSpring(focusStrengthSpring, targetFocusStrength, 88, 19, dt);

			const targetAccent = backdrop.hoverAccent ?? backdrop.accentPhase;
			accentPhase = damp(accentPhase, targetAccent, 4.2, dt);
		};

		const startLoop = () => {
			if (destroyed || !drawFrame) return;
			if (reducedMotion) {
				scrollSpring = { value: targetScroll, velocity: 0 };
				headerPresence = window.scrollY > 24 ? 1 : 0;
				accentPhase = backdrop.hoverAccent ?? backdrop.accentPhase;
				drawFrame(1.4);
				return;
			}
			const startTime = performance.now();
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

		const onWindowResize = () => {
			const dpr = window.devicePixelRatio || 1;
			if (fallback2d) {
				fallback2d.resize(window.innerWidth, window.innerHeight, dpr);
			}
			if (headerFallback2d && backdrop.headerCanvas) {
				const hRect = backdrop.headerCanvas.getBoundingClientRect();
				headerCssW = Math.max(1, hRect.width);
				headerCssH = Math.max(1, hRect.height);
				headerFallback2d.resize(headerCssW, headerCssH, dpr);
			}
			if (boundHeaderCanvasEl && !headerFallback2d) {
				const dims = sizeCanvasToElement(boundHeaderCanvasEl, boundHeaderCanvasEl, 4096);
				headerCssW = dims.cssW;
				headerCssH = dims.cssH;
			}
			if (cardSheenCanvasEl && attachedSheenHost && attachedSheenHost.isConnected) {
				const dims = sizeCanvasToElement(cardSheenCanvasEl, attachedSheenHost, 2048);
				sheenCssW = dims.cssW;
				sheenCssH = dims.cssH;
			}
			if (reducedMotion && drawFrame) {
				drawFrame(1.4);
			}
		};
		window.addEventListener('resize', onWindowResize, { passive: true });

		const initFallback2D = () => {
			if (destroyed) return;
			fallback2d = createFallback2DRenderer(canvasEl);
			if (!fallback2d) {
				setMode('static');
				return;
			}
			setMode('canvas2d');
			const dpr = window.devicePixelRatio || 1;
			fallback2d.resize(window.innerWidth, window.innerHeight, dpr);

			const ensureHeaderFallback = () => {
				const hdrCanvas = backdrop.headerCanvas;
				if (!hdrCanvas) return;
				if (hdrCanvas !== boundHeaderCanvasEl) {
					headerFallback2d?.destroy();
					headerFallback2d = createHeaderFallback2DRenderer(hdrCanvas);
					boundHeaderCanvasEl = hdrCanvas;
					if (headerFallback2d) {
						const hRect = hdrCanvas.getBoundingClientRect();
						headerCssW = Math.max(1, hRect.width);
						headerCssH = Math.max(1, hRect.height);
						headerFallback2d.resize(headerCssW, headerCssH, window.devicePixelRatio || 1);
					}
				}
			};

			drawFrame = (elapsedSec: number) => {
				const clampedScroll = clamp01(scrollSpring.value);
				const clampedFocus = clamp01(focusStrengthSpring.value);

				fallback2d?.render({
					width: window.innerWidth,
					height: window.innerHeight,
					time: elapsedSec,
					scroll: clampedScroll,
					scrollVel,
					pointerX: ptrX,
					pointerY: ptrY,
					pointerSpeed: Math.hypot(ptrVelX, ptrVelY),
					focusX,
					focusY,
					focusHalfW,
					focusHalfH,
					focusRadius: focusRadiusNorm,
					focusStrength: clampedFocus,
					accentPhase,
					headerPresence,
					reducedMotion
				});

				ensureHeaderFallback();
				if (headerFallback2d && boundHeaderCanvasEl && boundHeaderCanvasEl.isConnected) {
					if (headerCssW > 0 && headerCssH > 0) {
						headerFallback2d.render({
							width: headerCssW,
							height: headerCssH,
							scrollProgress: clampedScroll,
							scrollVel,
							accentPhase,
							pointerX: clamp01(headerPtrXSpring.value),
							pointerProximity: clamp01(headerProxSpring.value),
							scrolledPresence: headerPresence,
							reducedMotion
						});
					}
				}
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
				const backdropContext = root.configureContext({
					canvas: canvasEl,
					format: presentationFormat,
					alphaMode: 'opaque'
				});

				// Precompute shared 3D + 2D Perlin gradient caches on the single GPU root
				const cache3d = perlin3d.staticCache({
					root,
					size: d.vec3u(24, 24, 16)
				});
				perlin3dCache = cache3d;

				const cache2d = perlin2d.staticCache({
					root,
					size: d.vec2u(32, 32)
				});
				perlin2dCache = cache2d;

				// 1) Full-viewport cartographic backdrop pipeline
				const backdropUniformBuffer = root.createBuffer(BackdropUniforms).$usage('uniform');
				const backdropBindGroup = root.createBindGroup(backdropLayout, {
					uniforms: backdropUniformBuffer
				});
				const backdropPipeline = root.pipe(cache3d.inject()).createRenderPipeline({
					vertex: backdropVertex,
					fragment: backdropFragment,
					targets: { format: presentationFormat }
				});

				// 2) Sticky header luminous optical horizon pipeline
				const headerUniformBuffer = root.createBuffer(HeaderUniforms).$usage('uniform');
				const headerBindGroup = root.createBindGroup(headerLayout, {
					uniforms: headerUniformBuffer
				});
				const headerPipeline = root.pipe(cache2d.inject()).createRenderPipeline({
					vertex: headerVertex,
					fragment: headerFragment,
					targets: { format: presentationFormat }
				});

				// 3) Single reusable tactile card specular sheen pipeline
				const cardSheenUniformBuffer = root.createBuffer(CardSheenUniforms).$usage('uniform');
				const cardSheenBindGroup = root.createBindGroup(cardSheenLayout, {
					uniforms: cardSheenUniformBuffer
				});
				const cardSheenPipeline = root.pipe(cache2d.inject()).createRenderPipeline({
					vertex: cardSheenVertex,
					fragment: cardSheenFragment,
					targets: { format: presentationFormat }
				});

				await Promise.all([
					backdropPipeline.initAsync(),
					headerPipeline.initAsync(),
					cardSheenPipeline.initAsync()
				]);
				if (destroyed) return;

				const boundBackdrop = backdropPipeline.with(backdropBindGroup);
				const boundHeader = headerPipeline.with(headerBindGroup);
				const boundCardSheen = cardSheenPipeline.with(cardSheenBindGroup);

				// Configure secondary header canvas context on the shared root
				let headerContext: ReturnType<TgpuRoot['configureContext']> | null = null;
				const ensureHeaderContext = () => {
					const hdrCanvas = backdrop.headerCanvas;
					if (!hdrCanvas || !hdrCanvas.isConnected) return null;
					if (hdrCanvas !== boundHeaderCanvasEl) {
						boundHeaderCanvasEl = hdrCanvas;
						const dims = sizeCanvasToElement(hdrCanvas, hdrCanvas, 4096);
						headerCssW = dims.cssW;
						headerCssH = dims.cssH;
						headerContext = root.configureContext({
							canvas: hdrCanvas,
							format: presentationFormat,
							alphaMode: 'premultiplied'
						});
					}
					return headerContext;
				};

				// Create one single reusable canvas for hovered/focused card specular sheen
				const sheenCanvas = document.createElement('canvas');
				sheenCanvas.className = 'gpu-card-sheen-canvas';
				sheenCanvas.setAttribute('aria-hidden', 'true');
				sheenCanvas.style.position = 'absolute';
				sheenCanvas.style.inset = '0';
				sheenCanvas.style.width = '100%';
				sheenCanvas.style.height = '100%';
				sheenCanvas.style.pointerEvents = 'none';
				sheenCanvas.style.display = 'block';
				sheenCanvas.style.borderRadius = 'inherit';
				cardSheenCanvasEl = sheenCanvas;

				const cardSheenContext = root.configureContext({
					canvas: sheenCanvas,
					format: presentationFormat,
					alphaMode: 'premultiplied'
				});

				const syncSheenHost = () => {
					const targetHost = backdrop.focusSheenHost;
					if (targetHost && targetHost.isConnected) {
						if (attachedSheenHost !== targetHost) {
							attachedSheenHost = targetHost;
							targetHost.appendChild(sheenCanvas);
							const dims = sizeCanvasToElement(sheenCanvas, targetHost, 2048);
							sheenCssW = dims.cssW;
							sheenCssH = dims.cssH;
						}
					} else if (focusStrengthSpring.value <= 0.005 && attachedSheenHost) {
						sheenCanvas.remove();
						attachedSheenHost = null;
					}
				};

				setMode('webgpu');

				drawFrame = (elapsedSec: number) => {
					if (destroyed) return;
					const clampedScroll = clamp01(scrollSpring.value);
					const clampedFocus = clamp01(focusStrengthSpring.value);
					const reducedFlag = reducedMotion ? 1 : 0;

					backdropUniformBuffer.write({
						resolution: d.vec2f(Math.max(1, window.innerWidth), Math.max(1, window.innerHeight)),
						pointer: d.vec2f(ptrX, ptrY),
						pointerVel: d.vec2f(ptrVelX, ptrVelY),
						focusPos: d.vec2f(focusX, focusY),
						focusHalfSize: d.vec2f(focusHalfW, focusHalfH),
						time: elapsedSec,
						scroll: clampedScroll,
						scrollVel,
						focusStrength: clampedFocus,
						focusRadius: focusRadiusNorm,
						accentPhase,
						headerPresence,
						reducedMotion: reducedFlag
					});

					const encoder = root.createCommandEncoder();

					// Pass 1: Full-viewport backdrop
					boundBackdrop.with(encoder).withColorAttachment({ view: backdropContext }).draw(3);

					// Pass 2: Sticky top header optical strip (same encoder, zero extra submit)
					const hdrCtx = ensureHeaderContext();
					if (
						hdrCtx &&
						boundHeaderCanvasEl &&
						boundHeaderCanvasEl.width > 0 &&
						boundHeaderCanvasEl.height > 0 &&
						headerCssW > 0 &&
						headerCssH > 0
					) {
						headerUniformBuffer.write({
							resolution: d.vec2f(headerCssW, headerCssH),
							time: elapsedSec,
							scrollProgress: clampedScroll,
							scrollVel,
							accentPhase,
							pointerX: clamp01(headerPtrXSpring.value),
							pointerProximity: clamp01(headerProxSpring.value),
							scrolledPresence: headerPresence,
							reducedMotion: reducedFlag
						});
						boundHeader
							.with(encoder)
							.withColorAttachment({
								view: hdrCtx,
								clearValue: { r: 0, g: 0, b: 0, a: 0 },
								loadOp: 'clear',
								storeOp: 'store'
							})
							.draw(3);
					}

					// Pass 3: Active card specular edge & surface sheen (skipped when idle)
					syncSheenHost();
					if (
						clampedFocus > 0.005 &&
						sheenCanvas.isConnected &&
						sheenCanvas.width > 0 &&
						sheenCanvas.height > 0 &&
						sheenCssW > 0 &&
						sheenCssH > 0
					) {
						cardSheenUniformBuffer.write({
							resolution: d.vec2f(sheenCssW, sheenCssH),
							pointer: d.vec2f(clamp01(focusLocalX), clamp01(focusLocalY)),
							time: elapsedSec,
							intensity: clampedFocus,
							accentPhase,
							cornerRadius: focusCornerPx,
							focusMode: clamp01(focusModeVal),
							reducedMotion: reducedFlag
						});
						boundCardSheen
							.with(encoder)
							.withColorAttachment({
								view: cardSheenContext,
								clearValue: { r: 0, g: 0, b: 0, a: 0 },
								loadOp: 'clear',
								storeOp: 'store'
							})
							.draw(3);
					}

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
				cardSheenCanvasEl?.remove();
				cardSheenCanvasEl = null;
				attachedSheenHost = null;
				boundHeaderCanvasEl = null;
				perlin3dCache?.destroy();
				perlin3dCache = null;
				perlin2dCache?.destroy();
				perlin2dCache = null;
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
			document.documentElement.removeEventListener('pointerleave', onPointerLeaveWindow);
			window.removeEventListener('scroll', onScroll);
			window.removeEventListener('resize', onWindowResize);
			reducedMotionQuery.removeEventListener('change', onReducedMotionChange);
			cardSheenCanvasEl?.remove();
			gpuAutoResizer?.detach();
			perlin3dCache?.destroy();
			perlin2dCache?.destroy();
			fallback2d?.destroy();
			headerFallback2d?.destroy();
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
