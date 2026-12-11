import React, { useId } from 'react';

export type LogoVariant = 'primary' | 'technologies' | 'navbar' | 'stacked' | 'monogram';
export type LogoTextureId = 'none' | 'strata-fajar' | 'impasto-bara' | 'awan-kejora' | 'nebula-emas';
export type BladeTextureMode = 'curated' | 'texture';

export interface TextureAdjust {
  offsetX: number;
  offsetY: number;
  zoomScale: number;
}

export const DEFAULT_TEXTURE_ADJUST: TextureAdjust = {
  offsetX: 0,
  offsetY: 0,
  zoomScale: 1,
};

export interface LogoTexturePreset {
  id: Exclude<LogoTextureId, 'none'>;
  name: string;
  shortName: string;
  tag: string;
  src: string;
  rotation: number;
  naturalWidth: number;
  naturalHeight: number;
  /** Horizontal focal center along rotated landscape image (0 = left, 1 = right) */
  focusU: number;
  /** Vertical focal center along rotated landscape image (0 = top, 1 = bottom) */
  focusV: number;
  /** Default zoom over cover-fit to lock onto the brightest, most legible band */
  defaultZoom: number;
  bladeDark: string;
  bladeLight: string;
  bladeColorName: string;
  bladeRationale: string;
  recommendedPaletteId: string;
}

export const KEJORA_TEXTURES: LogoTexturePreset[] = [
  {
    id: 'strata-fajar',
    name: 'Strata Fajar',
    shortName: 'Strata',
    tag: 'Kontur Topografi · Horizontal',
    src: '/assets/aistudio/download__1__ec19d285.jpeg',
    rotation: -90,
    naturalWidth: 736,
    naturalHeight: 1308,
    focusU: 0.44,
    focusV: 0.66,
    defaultZoom: 1.65,
    bladeDark: '#F59E0B',
    bladeLight: '#B45309',
    bladeColorName: 'Emas Amber',
    bladeRationale:
      'Bilah emas amber menyambung garis punggung hangat di antara lapisan terakota dan biru samudra.',
    recommendedPaletteId: 'obsidian',
  },
  {
    id: 'impasto-bara',
    name: 'Impasto Bara',
    shortName: 'Impasto',
    tag: 'Lukisan Impasto · Horizontal',
    src: '/assets/aistudio/download__2__1733b7c9.jpeg',
    rotation: -90,
    naturalWidth: 512,
    naturalHeight: 768,
    focusU: 0.52,
    focusV: 0.6,
    defaultZoom: 1.55,
    bladeDark: '#F43F5E',
    bladeLight: '#BE123C',
    bladeColorName: 'Krimson Bara',
    bladeRationale:
      'Bilah krimson menangkap aksen merah tajam yang membelah sapuan emas dan baja arang.',
    recommendedPaletteId: 'crimson-carbon',
  },
  {
    id: 'awan-kejora',
    name: 'Awan Kejora',
    shortName: 'Awan',
    tag: 'Awan Atmosfer · Horizontal',
    src: '/assets/aistudio/download__3__ccb446b6.jpeg',
    rotation: -90,
    naturalWidth: 736,
    naturalHeight: 1472,
    focusU: 0.74,
    focusV: 0.44,
    defaultZoom: 1.85,
    bladeDark: '#38BDF8',
    bladeLight: '#0369A1',
    bladeColorName: 'Biru Cerulean',
    bladeRationale:
      'Bilah biru cerulean menyelaraskan pusaran awan fajar dan menajamkan siluet atas huruf.',
    recommendedPaletteId: 'kejora-navy',
  },
  {
    id: 'nebula-emas',
    name: 'Nebula Emas',
    shortName: 'Nebula',
    tag: 'Nebula Kosmik · Horizontal',
    src: '/assets/aistudio/download__4__2c3fac5d.jpeg',
    rotation: -90,
    naturalWidth: 487,
    naturalHeight: 867,
    focusU: 0.36,
    focusV: 0.4,
    defaultZoom: 1.55,
    bladeDark: '#FBBF24',
    bladeLight: '#1D4ED8',
    bladeColorName: 'Emas Surya',
    bladeRationale:
      'Bilah emas surya menyeimbangkan kabut safir kosmik dengan sorot bintang pagi khas Kejora.',
    recommendedPaletteId: 'indigo-nebula',
  },
];

export interface ComputedTextureFrame {
  drawW: number;
  drawH: number;
  originX: number;
  originY: number;
}

/**
 * Computes exact pre-rotation image dimensions and clamped origin point so that
 * `<g transform="translate(vbW/2, vbH/2) rotate(-90) translate(-originX, -originY)">`
 * centers the curated bright artwork band cleanly on the logo with zero blank corners.
 */
export function computeHorizontalTextureFrame(
  texture: LogoTexturePreset,
  vbW: number,
  vbH: number,
  adjust?: TextureAdjust
): ComputedTextureFrame {
  const natW = texture.naturalWidth;
  const natH = texture.naturalHeight;
  const baseCoverScale = Math.max(vbW / natH, vbH / natW);
  const effectiveZoom = Math.max(1, texture.defaultZoom * (adjust?.zoomScale ?? 1));
  const scale = baseCoverScale * effectiveZoom;

  const drawW = natW * scale;
  const drawH = natH * scale;

  const targetU = Math.min(0.95, Math.max(0.05, texture.focusU + (adjust?.offsetX ?? 0)));
  const targetV = Math.min(0.95, Math.max(0.05, texture.focusV + (adjust?.offsetY ?? 0)));

  const rawOriginX = (1 - targetV) * drawW;
  const rawOriginY = targetU * drawH;

  const minOriginX = vbH / 2;
  const maxOriginX = Math.max(minOriginX, drawW - vbH / 2);
  const minOriginY = vbW / 2;
  const maxOriginY = Math.max(minOriginY, drawH - vbW / 2);

  return {
    drawW,
    drawH,
    originX: Math.min(maxOriginX, Math.max(minOriginX, rawOriginX)),
    originY: Math.min(maxOriginY, Math.max(minOriginY, rawOriginY)),
  };
}

