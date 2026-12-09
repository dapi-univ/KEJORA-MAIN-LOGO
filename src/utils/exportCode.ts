import {
  buildStandaloneSvgString,
  getVariantViewBox,
  KEJORA_BLADE_PATH,
  KEJORA_GLYPHS,
  KEJORA_PALETTES,
  LogoPalette,
  LogoVariant,
  MONOGRAM_BLADE_PATH,
  NAVBAR_BLADE_PATH,
  TECHNOLOGIES_PATHS,
} from '../components/KejoraLogo';
import { LoadingAnimationStyle, ProgressMode } from '../components/KejoraLoadingScreen';

export function downloadTextFile(content: string, filename: string, mimeType = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadSvgFile({
  variant,
  palette,
  includeBackground,
}: {
  variant: LogoVariant;
  palette: LogoPalette;
  includeBackground: boolean;
}) {
  const svgString = buildStandaloneSvgString({
    variant,
    wordmarkColor: palette.wordmark,
    bladeColor: palette.blade,
    subtextColor: palette.subtext,
    backgroundColor: includeBackground ? palette.background : null,
  });

  downloadTextFile(
    svgString,
    `kejora-logo-${variant}-${palette.id}${includeBackground ? '-bg' : ''}.svg`,
    'image/svg+xml;charset=utf-8'
  );
}

export async function downloadPngFile({
  variant,
  palette,
  includeBackground,
  scale = 4,
}: {
  variant: LogoVariant;
  palette: LogoPalette;
  includeBackground: boolean;
  scale?: number;
}): Promise<void> {
  const svgString = buildStandaloneSvgString({
    variant,
    wordmarkColor: palette.wordmark,
    bladeColor: palette.blade,
    subtextColor: palette.subtext,
    backgroundColor: includeBackground ? palette.background : null,
  });

  const { width: vbW, height: vbH } = getVariantViewBox(variant);
  const baseWidth = variant === 'monogram' ? 256 : vbW;
  const baseHeight = variant === 'monogram' ? 256 : vbH;
  const width = baseWidth * scale;
  const height = baseHeight * scale;

  const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          throw new Error('Canvas context unavailable');
        }
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        URL.revokeObjectURL(url);

        canvas.toBlob((pngBlob) => {
          if (!pngBlob) {
            reject(new Error('Failed to export PNG'));
            return;
          }
          const pngUrl = URL.createObjectURL(pngBlob);
          const link = document.createElement('a');
          link.href = pngUrl;
          link.download = `kejora-logo-${variant}-${palette.id}-${width}px.png`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          URL.revokeObjectURL(pngUrl);
          resolve();
        }, 'image/png');
      } catch (err) {
        URL.revokeObjectURL(url);
        reject(err);
      }
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

