# Design-system preview build

This preview is isolated from production. Cloudflare Pages runs the exact build from this directory.

## Build

`npm run build` (Cloudflare installs the pinned dependencies before running the build)

The build first compiles `../t4h-portfolio-theme.tsx` with the pinned Astryx CLI (0.7.17), then builds the React 19.3.1 preview with Vite 8.4.0.

## Pass conditions

- Astryx theme compilation succeeds and emits CSS, JS and declarations.
- Vite build succeeds.
- The preview renders all seven workbook layers and three A/B/C templates.
- The light/dark switch changes the Astryx Theme provider mode.
- No production brand registry, asset IDs or source workbook rows are mutated.

## Source authority

The OIKOS portfolio workbook owns the palette, brand assignments and templates. The JSON/CSS files in the parent directory are the derived inputs. Astryx is the React implementation only; other output formats use their native adapters.

Preview branch: `sandbox/oikos-design-system-preview`. This branch is intentionally non-production until the build and deployed preview pass.

Cloudflare preview path filtering is set to all commits; this note confirms the source revision after the filter correction.

The preview build uses the npm-published Astryx stable release and Cloudflare Pages dependency installation.

The theme source is copied into the demo build root before compilation so Node resolves the pinned Astryx packages from this project's `node_modules`; the OIKOS source file remains the single input and the validator checks its token parity before the copy.