export function getTexturePreset(id: LogoTextureId): LogoTexturePreset | null {
  if (id === 'none') return null;
  return KEJORA_TEXTURES.find((t) => t.id === id) ?? null;
}

export interface LogoPalette {
  id: string;
  name: string;
  description: string;
  background: string;
  wordmark: string;
  blade: string;
  subtext: string;
  sheen: string;
  railTrack: string;
  isDark: boolean;
}

export const KEJORA_PALETTES: LogoPalette[] = [
  {
    id: 'obsidian',
    name: 'Obsidian Gelap',
    description: 'Layar splash gelap berpresisi dengan aksen biru elektrik',
    background: '#05070B',
    wordmark: '#F8FAFC',
    blade: '#3B82F6',
    subtext: '#94A3B8',
    sheen: 'rgba(255,255,255,0.45)',
    railTrack: 'rgba(255,255,255,0.12)',
    isDark: true,
  },
  {
    id: 'mono-light',
    name: 'Putih Bersih',
    description: 'Kontras monokrom hitam-putih seperti referensi utama',
    background: '#FFFFFF',
    wordmark: '#09090B',
    blade: '#09090B',
    subtext: '#52525B',
    sheen: 'rgba(255,255,255,0.75)',
    railTrack: 'rgba(9,9,11,0.12)',
    isDark: false,
  },
  {
    id: 'kejora-navy',
    name: 'Biru Kejora',
    description: 'Identitas biru antariksa dengan bilah biru langit',
    background: '#07142B',
    wordmark: '#FFFFFF',
    blade: '#38BDF8',
    subtext: '#93C5FD',
    sheen: 'rgba(56,189,248,0.55)',
    railTrack: 'rgba(147,197,253,0.16)',
    isDark: true,
  },
  {
    id: 'mono-dark',
    name: 'Monokrom Gelap',
    description: 'Minimalis putih murni di atas hitam pekat',
    background: '#09090B',
    wordmark: '#FFFFFF',
    blade: '#FFFFFF',
    subtext: '#A1A1AA',
    sheen: 'rgba(255,255,255,0.45)',
    railTrack: 'rgba(255,255,255,0.14)',
    isDark: true,
  },
  {
    id: 'titanium-gold',
    name: 'Titanium Fajar',
    description: 'Aksen emas bintang kejora di permukaan gelap',
    background: '#111317',
    wordmark: '#F4F4F5',
    blade: '#F59E0B',
    subtext: '#A1A1AA',
    sheen: 'rgba(251,191,36,0.45)',
    railTrack: 'rgba(255,255,255,0.12)',
    isDark: true,
  },
  {
    id: 'crimson-carbon',
    name: 'Karbon Merah',
    description: 'Gaya rekayasa dirgantara dengan bilah merah tajam',
    background: '#0A0A0C',
    wordmark: '#FAFAFA',
    blade: '#EF4444',
    subtext: '#A1A1AA',
    sheen: 'rgba(248,113,113,0.45)',
    railTrack: 'rgba(255,255,255,0.12)',
    isDark: true,
  },
  {
    id: 'emerald-matrix',
    name: 'Zamrud Sistem',
    description: 'Nuansa gelap zamrud untuk aplikasi analitik & finansial',
    background: '#04120E',
    wordmark: '#F0FDF4',
    blade: '#10B981',
    subtext: '#86EFAC',
    sheen: 'rgba(52,211,153,0.45)',
    railTrack: 'rgba(16,185,129,0.18)',
    isDark: true,
  },
  {
    id: 'slate-editorial',
    name: 'Perak Studio',
    description: 'Mode terang abu-perak modern dengan bilah biru kobalt',
    background: '#F4F4F5',
    wordmark: '#09090B',
    blade: '#2563EB',
    subtext: '#52525B',
    sheen: 'rgba(255,255,255,0.8)',
    railTrack: 'rgba(9,9,11,0.1)',
    isDark: false,
  },
  {
    id: 'indigo-nebula',
    name: 'Indigo Nebula',
    description: 'Ruang gelap indigo lembut untuk produk AI dan cloud',
    background: '#090714',
    wordmark: '#F8FAFC',
    blade: '#818CF8',
    subtext: '#A5B4FC',
    sheen: 'rgba(165,180,252,0.5)',
    railTrack: 'rgba(129,140,248,0.18)',
    isDark: true,
  },
];

// Precision-engineered geometric sans-serif letter paths (cap-height 80, stem 20, italic skewX(-14))
export interface GlyphSpec {
  char: string;
  x: number;
  d: string;
}