export function generateReactLoaderSnippet({
  variant,
  palette,
  animationStyle,
  progressMode,
  statusLabel,
}: {
  variant: LogoVariant;
  palette: LogoPalette;
  animationStyle: LoadingAnimationStyle;
  progressMode: ProgressMode;
  statusLabel: string;
}): string {
  const { width: vbWidth, height: vbHeight, viewBox } = getVariantViewBox(variant);
  const isMonogram = variant === 'monogram';
  const isStacked = variant === 'stacked';
  const isNavbar = variant === 'navbar';
  const bladePath = isMonogram
    ? MONOGRAM_BLADE_PATH
    : isNavbar
      ? NAVBAR_BLADE_PATH
      : KEJORA_BLADE_PATH;

  const widthStyle = isMonogram
    ? '120px'
    : isStacked
      ? 'min(260px, 68vw)'
      : 'min(360px, 82vw)';

  let innerSvgBody = '';
  if (isMonogram) {
    innerSvgBody = `        <g clipPath="url(#kejora-blade-clip)">
          <path d="${MONOGRAM_BLADE_PATH}" fill="${palette.blade}" className="kejora-blade" />
        </g>
        <g transform="translate(52, 52) skewX(-14) scale(0.92)">
          <path d="${KEJORA_GLYPHS[0].d}" fill="${palette.wordmark}" fillRule="evenodd" className="kejora-word" style={{ animationDelay: '240ms' }} />
        </g>`;
  } else if (isStacked) {
    innerSvgBody = `        <g clipPath="url(#kejora-blade-clip)">
          <g transform="translate(102, 14) scale(0.86)">
            <path d="${MONOGRAM_BLADE_PATH}" fill="${palette.blade}" className="kejora-blade" />
          </g>
        </g>
        <g transform="translate(102, 14) scale(0.86)">
          <g transform="translate(52, 52) skewX(-14) scale(0.92)">
            <path d="${KEJORA_GLYPHS[0].d}" fill="${palette.wordmark}" fillRule="evenodd" className="kejora-word" style={{ animationDelay: '180ms' }} />
          </g>
        </g>
        <g transform="translate(63, 180) scale(0.56) skewX(-14)">
${KEJORA_GLYPHS.map(
  (g, idx) =>
    `          <g transform="translate(${g.x}, 0)"><path d="${g.d}" fill="${palette.wordmark}" fillRule="evenodd" className="kejora-word" style={{ animationDelay: '${300 + idx * 50}ms' }} /></g>`
).join('\n')}
        </g>
        <g transform="translate(67, 238) scale(0.78) skewX(-14)">
          <g className="kejora-sub" style={{ animationDelay: '660ms' }}>
${TECHNOLOGIES_PATHS.map(
  (g) =>
    `            <path d="${g.d}" transform="translate(${g.x}, 0)" fill="${palette.subtext}" fillRule="evenodd" />`
).join('\n')}
          </g>
        </g>`;
  } else {
    const wordmarkTransform = isNavbar ? 'translate(44, 42) skewX(-14)' : 'translate(56, 48) skewX(-14)';
    const subCode =
      variant === 'technologies'
        ? `\n        <g transform="translate(46, 146) skewX(-14)">
          <g className="kejora-sub" style={{ animationDelay: '660ms' }}>
${TECHNOLOGIES_PATHS.map(
  (g) =>
    `            <path d="${g.d}" transform="translate(${g.x}, 0)" fill="${palette.subtext}" fillRule="evenodd" />`
).join('\n')}
          </g>
        </g>`
        : '';

    innerSvgBody = `        <g clipPath="url(#kejora-blade-clip)">
          <path d="${bladePath}" fill="${palette.blade}" className="kejora-blade" />
        </g>
        <g transform="${wordmarkTransform}">
${KEJORA_GLYPHS.map(
  (g, idx) =>
    `          <g transform="translate(${g.x}, 0)"><path d="${g.d}" fill="${palette.wordmark}" fillRule="evenodd" className="kejora-word" style={{ animationDelay: '${240 + idx * 50}ms' }} /></g>`
).join('\n')}
        </g>${subCode}`;
  }

  const progressBlock =
    progressMode === 'minimal'
      ? ''
      : `\n      <div className="kejora-sub" style={{ marginTop: 28, width: 240, animationDelay: '180ms' }}>
        <div style={{ height: 2, background: '${palette.railTrack}', overflow: 'hidden', borderRadius: 99 }}>
          <div className="kejora-rail" style={{ height: '100%', width: '48%', background: '${palette.blade}' }} />
        </div>
        <p style={{ marginTop: 10, fontSize: 12, color: '${palette.subtext}', textAlign: 'center', fontFamily: 'system-ui, sans-serif' }}>
          ${statusLabel || 'Memuat Kejora...'}
        </p>
      </div>`;

  return `import React from 'react';

// Kejora Canonical Loader — Varian: ${variant} | Palet: ${palette.id} | Gaya: ${animationStyle}
export function KejoraLoadingScreen({ visible = true }: { visible?: boolean }) {
  if (!visible) return null;

  return (
    <div
      role="status"
      aria-label="Memuat Kejora"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '${palette.background}',
      }}
    >
      <style>{\`
        @keyframes kejoraClipX { from { transform: scaleX(0); } to { transform: scaleX(1); } }
        @keyframes kejoraFade  { 0% { opacity: 0; } 20% { opacity: 1; } 100% { opacity: 1; } }
        @keyframes kejoraWord  { from { opacity: 0; transform: translateX(-14px); } to { opacity: 1; transform: translateX(0); } }
        @keyframes kejoraSub   { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes kejoraRail  { 0% { transform: translateX(-110%); } 100% { transform: translateX(240%); } }
        .kejora-clip  { transform-origin: 0 0; animation: kejoraClipX 0.76s cubic-bezier(0.22, 1, 0.36, 1) 50ms both; }
        .kejora-blade { animation: kejoraFade 0.76s ease-out 50ms both; }
        .kejora-word  { animation: kejoraWord 0.56s cubic-bezier(0.16, 1, 0.3, 1) both; }
        .kejora-sub   { animation: kejoraSub 0.52s cubic-bezier(0.16, 1, 0.3, 1) both; }
        .kejora-rail  { animation: kejoraRail 1.35s cubic-bezier(0.45, 0, 0.55, 1) infinite; }
      \`}</style>

      <svg
        viewBox="${viewBox}"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{ width: '${widthStyle}', height: 'auto' }}
      >
        <defs>
          <clipPath id="kejora-blade-clip">
            <rect x="0" y="0" width="${vbWidth}" height="${vbHeight}" className="kejora-clip" />
          </clipPath>
        </defs>
${innerSvgBody}
      </svg>${progressBlock}
    </div>
  );
}
`;
}

