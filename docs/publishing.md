# Publishing

This document prepares the repository for a public GitHub release. The repository is `https://github.com/matias14acevedo-svg/greensystems`; a fork that publishes elsewhere replaces `matias14acevedo-svg` with its own account.

## Pre-flight

- [ ] `npm run check` passes.
- [ ] `npm run build` has been run and generated assets are committed.
- [ ] `README.md` links resolve.
- [ ] `LICENSE` is present and correct.
- [ ] `CHANGELOG.md` describes the release.
- [ ] No secrets, local paths, or private data are committed.
- [ ] GreenSystems font files are present with `assets/fonts/greensystems/README.md`, and `node tools/build-font.js --check` passes.
- [ ] Chakra Petch font files are present with `assets/fonts/chakra-petch/OFL.txt`.
- [ ] Lazenby Computer font files are present with `assets/fonts/lazenby-computer/LICENSE.txt`.
- [ ] No font file from `assets/fonts/local/` is staged; only its `README.md` is tracked.
- [ ] Sample names and metrics are clearly illustrative.
- [x] Account placeholders are replaced in `docs/`, `CONTRIBUTING.md`, `.github/ISSUE_TEMPLATE/config.yml` and `SECURITY.md`.
- [ ] The GitHub links in `gallery/index.html`, `gallery/icons.html` and `gallery/illustrations.html` point to the published repository.

## Create the repository

```bash
git init
git add .
git commit -m "release: greensystems v2.0.0"
git branch -M main
git remote add origin https://github.com/matias14acevedo-svg/greensystems.git
git push -u origin main
```

If `git` is not configured on this machine:

```bash
git config user.name "Your Name"
git config user.email "you@example.com"
```

## Repository settings

### About

- **Description:** `Dependency-free dark technical design system: SVG diagrams, 163 icons, an eighteen-head connector grammar, charts and a JSON generator.`
- **Website:** `https://matias14acevedo-svg.github.io/greensystems/`
- **Topics:** `design-system`, `svg`, `diagrams`, `icons`, `charts`, `org-chart`, `flowchart`, `architecture`, `technical-documentation`, `zero-dependencies`.

### Social preview

GitHub requires a raster image for the social preview. Convert `assets/brand/social-preview.svg` to a 1280 × 640 PNG and upload it under **Settings → General → Social preview**.

```bash
# example with ImageMagick
magick -background none assets/brand/social-preview.svg -resize 1280x640 assets/brand/social-preview.png
```

Do not commit the PNG if you prefer to keep the repository SVG-only, or commit it if the workflow needs it.

## GitHub Pages

The included workflow `.github/workflows/pages.yml` publishes the repository root on every push to `main`.

1. Open **Settings → Pages**.
2. Set **Source** to **GitHub Actions**.
3. Push to `main`.
4. Wait for the `Deploy gallery to Pages` workflow.
5. Open `https://matias14acevedo-svg.github.io/greensystems/gallery/`.

The site is static:

- `/gallery/` — overview.
- `/gallery/icons.html` — icon explorer.
- `/gallery/illustrations.html` — animated illustration explorer.
- `/editor/` — diagram editor.
- `/examples/*.svg` — showcases.
- `/assets/icons/` — icon files.
- `/assets/brand/` — brand assets.

`.nojekyll` is present at the repository root so files and directories beginning with an underscore are served correctly.

## CI

`.github/workflows/ci.yml` runs on push and pull request:

- Node 20, 22, and 24.
- `npm test`.
- `npm run validate`.
- deterministic icon and showcase checks.
- skill mirror check.

No `npm install` is required.

## Issue and PR templates

- `.github/ISSUE_TEMPLATE/bug_report.yml`
- `.github/ISSUE_TEMPLATE/feature_request.yml`
- `.github/ISSUE_TEMPLATE/config.yml`
- `.github/pull_request_template.md`

## Release checklist

- [ ] Bump `version` in `package.json`.
- [ ] Bump `version` in `assets/tokens/tokens.json`.
- [ ] Bump `VERSION` in `src/generator/render.js` and the manifest `version` in `tools/build-icons.js`.
- [ ] Update `CHANGELOG.md`.
- [ ] Update version references in `README.md`, the gallery, and `assets/brand/social-preview.svg` (rebuild with `npm run build:showcase`).
- [ ] Run `npm run check`.
- [ ] Commit generated assets.
- [ ] Tag: `git tag v2.0.0 && git push --tags`.
- [ ] Create a GitHub release using the changelog section.
- [ ] Attach the social preview PNG if desired.

## Custom domain

1. Add a `CNAME` file at the repository root with the domain.
2. Configure the DNS records for GitHub Pages.
3. Enable **Enforce HTTPS** in the Pages settings.

## Versioning

The project follows semantic versioning:

- **Major** — breaking component API or token changes.
- **Minor** — new components, icons, charts, or templates.
- **Patch** — fixes, copy changes, and generated asset refreshes.

## License notes

The code, the original icon geometry and the GreenSystems typeface are under the PolyForm Noncommercial 1.0.0 (noncommercial use; versions up to 2.0.0 were MIT), and the name and logo are covered by `TRADEMARKS.md`. Chakra Petch is distributed under the SIL Open Font License 1.1; keep `assets/fonts/chakra-petch/OFL.txt` with the font files. Lazenby Computer by Andrew Young is distributed under Creative Commons Attribution-ShareAlike 4.0; keep `assets/fonts/lazenby-computer/LICENSE.txt` with the font files and credit the author wherever the font is embedded. Terminator Real NFI, Tourner and Futuristic Armour are registered in the font catalogue as local-only and must not be committed. Neurona is a separate commercial typeface and is not distributed. Space Grotesk, Inter, and IBM Plex Mono are loaded from Google Fonts by the gallery; if you self-host them, include their respective license files.