export const KEJORA_GLYPHS: GlyphSpec[] = [
  {
    char: 'K',
    x: 0,
    d: 'M 0 0 H 20 V 31 L 47 0 H 73 L 41 35 L 74 80 H 49 L 25.5 47.5 L 20 53.5 V 80 H 0 Z',
  },
  {
    char: 'E',
    x: 82,
    d: 'M 0 0 H 62 V 16 H 20 V 32 H 54 V 48 H 20 V 64 H 62 V 80 H 0 Z',
  },
  {
    char: 'J',
    x: 146,
    d: 'M 38 0 H 58 V 50 C 58 70.5 46.5 81 26.5 81 C 11 81 1.5 73 0 58.5 L 18.5 55 C 19.5 61.5 23 64.5 28.5 64.5 C 35 64.5 38 60.5 38 50 V 0 Z',
  },
  {
    char: 'O',
    x: 214,
    d: 'M 39 -1 C 64.5 -1 78 13 78 40 C 78 67 64.5 81 39 81 C 13.5 81 0 67 0 40 C 0 13 13.5 -1 39 -1 Z M 39 15.5 C 25.5 15.5 20 23 20 40 C 20 57 25.5 64.5 39 64.5 C 52.5 64.5 58 57 58 40 C 58 23 52.5 15.5 39 15.5 Z',
  },
  {
    char: 'R',
    x: 304,
    d: 'M 0 0 H 43.5 C 60.5 0 69.5 9 69.5 24 C 69.5 36 62.5 44.5 50.5 47.5 L 71.5 80 H 48.5 L 30 49 H 20 V 80 H 0 Z M 20 15.5 V 34 H 41.5 C 47.5 34 50.5 30.5 50.5 24.75 C 50.5 19 47.5 15.5 41.5 15.5 H 20 Z',
  },
  {
    char: 'A',
    x: 381,
    d: 'M 26 0 H 52 L 78 80 H 57.5 L 52.6 65 H 25.4 L 20.5 80 H 0 Z M 39 23 L 30.25 50 H 47.75 Z',
  },
];

// Outlined geometric micro-glyphs for "TECHNOLOGIES" (cap height 14) so exported SVGs never depend on system fonts
const SUB_GLYPHS: Record<string, { w: number; d: string }> = {
  T: { w: 12, d: 'M 0 0 H 12 V 2.8 H 7.4 V 14 H 4.6 V 2.8 H 0 Z' },
  E: { w: 10.5, d: 'M 0 0 H 10.5 V 2.6 H 2.8 V 5.7 H 9.2 V 8.3 H 2.8 V 11.4 H 10.5 V 14 H 0 Z' },
  C: {
    w: 11.5,
    d: 'M 6.5 0 C 9.2 0 11 1.2 11.5 3.3 L 8.9 4.1 C 8.5 3 7.7 2.5 6.4 2.5 C 4.2 2.5 2.9 4.1 2.9 7 C 2.9 9.9 4.2 11.5 6.4 11.5 C 7.7 11.5 8.6 10.9 9 9.8 L 11.5 10.6 C 10.9 12.8 9.1 14 6.4 14 C 2.4 14 0 11.4 0 7 C 0 2.6 2.4 0 6.5 0 Z',
  },
  H: { w: 11.5, d: 'M 0 0 H 2.8 V 5.6 H 8.7 V 0 H 11.5 V 14 H 8.7 V 8.2 H 2.8 V 14 H 0 Z' },
  N: { w: 12, d: 'M 0 0 H 2.8 L 9.2 9.4 V 0 H 12 V 14 H 9.2 L 2.8 4.6 V 14 H 0 Z' },
  O: {
    w: 13,
    d: 'M 6.5 0 C 10.5 0 13 2.6 13 7 C 13 11.4 10.5 14 6.5 14 C 2.5 14 0 11.4 0 7 C 0 2.6 2.5 0 6.5 0 Z M 6.5 2.5 C 4.2 2.5 2.9 4.1 2.9 7 C 2.9 9.9 4.2 11.5 6.5 11.5 C 8.8 11.5 10.1 9.9 10.1 7 C 10.1 4.1 8.8 2.5 6.5 2.5 Z',
  },
  L: { w: 10, d: 'M 0 0 H 2.8 V 11.4 H 10 V 14 H 0 Z' },
  G: {
    w: 12.5,
    d: 'M 6.6 0 C 9.4 0 11.3 1.2 12 3.3 L 9.4 4.1 C 8.9 3 7.9 2.5 6.6 2.5 C 4.2 2.5 2.9 4.1 2.9 7 C 2.9 9.9 4.2 11.5 6.6 11.5 C 8.5 11.5 9.6 10.5 9.8 8.8 H 6.6 V 6.4 H 12.5 V 14 H 10.2 L 9.9 12.2 C 9.1 13.4 7.8 14 6.2 14 C 2.3 14 0 11.4 0 7 C 0 2.6 2.4 0 6.6 0 Z',
  },
  I: { w: 3.2, d: 'M 0 0 H 3.2 V 14 H 0 Z' },
  S: {
    w: 11,
    d: 'M 5.6 0 C 8.5 0 10.3 1.2 10.7 3.4 L 8.1 3.9 C 7.8 2.8 7 2.3 5.5 2.3 C 4 2.3 3.2 2.8 3.2 3.7 C 3.2 4.5 3.9 4.9 6.2 5.4 C 9.4 6.1 11 7.2 11 9.8 C 11 12.5 8.8 14 5.6 14 C 2.4 14 0.4 12.6 0 10.2 L 2.7 9.7 C 3 11 4 11.7 5.7 11.7 C 7.3 11.7 8.2 11.1 8.2 10.1 C 8.2 9.1 7.4 8.6 5 8.1 C 1.9 7.4 0.4 6.3 0.4 3.9 C 0.4 1.5 2.5 0 5.6 0 Z',
  },
};