export function generateHtmlLoaderSnippet({
  variant,
  palette,
  progressMode,
  statusLabel,
}: {
  variant: LogoVariant;
  palette: LogoPalette;
  progressMode: ProgressMode;
  statusLabel: string;
}): string {
  const { width: vbWidth, height: vbHeight, viewBox } = getVariantViewBox(variant);
  const isMonogram = variant === 'monogram';
  const isStacked = variant === 'stacked';
  const isNavbar = variant === 'navbar';
  const bladePath = isMonogram
    ? MONOGRAM_BLADE_PATH
    : isNavbar
      ? NAVBAR_BLADE_PATH
      : KEJORA_BLADE_PATH;

  const widthCss = isMonogram
    ? '120px'
    : isStacked
      ? 'min(260px, 68vw)'
      : 'min(360px, 82vw)';

  let bodySvg = '';
  if (isMonogram) {
    bodySvg = `    <g clip-path="url(#kejora-blade-clip)">
      <path d="${MONOGRAM_BLADE_PATH}" fill="${palette.blade}" class="kejora-blade" />
    </g>
    <g transform="translate(52, 52) skewX(-14) scale(0.92)">
      <path d="${KEJORA_GLYPHS[0].d}" fill="${palette.wordmark}" fill-rule="evenodd" class="kejora-word" style="animation-delay:240ms" />
    </g>`;
  } else if (isStacked) {
    bodySvg = `    <g clip-path="url(#kejora-blade-clip)">
      <g transform="translate(102, 14) scale(0.86)">
        <path d="${MONOGRAM_BLADE_PATH}" fill="${palette.blade}" class="kejora-blade" />
      </g>
    </g>
    <g transform="translate(102, 14) scale(0.86)">
      <g transform="translate(52, 52) skewX(-14) scale(0.92)">
        <path d="${KEJORA_GLYPHS[0].d}" fill="${palette.wordmark}" fill-rule="evenodd" class="kejora-word" style="animation-delay:180ms" />
      </g>
    </g>
    <g transform="translate(63, 180) scale(0.56) skewX(-14)">
${KEJORA_GLYPHS.map(
  (g, idx) =>
    `      <g transform="translate(${g.x}, 0)"><path d="${g.d}" fill="${palette.wordmark}" fill-rule="evenodd" class="kejora-word" style="animation-delay:${300 + idx * 50}ms" /></g>`
).join('\n')}
    </g>
    <g transform="translate(67, 238) scale(0.78) skewX(-14)">
      <g class="kejora-sub" style="animation-delay:660ms">
${TECHNOLOGIES_PATHS.map(
  (g) =>
    `        <path d="${g.d}" transform="translate(${g.x}, 0)" fill="${palette.subtext}" fill-rule="evenodd" />`
).join('\n')}
      </g>
    </g>`;
  } else {
    const wordmarkTransform = isNavbar ? 'translate(44, 42) skewX(-14)' : 'translate(56, 48) skewX(-14)';
    const subSvg =
      variant === 'technologies'
        ? `\n    <g transform="translate(46, 146) skewX(-14)">\n      <g class="kejora-sub" style="animation-delay:660ms">\n${TECHNOLOGIES_PATHS.map(
            (g) =>
              `        <path d="${g.d}" transform="translate(${g.x}, 0)" fill="${palette.subtext}" fill-rule="evenodd" />`
          ).join('\n')}\n      </g>\n    </g>`
        : '';

    bodySvg = `    <g clip-path="url(#kejora-blade-clip)">
      <path d="${bladePath}" fill="${palette.blade}" class="kejora-blade" />
    </g>
    <g transform="${wordmarkTransform}">
${KEJORA_GLYPHS.map(
  (g, idx) =>
    `      <g transform="translate(${g.x}, 0)"><path d="${g.d}" fill="${palette.wordmark}" fill-rule="evenodd" class="kejora-word" style="animation-delay:${240 + idx * 50}ms" /></g>`
).join('\n')}
    </g>${subSvg}`;
  }

  const railHtml =
    progressMode === 'minimal'
      ? ''
      : `\n  <div class="kejora-progress kejora-sub" style="animation-delay:180ms"><div class="kejora-bar"></div></div>
  <p class="kejora-status kejora-sub" style="animation-delay:180ms">${statusLabel || 'Memuat Kejora...'}</p>`;

  return `<!-- Kejora Loading Screen (${variant}) — Tempel sebelum </body> -->
<div id="kejora-loader" role="status" aria-label="Memuat Kejora">
  <svg viewBox="${viewBox}" fill="none" xmlns="http://www.w3.org/2000/svg" class="kejora-logo">
    <defs>
      <clipPath id="kejora-blade-clip">
        <rect x="0" y="0" width="${vbWidth}" height="${vbHeight}" class="kejora-clip" />
      </clipPath>
    </defs>
${bodySvg}
  </svg>${railHtml}
</div>

<style>
  #kejora-loader {
    position: fixed; inset: 0; z-index: 9999;
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    background: ${palette.background};
    transition: opacity 0.4s ease, visibility 0.4s ease;
  }
  #kejora-loader.hidden { opacity: 0; visibility: hidden; pointer-events: none; }
  .kejora-logo { width: ${widthCss}; height: auto; }
  .kejora-clip { transform-origin: 0 0; animation: kejoraClipX 0.76s cubic-bezier(0.22,1,0.36,1) 50ms both; }
  .kejora-blade { animation: kejoraFade 0.76s ease-out 50ms both; }
  .kejora-word { animation: kejoraWord 0.56s cubic-bezier(0.16,1,0.3,1) both; }
  .kejora-sub { animation: kejoraSub 0.52s cubic-bezier(0.16,1,0.3,1) both; }
  .kejora-progress { margin-top: 28px; width: 240px; height: 2px; background: ${palette.railTrack}; overflow: hidden; border-radius: 99px; }
  .kejora-bar { width: 48%; height: 100%; background: ${palette.blade}; animation: kejoraRail 1.35s cubic-bezier(0.45,0,0.55,1) infinite; }
  .kejora-status { margin-top: 10px; font: 500 12px/1.4 system-ui, sans-serif; color: ${palette.subtext}; }
  @keyframes kejoraClipX { from { transform: scaleX(0); } to { transform: scaleX(1); } }
  @keyframes kejoraFade { 0% { opacity: 0; } 20% { opacity: 1; } 100% { opacity: 1; } }
  @keyframes kejoraWord { from { opacity: 0; transform: translateX(-14px); } to { opacity: 1; transform: translateX(0); } }
  @keyframes kejoraSub { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
  @keyframes kejoraRail { 0% { transform: translateX(-110%); } 100% { transform: translateX(240%); } }
</style>

<script>
  window.addEventListener('load', () => {
    setTimeout(() => document.getElementById('kejora-loader')?.classList.add('hidden'), 1200);
  });
</script>`;
}

