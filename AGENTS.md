# AGENTS.md — Casey Portfolio (`caHaber/casey-portfolio`)

Personal portfolio for Casey Haber built with SvelteKit 2, Svelte 5 (runes), Vite 7, TypeScript, and `pnpm`.

## Direction & Architecture

- **Primary modernization directive:** Convert the visual/background/motion layer from Three.js / Threlte (`@threlte/*`, `three`) to **TypeGPU (`typegpu` v0.12.12 + `unplugin-typegpu`)** so the portfolio is **slicker, cooler, simpler, and lighter** with smooth, high-craft GPU animations.
- **Read the bundled TypeGPU skill first:** `.agents/skills/typegpu/SKILL.md` (exact v0.12.12 APIs, `'use gpu'`, WGSL resolution, `unplugin-typegpu` Vite plugin, Oklab color mixing, SDFs, and clean uniform updates).
- **Graceful fallback & accessibility:** Always provide a clean visual fallback (Canvas 2D or CSS ambient motion) when `navigator.gpu` is unavailable (headless Chromium, older browsers, low-power devices) and honor `prefers-reduced-motion`.
- **Keep the content intact:** Preserve Casey's experience sections (`src/lib/data/projects.ts`), research highlights, resume overlay (`src/lib/docs/resume.md`, `ResumeOverlay.svelte`), and static project images (`/static/images/...`).
- **Keep it simple and crisp:** Prefer cohesive typography, editorial pacing, generous whitespace, responsive mobile + desktop layouts, and restrained interactive polish over heavy 3D scene boilerplate.

## Commands

```bash
# Install dependencies (never download Puppeteer's bundled Chrome)
PUPPETEER_SKIP_DOWNLOAD=1 pnpm install --frozen-lockfile

# Dev server (factory previews run through portless)
pnpm dev

# Typecheck, lint, test, and build
pnpm check
pnpm lint
pnpm test        # when Vitest / unit tests are configured
pnpm build
```

## Before a PR

`.factory/verify` must pass from a clean checkout:
- `pnpm install --frozen-lockfile --prefer-offline` (using shared `~/.cache/pnpm-store`, `PUPPETEER_SKIP_DOWNLOAD=1`)
- `pnpm check` (`svelte-kit sync` + `svelte-check`, 0 errors)
- `pnpm test` (automatically executed when a `test` script is defined in `package.json`—add Vitest + TypeGPU WGSL resolution tests as part of the TypeGPU conversion)
- `pnpm build` (production Vite/SvelteKit build)
- `vite preview` smoke check verifying `/` serves cleanly with expected page content
- After `.factory/verify`, the factory also launches a live `portless` preview and verifies visible text and zero console errors in headless Chromium (`agent-browser`).