export function buildSubWordmarkPaths(text = 'TECHNOLOGIES', tracking = 13): Array<{ x: number; d: string }> {
  const result: Array<{ x: number; d: string }> = [];
  let cursor = 0;
  for (const ch of text) {
    const spec = SUB_GLYPHS[ch];
    if (spec) {
      result.push({ x: cursor, d: spec.d });
      cursor += spec.w + tracking;
    } else {
      cursor += 10;
    }
  }
  return result;
}

export const TECHNOLOGIES_PATHS = buildSubWordmarkPaths('TECHNOLOGIES', 14.5);

// Signature Stark-inspired overhead tapered blade path (viewBox 0 0 632 184)
export const KEJORA_BLADE_PATH =
  'M 52 33.8 L 608 20 L 494 162 L 568 35.5 L 52 36.2 Z';

// Baseline-aligned compact navbar blade path (viewBox 0 0 580 144)
export const NAVBAR_BLADE_PATH =
  'M 40 28 L 558 16 L 496 122 L 524 30 L 40 30.2 Z';

// Monogram K overhead tapered blade path (viewBox 0 0 180 180)
export const MONOGRAM_BLADE_PATH =
  'M 19 39.2 L 165 28.5 L 95 160 L 138 38.6 L 19 39.9 Z';

export function getVariantViewBox(variant: LogoVariant): { width: number; height: number; viewBox: string } {
  switch (variant) {
    case 'monogram':
      return { width: 180, height: 180, viewBox: '0 0 180 180' };
    case 'navbar':
      return { width: 580, height: 144, viewBox: '0 0 580 144' };
    case 'stacked':
      return { width: 360, height: 280, viewBox: '0 0 360 280' };
    case 'technologies':
      return { width: 632, height: 192, viewBox: '0 0 632 192' };
    case 'primary':
    default:
      return { width: 632, height: 184, viewBox: '0 0 632 184' };
  }
}

export function resolveTextureBladeColor(
  texture: LogoTexturePreset | null,
  bladeTextureMode: BladeTextureMode,
  fallbackBladeColor: string,
  isLightSurface: boolean
): string {
  if (!texture || bladeTextureMode === 'texture') return fallbackBladeColor;
  return isLightSurface ? texture.bladeLight : texture.bladeDark;
}

interface KejoraLogoProps {
  variant?: LogoVariant;
  wordmarkColor?: string;
  bladeColor?: string;
  subtextColor?: string;
  textureId?: LogoTextureId;
  bladeTextureMode?: BladeTextureMode;
  textureAdjust?: TextureAdjust;
  isLightSurface?: boolean;
  className?: string;
  showGrid?: boolean;
  ariaLabel?: string;
}