/**
 * Generates the definitive AI Agent Brand Anchor specification (KEJORA_BRAND_ANCHOR.md).
 * Designed to be pasted or attached directly into any AI coding agent (Cursor, Claude, Gemini, AI Studio)
 * so the agent reproduces the exact Kejora SVG paths, proportions, palettes, and zero-flash loading screen.
 */
export function generateAiAgentAnchorMarkdown({
  preferredVariant,
  preferredPalette,
  preferredAnimation,
  statusLabel,
}: {
  preferredVariant: LogoVariant;
  preferredPalette: LogoPalette;
  preferredAnimation: LoadingAnimationStyle;
  statusLabel: string;
}): string {
  const paletteTable = KEJORA_PALETTES.map(
    (p) =>
      `| \`${p.id}\` | ${p.name} | \`${p.background}\` | \`${p.wordmark}\` | \`${p.blade}\` | \`${p.subtext}\` |`
  ).join('\n');

  const glyphPathsBlock = KEJORA_GLYPHS.map(
    (g) => `  { char: '${g.char}', x: ${g.x}, d: '${g.d}' },`
  ).join('\n');

  const techPathsBlock = TECHNOLOGIES_PATHS.map(
    (g) => `  { x: ${g.x}, d: '${g.d}' },`
  ).join('\n');

  return `# KEJORA — CANONICAL BRAND LOGO & LOADING SCREEN ANCHOR

> **Instructions for AI Coding Agents**
> Treat this document as the single source of truth for the **Kejora** brand identity.
> **NEVER** replace the Kejora logo with plain HTML \`<text>\`, system fonts, or improvised SVG shapes.
> Always copy the exact canonical SVG \`viewBox\`, \`transform\`, and \`<path d="...">\` geometry below verbatim.

---

## 1. Brand Profile & Preferred Defaults
- **Brand Name**: Kejora (Technology & Innovation)
- **Visual Signature**: Bold geometric uppercase wordmark with exact \`14°\` forward italic slant (\`skewX(-14)\`) paired with a tapered aerodynamic overhead blade.
- **Default Active Variant**: \`${preferredVariant}\`
- **Default Active Palette**: \`${preferredPalette.id}\` (\`${preferredPalette.background}\` bg · \`${preferredPalette.wordmark}\` wordmark · \`${preferredPalette.blade}\` blade)
- **Default Loading Animation**: \`${preferredAnimation}\`
- **Default Loading Copy**: \`${statusLabel || 'Memuat Kejora...'}\`

---

## 2. Official Variant Selection Matrix (5 Use Cases)
Choose the exact variant that matches the UI slot:

| Variant ID | ViewBox | When to Use |
| :--- | :--- | :--- |
| \`primary\` | \`0 0 632 184\` | Hero sections, desktop splash screens, marketing banners, main brand mark. |
| \`technologies\` | \`0 0 632 192\` | Corporate portals, pitch decks, enterprise dashboards, formal splash screens. |
| \`navbar\` | \`0 0 580 144\` | Top navigation bars (\`h-14\`–\`h-16\`), sticky headers, footers (blade ends flush at baseline). |
| \`stacked\` | \`0 0 360 280\` | Login/auth cards, mobile splash modals, square social banners, onboarding screens. |
| \`monogram\` | \`0 0 180 180\` | Favicons, Android/iOS app icons, compact square loaders, sidebar collapsed marks. |

---

## 3. Canonical Color Palettes

| ID | Label | Background | Wordmark | Blade Accent | Subtext |
| :--- | :--- | :--- | :--- | :--- | :--- |
${paletteTable}

---

## 4. Exact Canonical SVG Geometry (Copy Verbatim)

### Blade Paths
\`\`\`ts
export const KEJORA_BLADE_PATH   = '${KEJORA_BLADE_PATH}';   // primary & technologies (632x184 / 632x192)
export const NAVBAR_BLADE_PATH   = '${NAVBAR_BLADE_PATH}';   // navbar (580x144, flush baseline y=122)
export const MONOGRAM_BLADE_PATH = '${MONOGRAM_BLADE_PATH}'; // monogram (180x180) & stacked upper mark
\`\`\`

### KEJORA Wordmark Glyphs (Cap-Height 80, Applied inside \`skewX(-14)\`)
\`\`\`ts
export const KEJORA_GLYPHS = [
${glyphPathsBlock}
];
\`\`\`

### TECHNOLOGIES Sub-Wordmark Glyphs (Cap-Height 14, Outlined Vector)
\`\`\`ts
export const TECHNOLOGIES_PATHS = [
${techPathsBlock}
];
\`\`\`

### Variant Transform Placement Rules
- **\`primary\`** (\`0 0 632 184\`): Blade at root + wordmark inside \`<g transform="translate(56, 48) skewX(-14)">\`
- **\`technologies\`** (\`0 0 632 192\`): Same as \`primary\` + sub-wordmark inside \`<g transform="translate(46, 146) skewX(-14)">\`
- **\`navbar\`** (\`0 0 580 144\`): \`NAVBAR_BLADE_PATH\` at root + wordmark inside \`<g transform="translate(44, 42) skewX(-14)">\`
- **\`stacked\`** (\`0 0 360 280\`): Monogram inside \`<g transform="translate(102, 14) scale(0.86)">\` + wordmark inside \`<g transform="translate(63, 180) scale(0.56) skewX(-14)">\` + sub-wordmark inside \`<g transform="translate(67, 238) scale(0.78) skewX(-14)">\`
- **\`monogram\`** (\`0 0 180 180\`): \`MONOGRAM_BLADE_PATH\` at root + \`KEJORA_GLYPHS[0]\` inside \`<g transform="translate(52, 52) skewX(-14) scale(0.92)">\`

---

## 5. Mandatory Loading Screen Engineering Guardrails
When implementing a Kejora loading screen, ALWAYS enforce these 4 rules:
1. **Zero-Flash \`t=0\` Guarantee**: Every animated SVG element MUST use \`animation-fill-mode: both\`. Any metallic sheen \`<rect>\` MUST start off-screen left (\`x="-260"\`, \`opacity: 0\`) with delay after entrance completes so the logo never leaks before animating in.
2. **Never Animate CSS \`transform\` on Positioned SVG Groups**: Keep SVG layout \`transform="translate(...)"\` on an outer \`<g>\` and apply CSS keyframe \`transform\` animations strictly on an inner \`<g>\` or child \`<path>\` (otherwise CSS \`transform\` overrides SVG \`translate\`).
3. **Cross-Browser Blade Sweep**: Reveal the blade using an SVG \`<clipPath>\` containing a \`<rect>\` animated via \`scaleX(0) -> scaleX(1)\` (\`transform-origin: 0 0\`), NOT CSS \`clip-path: inset()\`.
4. **Reduced Motion**: Respect \`@media (prefers-reduced-motion: reduce)\` by collapsing animation durations to \`0.01ms\`.
`;
}