export const KejoraLogo: React.FC<KejoraLogoProps> = ({
  variant = 'primary',
  wordmarkColor = '#09090B',
  bladeColor = '#09090B',
  subtextColor = '#52525B',
  textureId = 'none',
  bladeTextureMode = 'curated',
  textureAdjust,
  isLightSurface,
  className = 'w-full h-auto',
  showGrid = false,
  ariaLabel = 'Logo Kejora',
}) => {
  const uid = useId().replace(/:/g, '');
  const { width: vbW, height: vbH, viewBox } = getVariantViewBox(variant);
  const texture = getTexturePreset(textureId);
  const inferredLight =
    isLightSurface ??
    (wordmarkColor.toLowerCase() === '#09090b' || wordmarkColor.toLowerCase() === '#000000');

  const resolvedBladeSolid = resolveTextureBladeColor(
    texture,
    bladeTextureMode,
    bladeColor,
    inferredLight
  );

  const maskId = `kejora-tex-mask-${uid}`;
  const liftFilterId = `kejora-tex-lift-${uid}`;
  const bladeUsesTexture = Boolean(texture && bladeTextureMode === 'texture');
  const rimStroke = inferredLight ? 'rgba(9,9,11,0.16)' : 'rgba(255,255,255,0.22)';

  const renderLiftFilterDef = () =>
    texture && !inferredLight ? (
      <filter id={liftFilterId} colorInterpolationFilters="sRGB">
        <feComponentTransfer>
          <feFuncR type="linear" slope="1.05" intercept="0.065" />
          <feFuncG type="linear" slope="1.05" intercept="0.065" />
          <feFuncB type="linear" slope="1.05" intercept="0.065" />
        </feComponentTransfer>
      </filter>
    ) : null;

  // Helper to render the horizontal rotated artwork layer locked to its brightest focal region
  const renderHorizontalTextureImage = () => {
    if (!texture) return null;
    const { drawW, drawH, originX, originY } = computeHorizontalTextureFrame(
      texture,
      vbW,
      vbH,
      textureAdjust
    );
    return (
      <g mask={`url(#${maskId})`} filter={!inferredLight ? `url(#${liftFilterId})` : undefined}>
        <g
          transform={`translate(${vbW / 2}, ${vbH / 2}) rotate(${texture.rotation}) translate(${-originX}, ${-originY})`}
        >
          <image
            href={texture.src}
            x={0}
            y={0}
            width={drawW}
            height={drawH}
            preserveAspectRatio="none"
          />
        </g>
      </g>
    );
  };

  if (variant === 'monogram') {
    return (
      <svg
        viewBox={viewBox}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        role="img"
        aria-label={ariaLabel}
      >
        {texture && (
          <defs>
            {renderLiftFilterDef()}
            <mask id={maskId} maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" x="0" y="0" width={vbW} height={vbH}>
              {bladeUsesTexture && <path d={MONOGRAM_BLADE_PATH} fill="white" />}
              <g transform="translate(45, 52) skewX(-14) scale(0.92)">
                <path d={KEJORA_GLYPHS[0].d} fill="white" fillRule="evenodd" />
              </g>
            </mask>
          </defs>
        )}
        {showGrid && (
          <g stroke="currentColor" strokeOpacity="0.16" strokeWidth="0.75">
            <line x1="0" y1="28.5" x2="180" y2="28.5" strokeDasharray="3 3" />
            <line x1="0" y1="52" x2="180" y2="52" strokeDasharray="3 3" />
            <line x1="0" y1="125.6" x2="180" y2="125.6" strokeDasharray="3 3" />
            <line x1="0" y1="160" x2="180" y2="160" strokeDasharray="3 3" />
            <line x1="19" y1="0" x2="19" y2="180" strokeDasharray="3 3" />
            <line x1="165" y1="0" x2="165" y2="180" strokeDasharray="3 3" />
          </g>
        )}
        {!bladeUsesTexture && <path d={MONOGRAM_BLADE_PATH} fill={resolvedBladeSolid} />}
        {texture ? (
          <>
            {renderHorizontalTextureImage()}
            <g transform="translate(45, 52) skewX(-14) scale(0.92)" pointerEvents="none">
              <path
                d={KEJORA_GLYPHS[0].d}
                fill="none"
                stroke={rimStroke}
                strokeWidth="1.2"
                strokeLinejoin="miter"
              />
            </g>
          </>
        ) : (
          <g transform="translate(45, 52) skewX(-14) scale(0.92)">
            <path d={KEJORA_GLYPHS[0].d} fill={wordmarkColor} fillRule="evenodd" />
          </g>
        )}
      </svg>
    );
  }

  if (variant === 'navbar') {
    return (
      <svg
        viewBox={viewBox}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        role="img"
        aria-label={ariaLabel}
      >
        {texture && (
          <defs>
            {renderLiftFilterDef()}
            <mask id={maskId} maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" x="0" y="0" width={vbW} height={vbH}>
              {bladeUsesTexture && <path d={NAVBAR_BLADE_PATH} fill="white" />}
              <g transform="translate(44, 42) skewX(-14)">
                {KEJORA_GLYPHS.map((glyph) => (
                  <path
                    key={glyph.char}
                    d={glyph.d}
                    transform={`translate(${glyph.x}, 0)`}
                    fill="white"
                    fillRule="evenodd"
                  />
                ))}
              </g>
            </mask>
          </defs>
        )}
        {showGrid && (
          <g stroke="currentColor" strokeOpacity="0.16" strokeWidth="0.8">
            <line x1="12" y1="16" x2="568" y2="16" strokeDasharray="4 4" />
            <line x1="12" y1="42" x2="568" y2="42" strokeDasharray="4 4" />
            <line x1="12" y1="122" x2="568" y2="122" strokeDasharray="4 4" />
            <line x1="40" y1="6" x2="40" y2="138" strokeDasharray="4 4" />
            <line x1="558" y1="6" x2="558" y2="138" strokeDasharray="4 4" />
            <line x1="558" y1="16" x2="496" y2="122" stroke="#2563EB" strokeOpacity="0.4" />
          </g>
        )}
        {!bladeUsesTexture && <path d={NAVBAR_BLADE_PATH} fill={resolvedBladeSolid} />}
        {texture ? (
          <>
            {renderHorizontalTextureImage()}
            <g transform="translate(44, 42) skewX(-14)" pointerEvents="none">
              {KEJORA_GLYPHS.map((glyph) => (
                <path
                  key={`rim-${glyph.char}`}
                  d={glyph.d}
                  transform={`translate(${glyph.x}, 0)`}
                  fill="none"
                  stroke={rimStroke}
                  strokeWidth="1.25"
                  strokeLinejoin="miter"
                />
              ))}
            </g>
          </>
        ) : (
          <g transform="translate(44, 42) skewX(-14)">
            {KEJORA_GLYPHS.map((glyph) => (
              <path
                key={glyph.char}
                d={glyph.d}
                transform={`translate(${glyph.x}, 0)`}
                fill={wordmarkColor}
                fillRule="evenodd"
              />
            ))}
          </g>
        )}
      </svg>
    );
  }

  if (variant === 'stacked') {
    return (
      <svg
        viewBox={viewBox}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        role="img"
        aria-label={ariaLabel}
      >
        {texture && (
          <defs>
            {renderLiftFilterDef()}
            <mask id={maskId} maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" x="0" y="0" width={vbW} height={vbH}>
              <g transform="translate(104, 12) scale(0.86)">
                {bladeUsesTexture && <path d={MONOGRAM_BLADE_PATH} fill="white" />}
                <g transform="translate(45, 52) skewX(-14) scale(0.92)">
                  <path d={KEJORA_GLYPHS[0].d} fill="white" fillRule="evenodd" />
                </g>
              </g>
              <g transform="translate(63, 180) scale(0.56) skewX(-14)">
                {KEJORA_GLYPHS.map((glyph) => (
                  <path
                    key={glyph.char}
                    d={glyph.d}
                    transform={`translate(${glyph.x}, 0)`}
                    fill="white"
                    fillRule="evenodd"
                  />
                ))}
              </g>
            </mask>
          </defs>
        )}
        {showGrid && (
          <g stroke="currentColor" strokeOpacity="0.16" strokeWidth="0.8">
            <line x1="180" y1="10" x2="180" y2="270" strokeDasharray="4 4" />
            <line x1="24" y1="36.5" x2="336" y2="36.5" strokeDasharray="4 4" />
            <line x1="24" y1="149.6" x2="336" y2="149.6" strokeDasharray="4 4" />
            <line x1="24" y1="180" x2="336" y2="180" strokeDasharray="4 4" />
            <line x1="24" y1="225" x2="336" y2="225" strokeDasharray="4 4" />
            <line x1="24" y1="249" x2="336" y2="249" strokeDasharray="4 4" />
          </g>
        )}
        {!bladeUsesTexture && (
          <g transform="translate(104, 12) scale(0.86)">
            <path d={MONOGRAM_BLADE_PATH} fill={resolvedBladeSolid} />
          </g>
        )}
        {texture ? (
          <>
            {renderHorizontalTextureImage()}
            <g transform="translate(104, 12) scale(0.86)" pointerEvents="none">
              <g transform="translate(45, 52) skewX(-14) scale(0.92)">
                <path
                  d={KEJORA_GLYPHS[0].d}
                  fill="none"
                  stroke={rimStroke}
                  strokeWidth="1.4"
                  strokeLinejoin="miter"
                />
              </g>
            </g>
            <g transform="translate(63, 180) scale(0.56) skewX(-14)" pointerEvents="none">
              {KEJORA_GLYPHS.map((glyph) => (
                <path
                  key={`rim-${glyph.char}`}
                  d={glyph.d}
                  transform={`translate(${glyph.x}, 0)`}
                  fill="none"
                  stroke={rimStroke}
                  strokeWidth="1.9"
                  strokeLinejoin="miter"
                />
              ))}
            </g>
          </>
        ) : (
          <>
            <g transform="translate(104, 12) scale(0.86)">
              <g transform="translate(45, 52) skewX(-14) scale(0.92)">
                <path d={KEJORA_GLYPHS[0].d} fill={wordmarkColor} fillRule="evenodd" />
              </g>
            </g>
            <g transform="translate(63, 180) scale(0.56) skewX(-14)">
              {KEJORA_GLYPHS.map((glyph) => (
                <path
                  key={glyph.char}
                  d={glyph.d}
                  transform={`translate(${glyph.x}, 0)`}
                  fill={wordmarkColor}
                  fillRule="evenodd"
                />
              ))}
            </g>
          </>
        )}
        <g transform="translate(67, 238) scale(0.78) skewX(-14)">
          {TECHNOLOGIES_PATHS.map((glyph, idx) => (
            <path
              key={idx}
              d={glyph.d}
              transform={`translate(${glyph.x}, 0)`}
              fill={subtextColor}
              fillRule="evenodd"
            />
          ))}
        </g>
      </svg>
    );
  }

  return (
    <svg
      viewBox={viewBox}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label={ariaLabel}
    >
      {texture && (
        <defs>
          {renderLiftFilterDef()}
          <mask id={maskId} maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" x="0" y="0" width={vbW} height={vbH}>
            {bladeUsesTexture && <path d={KEJORA_BLADE_PATH} fill="white" />}
            <g transform="translate(56, 48) skewX(-14)">
              {KEJORA_GLYPHS.map((glyph) => (
                <path
                  key={glyph.char}
                  d={glyph.d}
                  transform={`translate(${glyph.x}, 0)`}
                  fill="white"
                  fillRule="evenodd"
                />
              ))}
            </g>
          </mask>
        </defs>
      )}
      {showGrid && (
        <g stroke="currentColor" strokeOpacity="0.16" strokeWidth="0.8">
          <line x1="16" y1="20" x2="620" y2="20" strokeDasharray="4 4" />
          <line x1="16" y1="35.5" x2="620" y2="35.5" strokeDasharray="4 4" />
          <line x1="16" y1="48" x2="620" y2="48" strokeDasharray="4 4" />
          <line x1="16" y1="128" x2="620" y2="128" strokeDasharray="4 4" />
          <line x1="16" y1="162" x2="620" y2="162" strokeDasharray="4 4" />
          <line x1="52" y1="8" x2="52" y2="176" strokeDasharray="4 4" />
          <line x1="608" y1="8" x2="608" y2="176" strokeDasharray="4 4" />
          <line x1="608" y1="20" x2="494" y2="162" stroke="#2563EB" strokeOpacity="0.4" />
        </g>
      )}

      {/* Signature overhead aerodynamic blade */}
      {!bladeUsesTexture && <path d={KEJORA_BLADE_PATH} fill={resolvedBladeSolid} />}

      {/* Custom geometric slanted KEJORA wordmark (solid or horizontal texture fill) */}
      {texture ? (
        <>
          {renderHorizontalTextureImage()}
          <g transform="translate(56, 48) skewX(-14)" pointerEvents="none">
            {KEJORA_GLYPHS.map((glyph) => (
              <path
                key={`rim-${glyph.char}`}
                d={glyph.d}
                transform={`translate(${glyph.x}, 0)`}
                fill="none"
                stroke={rimStroke}
                strokeWidth="1.25"
                strokeLinejoin="miter"
              />
            ))}
          </g>
        </>
      ) : (
        <g transform="translate(56, 48) skewX(-14)">
          {KEJORA_GLYPHS.map((glyph) => (
            <path
              key={glyph.char}
              d={glyph.d}
              transform={`translate(${glyph.x}, 0)`}
              fill={wordmarkColor}
              fillRule="evenodd"
            />
          ))}
        </g>
      )}

      {/* Optional outlined TECHNOLOGIES sub-wordmark */}
      {variant === 'technologies' && (
        <g transform="translate(46, 146) skewX(-14)">
          {TECHNOLOGIES_PATHS.map((glyph, idx) => (
            <path
              key={idx}
              d={glyph.d}
              transform={`translate(${glyph.x}, 0)`}
              fill={subtextColor}
              fillRule="evenodd"
            />
          ))}
        </g>
      )}
    </svg>
  );
};