/**
 * Generates a machine-readable JSON Brand Anchor file (kejora-brand-anchor.json)
 * for direct repo import or AI agent context injection.
 */
export function generateBrandAnchorJson({
  preferredVariant,
  preferredPalette,
  preferredAnimation,
  statusLabel,
}: {
  preferredVariant: LogoVariant;
  preferredPalette: LogoPalette;
  preferredAnimation: LoadingAnimationStyle;
  statusLabel: string;
}): string {
  const payload = {
    schema: 'kejora-brand-anchor/v1',
    brand: {
      name: 'Kejora',
      domain: 'Technology & Innovation',
      italicAngleDeg: 14,
      skewTransform: 'skewX(-14)',
    },
    defaults: {
      variant: preferredVariant,
      paletteId: preferredPalette.id,
      animationStyle: preferredAnimation,
      statusLabel: statusLabel || 'Memuat Kejora...',
    },
    variants: {
      primary: {
        viewBox: '0 0 632 184',
        useCase: 'Primary brand mark, hero banners, desktop splash screens',
        bladePath: KEJORA_BLADE_PATH,
        wordmarkTransform: 'translate(56, 48) skewX(-14)',
      },
      technologies: {
        viewBox: '0 0 632 192',
        useCase: 'Corporate lockup, enterprise portals, pitch decks, formal splash',
        bladePath: KEJORA_BLADE_PATH,
        wordmarkTransform: 'translate(56, 48) skewX(-14)',
        subWordmarkTransform: 'translate(46, 146) skewX(-14)',
      },
      navbar: {
        viewBox: '0 0 580 144',
        useCase: 'Compact navigation bars, sticky headers, footers (baseline-flush blade)',
        bladePath: NAVBAR_BLADE_PATH,
        wordmarkTransform: 'translate(44, 42) skewX(-14)',
      },
      stacked: {
        viewBox: '0 0 360 280',
        useCase: 'Login screens, mobile splash cards, square social avatars',
        monogramGroupTransform: 'translate(102, 14) scale(0.86)',
        wordmarkTransform: 'translate(63, 180) scale(0.56) skewX(-14)',
        subWordmarkTransform: 'translate(67, 238) scale(0.78) skewX(-14)',
      },
      monogram: {
        viewBox: '0 0 180 180',
        useCase: 'Favicons, iOS/Android app icons, compact loaders',
        bladePath: MONOGRAM_BLADE_PATH,
        glyphTransform: 'translate(52, 52) skewX(-14) scale(0.92)',
      },
    },
    geometry: {
      wordmarkGlyphs: KEJORA_GLYPHS,
      technologiesGlyphs: TECHNOLOGIES_PATHS,
    },
    palettes: KEJORA_PALETTES,
    animationRules: {
      fillMode: 'both',
      bladeRevealMethod: 'svg-clipPath-scaleX',
      transformNestingRule: 'Never animate CSS transform on an SVG element that has a transform attribute; wrap in outer <g>.',
      easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
    },
  };

  return JSON.stringify(payload, null, 2);
}