// Pure standalone SVG string generator for lossless .svg & 4x .png exports
export function buildStandaloneSvgString({
  variant,
  wordmarkColor,
  bladeColor,
  subtextColor,
  backgroundColor,
  embeddedTextureDataUrl,
  bladeTextureMode = 'curated',
  isLightSurface = false,
}: {
  variant: LogoVariant;
  wordmarkColor: string;
  bladeColor: string;
  subtextColor: string;
  backgroundColor?: string | null;
  embeddedTextureDataUrl?: string | null;
  bladeTextureMode?: BladeTextureMode;
  isLightSurface?: boolean;
}): string {
  const { width, height, viewBox } = getVariantViewBox(variant);
  const useTexture = Boolean(embeddedTextureDataUrl);
  const bladeUsesTexture = useTexture && bladeTextureMode === 'texture';
  const rimStroke = isLightSurface ? 'rgba(9,9,11,0.16)' : 'rgba(255,255,255,0.22)';

  const buildTextureLayer = (maskBody: string) => `  <defs>
    <mask id="kejora-tex-mask" maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" x="0" y="0" width="${width}" height="${height}">
${maskBody}
    </mask>
  </defs>`;

  const texImageTag = `  <image href="${embeddedTextureDataUrl}" x="0" y="0" width="${width}" height="${height}" preserveAspectRatio="none" mask="url(#kejora-tex-mask)" />`;

  if (variant === 'monogram') {
    const bgRect = backgroundColor
      ? `  <rect width="180" height="180" rx="28" fill="${backgroundColor}" />\n`
      : '';
    if (useTexture) {
      const maskBody = `${bladeUsesTexture ? `      <path d="${MONOGRAM_BLADE_PATH}" fill="white" />\n` : ''}      <g transform="translate(45, 52) skewX(-14) scale(0.92)">
        <path d="${KEJORA_GLYPHS[0].d}" fill="white" fill-rule="evenodd" />
      </g>`;
      return `<svg width="1024" height="1024" viewBox="${viewBox}" fill="none" xmlns="http://www.w3.org/2000/svg">
${buildTextureLayer(maskBody)}
${bgRect}${!bladeUsesTexture ? `  <path d="${MONOGRAM_BLADE_PATH}" fill="${bladeColor}" />\n` : ''}${texImageTag}
  <g transform="translate(45, 52) skewX(-14) scale(0.92)">
    <path d="${KEJORA_GLYPHS[0].d}" fill="none" stroke="${rimStroke}" stroke-width="1.2" />
  </g>
</svg>`;
    }
    return `<svg width="1024" height="1024" viewBox="${viewBox}" fill="none" xmlns="http://www.w3.org/2000/svg">
${bgRect}  <path d="${MONOGRAM_BLADE_PATH}" fill="${bladeColor}" />
  <g transform="translate(45, 52) skewX(-14) scale(0.92)">
    <path d="${KEJORA_GLYPHS[0].d}" fill="${wordmarkColor}" fill-rule="evenodd" />
  </g>
</svg>`;
  }

  if (variant === 'navbar') {
    const bgRect = backgroundColor
      ? `  <rect width="${width}" height="${height}" fill="${backgroundColor}" />\n`
      : '';
    if (useTexture) {
      const whiteLetters = KEJORA_GLYPHS.map(
        (g) => `        <path d="${g.d}" transform="translate(${g.x}, 0)" fill="white" fill-rule="evenodd" />`
      ).join('\n');
      const rimLetters = KEJORA_GLYPHS.map(
        (g) => `    <path d="${g.d}" transform="translate(${g.x}, 0)" fill="none" stroke="${rimStroke}" stroke-width="1.25" />`
      ).join('\n');
      const maskBody = `${bladeUsesTexture ? `      <path d="${NAVBAR_BLADE_PATH}" fill="white" />\n` : ''}      <g transform="translate(44, 42) skewX(-14)">\n${whiteLetters}\n      </g>`;
      return `<svg width="${width * 2}" height="${height * 2}" viewBox="${viewBox}" fill="none" xmlns="http://www.w3.org/2000/svg">
${buildTextureLayer(maskBody)}
${bgRect}${!bladeUsesTexture ? `  <path d="${NAVBAR_BLADE_PATH}" fill="${bladeColor}" />\n` : ''}${texImageTag}
  <g transform="translate(44, 42) skewX(-14)">
${rimLetters}
  </g>
</svg>`;
    }
    const lettersMarkup = KEJORA_GLYPHS.map(
      (g) =>
        `    <path d="${g.d}" transform="translate(${g.x}, 0)" fill="${wordmarkColor}" fill-rule="evenodd" />`
    ).join('\n');
    return `<svg width="${width * 2}" height="${height * 2}" viewBox="${viewBox}" fill="none" xmlns="http://www.w3.org/2000/svg">
${bgRect}  <path d="${NAVBAR_BLADE_PATH}" fill="${bladeColor}" />
  <g transform="translate(44, 42) skewX(-14)">
${lettersMarkup}
  </g>
</svg>`;
  }

  if (variant === 'stacked') {
    const bgRect = backgroundColor
      ? `  <rect width="${width}" height="${height}" rx="20" fill="${backgroundColor}" />\n`
      : '';
    const subMarkup = TECHNOLOGIES_PATHS.map(
      (g) =>
        `    <path d="${g.d}" transform="translate(${g.x}, 0)" fill="${subtextColor}" fill-rule="evenodd" />`
    ).join('\n');
    if (useTexture) {
      const whiteLetters = KEJORA_GLYPHS.map(
        (g) => `        <path d="${g.d}" transform="translate(${g.x}, 0)" fill="white" fill-rule="evenodd" />`
      ).join('\n');
      const rimLetters = KEJORA_GLYPHS.map(
        (g) => `    <path d="${g.d}" transform="translate(${g.x}, 0)" fill="none" stroke="${rimStroke}" stroke-width="1.9" />`
      ).join('\n');
      const maskBody = `      <g transform="translate(104, 12) scale(0.86)">
${bladeUsesTexture ? `        <path d="${MONOGRAM_BLADE_PATH}" fill="white" />\n` : ''}        <g transform="translate(45, 52) skewX(-14) scale(0.92)">
          <path d="${KEJORA_GLYPHS[0].d}" fill="white" fill-rule="evenodd" />
        </g>
      </g>
      <g transform="translate(63, 180) scale(0.56) skewX(-14)">
${whiteLetters}
      </g>`;
      return `<svg width="${width * 3}" height="${height * 3}" viewBox="${viewBox}" fill="none" xmlns="http://www.w3.org/2000/svg">
${buildTextureLayer(maskBody)}
${bgRect}${!bladeUsesTexture ? `  <g transform="translate(104, 12) scale(0.86)"><path d="${MONOGRAM_BLADE_PATH}" fill="${bladeColor}" /></g>\n` : ''}${texImageTag}
  <g transform="translate(104, 12) scale(0.86)">
    <g transform="translate(45, 52) skewX(-14) scale(0.92)">
      <path d="${KEJORA_GLYPHS[0].d}" fill="none" stroke="${rimStroke}" stroke-width="1.4" />
    </g>
  </g>
  <g transform="translate(63, 180) scale(0.56) skewX(-14)">
${rimLetters}
  </g>
  <g transform="translate(67, 238) scale(0.78) skewX(-14)">
${subMarkup}
  </g>
</svg>`;
    }
    const lettersMarkup = KEJORA_GLYPHS.map(
      (g) =>
        `    <path d="${g.d}" transform="translate(${g.x}, 0)" fill="${wordmarkColor}" fill-rule="evenodd" />`
    ).join('\n');
    return `<svg width="${width * 3}" height="${height * 3}" viewBox="${viewBox}" fill="none" xmlns="http://www.w3.org/2000/svg">
${bgRect}  <g transform="translate(104, 12) scale(0.86)">
    <path d="${MONOGRAM_BLADE_PATH}" fill="${bladeColor}" />
    <g transform="translate(45, 52) skewX(-14) scale(0.92)">
      <path d="${KEJORA_GLYPHS[0].d}" fill="${wordmarkColor}" fill-rule="evenodd" />
    </g>
  </g>
  <g transform="translate(63, 180) scale(0.56) skewX(-14)">
${lettersMarkup}
  </g>
  <g transform="translate(67, 238) scale(0.78) skewX(-14)">
${subMarkup}
  </g>
</svg>`;
  }

  const bgRect = backgroundColor
    ? `  <rect width="${width}" height="${height}" fill="${backgroundColor}" />\n`
    : '';
  const subMarkup =
    variant === 'technologies'
      ? `\n  <g transform="translate(46, 146) skewX(-14)">\n${TECHNOLOGIES_PATHS.map(
          (g) =>
            `    <path d="${g.d}" transform="translate(${g.x}, 0)" fill="${subtextColor}" fill-rule="evenodd" />`
        ).join('\n')}\n  </g>`
      : '';

  if (useTexture) {
    const whiteLetters = KEJORA_GLYPHS.map(
      (g) => `        <path d="${g.d}" transform="translate(${g.x}, 0)" fill="white" fill-rule="evenodd" />`
    ).join('\n');
    const rimLetters = KEJORA_GLYPHS.map(
      (g) => `    <path d="${g.d}" transform="translate(${g.x}, 0)" fill="none" stroke="${rimStroke}" stroke-width="1.25" />`
    ).join('\n');
    const maskBody = `${bladeUsesTexture ? `      <path d="${KEJORA_BLADE_PATH}" fill="white" />\n` : ''}      <g transform="translate(56, 48) skewX(-14)">\n${whiteLetters}\n      </g>`;
    return `<svg width="${width * 2}" height="${height * 2}" viewBox="${viewBox}" fill="none" xmlns="http://www.w3.org/2000/svg">
${buildTextureLayer(maskBody)}
${bgRect}${!bladeUsesTexture ? `  <path d="${KEJORA_BLADE_PATH}" fill="${bladeColor}" />\n` : ''}${texImageTag}
  <g transform="translate(56, 48) skewX(-14)">
${rimLetters}
  </g>${subMarkup}
</svg>`;
  }

  const lettersMarkup = KEJORA_GLYPHS.map(
    (g) =>
      `    <path d="${g.d}" transform="translate(${g.x}, 0)" fill="${wordmarkColor}" fill-rule="evenodd" />`
  ).join('\n');

  return `<svg width="${width * 2}" height="${height * 2}" viewBox="${viewBox}" fill="none" xmlns="http://www.w3.org/2000/svg">
${bgRect}  <path d="${KEJORA_BLADE_PATH}" fill="${bladeColor}" />
  <g transform="translate(56, 48) skewX(-14)">
${lettersMarkup}
  </g>${subMarkup}
</svg>`;
}
