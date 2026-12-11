import React, { useEffect, useId, useRef, useState } from 'react';
import {
  BladeTextureMode,
  computeHorizontalTextureFrame,
  getTexturePreset,
  getVariantViewBox,
  KEJORA_BLADE_PATH,
  KEJORA_GLYPHS,
  LogoPalette,
  LogoTextureId,
  LogoVariant,
  MONOGRAM_BLADE_PATH,
  NAVBAR_BLADE_PATH,
  resolveTextureBladeColor,
  TECHNOLOGIES_PATHS,
  TextureAdjust,
} from './KejoraLogo';

export type LoadingAnimationStyle = 'sweep' | 'trace' | 'stagger' | 'orbit';
export type ProgressMode = 'determinate' | 'indeterminate' | 'minimal';

export interface KejoraLoadingScreenProps {
  variant: LogoVariant;
  palette: LogoPalette;
  textureId?: LogoTextureId;
  bladeTextureMode?: BladeTextureMode;
  textureAdjust?: TextureAdjust;
  animationStyle: LoadingAnimationStyle;
  progressMode: ProgressMode;
  statusLabel: string;
  speed?: number;
  logoScale?: 'sm' | 'md' | 'lg';
  replayKey?: number;
  fullscreen?: boolean;
  onSkip?: () => void;
  onComplete?: () => void;
}

const SCALE_WIDTH: Record<
  'sm' | 'md' | 'lg',
  { wide: string; stacked: string; square: string }
> = {
  sm: {
    wide: 'w-[220px] sm:w-[270px]',
    stacked: 'w-[170px] sm:w-[205px]',
    square: 'w-[84px] sm:w-[100px]',
  },
  md: {
    wide: 'w-[280px] sm:w-[380px]',
    stacked: 'w-[210px] sm:w-[260px]',
    square: 'w-[108px] sm:w-[132px]',
  },
  lg: {
    wide: 'w-[320px] sm:w-[460px]',
    stacked: 'w-[240px] sm:w-[310px]',
    square: 'w-[128px] sm:w-[160px]',
  },
};

export const KejoraLoadingScreen: React.FC<KejoraLoadingScreenProps> = ({
  variant,
  palette,
  textureId = 'none',
  bladeTextureMode = 'curated',
  textureAdjust,
  animationStyle,
  progressMode,
  statusLabel,
  speed = 1,
  logoScale = 'md',
  replayKey = 0,
  fullscreen = false,
  onSkip,
  onComplete,
}) => {
  const uniqueId = useId().replace(/:/g, '');
  const sheenGradRef = useRef<SVGLinearGradientElement | null>(null);
  const [progress, setProgress] = useState(0);

  const texture = getTexturePreset(textureId);
  const bladeUsesTexture = Boolean(texture && bladeTextureMode === 'texture');
  const resolvedBladeAccent = resolveTextureBladeColor(
    texture,
    bladeTextureMode,
    palette.blade,
    !palette.isDark
  );

  useEffect(() => {
    if (progressMode !== 'determinate') {
      setProgress(0);
      return;
    }

    setProgress(0);
    const totalDuration = Math.round(2400 / speed);
    const start = performance.now();
    let frameId = 0;
    let completed = false;

    const tick = (now: number) => {
      const elapsed = now - start;
      const ratio = Math.min(1, elapsed / totalDuration);
      const eased = 1 - Math.pow(1 - ratio, 3);
      const nextVal = Math.round(eased * 100);
      setProgress(nextVal);

      if (ratio < 1) {
        frameId = requestAnimationFrame(tick);
      } else if (!completed) {
        completed = true;
        if (onComplete) {
          window.setTimeout(onComplete, 380);
        }
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [progressMode, speed, replayKey, animationStyle, variant, textureId, bladeTextureMode, onComplete]);

  const dur = (baseMs: number) => `${Math.round(baseMs / speed)}ms`;
  const { width: viewBoxWidth, height: viewBoxHeight, viewBox } = getVariantViewBox(variant);
  const isMonogram = variant === 'monogram';
  const isStacked = variant === 'stacked';
  const isNavbar = variant === 'navbar';

  const widthClass = isMonogram
    ? SCALE_WIDTH[logoScale].square
    : isStacked
      ? SCALE_WIDTH[logoScale].stacked
      : SCALE_WIDTH[logoScale].wide;

  const sheenGradientId = `kejora-sheen-${uniqueId}`;
  const logoMaskId = `kejora-mask-${uniqueId}`;
  const bladeClipId = `kejora-blade-clip-${uniqueId}`;
  const liftFilterId = `kejora-lift-${uniqueId}`;
  const rootTexPatId = `kejora-root-tex-${uniqueId}`;
  const monoKTexPatId = `kejora-monok-tex-${uniqueId}`;
  const stackedBladeTexPatId = `kejora-stblade-tex-${uniqueId}`;
  const stackedKTexPatId = `kejora-stk-tex-${uniqueId}`;

  const rimStroke = palette.isDark ? 'rgba(255,255,255,0.22)' : 'rgba(9,9,11,0.16)';

  const useBladeClip = animationStyle === 'sweep' || animationStyle === 'stagger';
  const bladeClipDelay = animationStyle === 'stagger' ? dur(440) : dur(50);
  const bladeClipDuration = animationStyle === 'stagger' ? dur(640) : dur(760);

  const sheenDelayMs = Math.round(
    (animationStyle === 'orbit' ? 580 : animationStyle === 'trace' ? 1550 : 1220) / speed
  );
  const sheenCycleMs = Math.round((animationStyle === 'orbit' ? 1950 : 2400) / speed);
  const sheenSweepMs = Math.round(sheenCycleMs * 0.72);
  const sheenBeamWidth = isMonogram ? 110 : isStacked ? 160 : 210;
  const sheenTravel = viewBoxWidth + sheenBeamWidth + 80;

  // Drive diagonal specular sheen via gradientTransform on a static full-viewBox rect
  // (avoids Chromium GPU layer-promotion vertical seam artifacts inside SVG <mask>)
  useEffect(() => {
    const grad = sheenGradRef.current;
    if (!grad) return;
    grad.setAttribute('gradientTransform', 'translate(0 0)');

    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const startTime = performance.now();
    let frameId = 0;

    const step = (now: number) => {
      const elapsed = now - startTime;
      if (elapsed >= sheenDelayMs) {
        const cycleElapsed = (elapsed - sheenDelayMs) % sheenCycleMs;
        if (cycleElapsed <= sheenSweepMs) {
          const t = cycleElapsed / sheenSweepMs;
          // Smooth cubic ease-in-out
          const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
          grad.setAttribute('gradientTransform', `translate(${(eased * sheenTravel).toFixed(2)} 0)`);
        } else {
          grad.setAttribute('gradientTransform', `translate(${sheenTravel} 0)`);
        }
      }
      frameId = requestAnimationFrame(step);
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [
    sheenDelayMs,
    sheenCycleMs,
    sheenSweepMs,
    sheenTravel,
    replayKey,
    animationStyle,
    variant,
    textureId,
    bladeTextureMode,
  ]);

  const subWordmarkDelay =
    animationStyle === 'trace'
      ? dur(860)
      : animationStyle === 'stagger'
        ? dur(740)
        : dur(660);

  const bladePath = isMonogram
    ? MONOGRAM_BLADE_PATH
    : isNavbar
      ? NAVBAR_BLADE_PATH
      : KEJORA_BLADE_PATH;

  const wordmarkOffsetX = isNavbar ? 44 : 56;
  const wordmarkOffsetY = isNavbar ? 42 : 48;
  const wordmarkTranslate = `translate(${wordmarkOffsetX}, ${wordmarkOffsetY}) skewX(-14)`;

  const texFrame = texture
    ? computeHorizontalTextureFrame(texture, viewBoxWidth, viewBoxHeight, textureAdjust)
    : null;

  const renderRotatedImageNode = () =>
    texture && texFrame ? (
      <g filter={palette.isDark ? `url(#${liftFilterId})` : undefined}>
        <g
          transform={`translate(${viewBoxWidth / 2}, ${viewBoxHeight / 2}) rotate(${texture.rotation}) translate(${-texFrame.originX}, ${-texFrame.originY})`}
        >
          <image
            href={texture.src}
            x={0}
            y={0}
            width={texFrame.drawW}
            height={texFrame.drawH}
            preserveAspectRatio="none"
          />
        </g>
      </g>
    ) : null;

  const renderGlyphStyle = (idx: number, baseDelay = 240): React.CSSProperties | undefined => {
    if (animationStyle === 'sweep') {
      return {
        animation: `kejoraWordReveal ${dur(560)} cubic-bezier(0.16, 1, 0.3, 1) ${dur(
          baseDelay + idx * 50
        )} both`,
      };
    }
    if (animationStyle === 'trace') {
      return {
        animation: `kejoraStrokeDraw ${dur(1320)} cubic-bezier(0.22, 1, 0.36, 1) ${dur(
          100 + idx * 75
        )} both`,
      };
    }
    if (animationStyle === 'stagger') {
      return {
        animation: `kejoraLetterSnap ${dur(480)} cubic-bezier(0.16, 1, 0.3, 1) ${dur(
          50 + idx * 65
        )} both`,
      };
    }
    return undefined;
  };

  // Determine blade & rail highlight color when texture is active
  const railAccent = texture
    ? !palette.isDark
      ? texture.bladeLight
      : texture.bladeDark
    : palette.blade;

  return (
    <div
      key={`${replayKey}-${animationStyle}-${variant}-${textureId}-${bladeTextureMode}`}
      className={`kejora-anim relative flex flex-col items-center justify-center overflow-hidden select-none ${
        fullscreen ? 'fixed inset-0 z-50 min-h-screen w-screen' : 'w-full h-full min-h-[420px]'
      }`}
      style={{ backgroundColor: palette.background }}
      role="status"
      aria-live="polite"
      aria-label="Memuat Kejora"
    >
      {/* Subtle architectural radial glow tied strictly to active accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: palette.isDark
            ? `radial-gradient(circle at 50% 46%, ${railAccent}18 0%, transparent 58%)`
            : 'radial-gradient(circle at 50% 46%, rgba(9,9,11,0.03) 0%, transparent 60%)',
        }}
      />

      {fullscreen && onSkip && (
        <button
          type="button"
          onClick={onSkip}
          className="absolute top-6 right-6 z-20 px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
          style={{
            color: palette.subtext,
            border: `1px solid ${palette.railTrack}`,
            backgroundColor: palette.isDark ? 'rgba(255,255,255,0.04)' : 'rgba(9,9,11,0.03)',
          }}
        >
          Tutup Pratinjau
        </button>
      )}

      {/* Main animated SVG stage */}
      <div
        className={`relative z-10 ${widthClass} max-w-[86%]`}
        style={
          animationStyle === 'orbit'
            ? {
                animation: `kejoraSoftEnter ${dur(620)} cubic-bezier(0.16, 1, 0.3, 1) ${dur(40)} both`,
              }
            : undefined
        }
      >
        <svg
          viewBox={viewBox}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-auto overflow-hidden"
        >
          <defs>
            {/* Cross-browser SVG clipPath for razor-smooth left-to-right blade sweep */}
            <clipPath id={bladeClipId}>
              <rect
                x="0"
                y="0"
                width={viewBoxWidth}
                height={viewBoxHeight}
                style={
                  useBladeClip
                    ? {
                        transformOrigin: '0px 0px',
                        animation: `kejoraClipRevealX ${bladeClipDuration} cubic-bezier(0.22, 1, 0.36, 1) ${bladeClipDelay} both`,
                      }
                    : undefined
                }
              />
            </clipPath>

            {/* Inverse-transformed seamless horizontal artwork patterns so every animated letter shares 1 continuous painting */}
            {texture && (
              <>
                {palette.isDark && (
                  <filter id={liftFilterId} colorInterpolationFilters="sRGB">
                    <feComponentTransfer>
                      <feFuncR type="linear" slope="1.05" intercept="0.065" />
                      <feFuncG type="linear" slope="1.05" intercept="0.065" />
                      <feFuncB type="linear" slope="1.05" intercept="0.065" />
                    </feComponentTransfer>
                  </filter>
                )}
                <pattern
                  id={rootTexPatId}
                  patternUnits="userSpaceOnUse"
                  width={viewBoxWidth}
                  height={viewBoxHeight}
                >
                  {renderRotatedImageNode()}
                </pattern>

                {isMonogram && (
                  <pattern
                    id={monoKTexPatId}
                    patternUnits="userSpaceOnUse"
                    width={viewBoxWidth}
                    height={viewBoxHeight}
                    patternTransform={`scale(${1 / 0.92}) skewX(14) translate(-45, -52)`}
                  >
                    {renderRotatedImageNode()}
                  </pattern>
                )}

                {isStacked && (
                  <>
                    <pattern
                      id={stackedBladeTexPatId}
                      patternUnits="userSpaceOnUse"
                      width={viewBoxWidth}
                      height={viewBoxHeight}
                      patternTransform={`scale(${1 / 0.86}) translate(-104, -12)`}
                    >
                      {renderRotatedImageNode()}
                    </pattern>
                    <pattern
                      id={stackedKTexPatId}
                      patternUnits="userSpaceOnUse"
                      width={viewBoxWidth}
                      height={viewBoxHeight}
                      patternTransform={`scale(${1 / 0.92}) skewX(14) translate(-45, -52) scale(${1 / 0.86}) translate(-104, -12)`}
                    >
                      {renderRotatedImageNode()}
                    </pattern>
                    {KEJORA_GLYPHS.map((glyph, idx) => (
                      <pattern
                        key={`st-${glyph.char}`}
                        id={`kejora-st-g-${idx}-${uniqueId}`}
                        patternUnits="userSpaceOnUse"
                        width={viewBoxWidth}
                        height={viewBoxHeight}
                        patternTransform={`translate(${-glyph.x}, 0) skewX(14) scale(${1 / 0.56}) translate(-63, -180)`}
                      >
                        {renderRotatedImageNode()}
                      </pattern>
                    ))}
                  </>
                )}

                {!isMonogram && !isStacked &&
                  KEJORA_GLYPHS.map((glyph, idx) => (
                    <pattern
                      key={`g-${glyph.char}`}
                      id={`kejora-g-${idx}-${uniqueId}`}
                      patternUnits="userSpaceOnUse"
                      width={viewBoxWidth}
                      height={viewBoxHeight}
                      patternTransform={`translate(${-glyph.x}, 0) skewX(14) translate(${-wordmarkOffsetX}, ${-wordmarkOffsetY})`}
                    >
                      {renderRotatedImageNode()}
                    </pattern>
                  ))}
              </>
            )}

            <linearGradient
              ref={sheenGradRef}
              id={sheenGradientId}
              gradientUnits="userSpaceOnUse"
              x1={-(sheenBeamWidth + 40)}
              y1={0}
              x2={-40}
              y2={Math.round(viewBoxHeight * 0.25)}
              spreadMethod="pad"
              gradientTransform="translate(0 0)"
            >
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
              <stop offset="26%" stopColor="#FFFFFF" stopOpacity="0" />
              <stop offset="50%" stopColor="#FFFFFF" stopOpacity={palette.isDark ? 0.36 : 0.56} />
              <stop offset="74%" stopColor="#FFFFFF" stopOpacity="0" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>

            <mask
              id={logoMaskId}
              maskUnits="userSpaceOnUse"
              maskContentUnits="userSpaceOnUse"
              x="0"
              y="0"
              width={viewBoxWidth}
              height={viewBoxHeight}
            >
              {isMonogram ? (
                <>
                  <path d={MONOGRAM_BLADE_PATH} fill="white" />
                  <g transform="translate(45, 52) skewX(-14) scale(0.92)">
                    <path d={KEJORA_GLYPHS[0].d} fill="white" fillRule="evenodd" />
                  </g>
                </>
              ) : isStacked ? (
                <>
                  <g transform="translate(104, 12) scale(0.86)">
                    <path d={MONOGRAM_BLADE_PATH} fill="white" />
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
                  <g transform="translate(67, 238) scale(0.78) skewX(-14)">
                    {TECHNOLOGIES_PATHS.map((glyph, idx) => (
                      <path
                        key={idx}
                        d={glyph.d}
                        transform={`translate(${glyph.x}, 0)`}
                        fill="white"
                        fillRule="evenodd"
                      />
                    ))}
                  </g>
                </>
              ) : (
                <>
                  <path d={bladePath} fill="white" />
                  <g transform={wordmarkTranslate}>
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
                  {variant === 'technologies' && (
                    <g transform="translate(46, 146) skewX(-14)">
                      {TECHNOLOGIES_PATHS.map((glyph, idx) => (
                        <path
                          key={idx}
                          d={glyph.d}
                          transform={`translate(${glyph.x}, 0)`}
                          fill="white"
                          fillRule="evenodd"
                        />
                      ))}
                    </g>
                  )}
                </>
              )}
            </mask>
          </defs>

          {/* STACKED VARIANT RENDERER */}
          {isStacked ? (
            <>
              <g clipPath={useBladeClip ? `url(#${bladeClipId})` : undefined}>
                <g transform="translate(104, 12) scale(0.86)">
                  <path
                    d={MONOGRAM_BLADE_PATH}
                    pathLength={1}
                    fill={bladeUsesTexture ? `url(#${stackedBladeTexPatId})` : resolvedBladeAccent}
                    stroke={animationStyle === 'trace' ? railAccent : 'none'}
                    strokeWidth={animationStyle === 'trace' ? 2 : 0}
                    strokeDasharray={animationStyle === 'trace' ? '1.05 1.05' : undefined}
                    style={
                      useBladeClip
                        ? {
                            animation: `kejoraBladeOpacity ${bladeClipDuration} ease-out ${bladeClipDelay} both`,
                          }
                        : animationStyle === 'trace'
                          ? {
                              animation: `kejoraStrokeDraw ${dur(1350)} cubic-bezier(0.22, 1, 0.36, 1) ${dur(
                                40
                              )} both`,
                            }
                          : undefined
                    }
                  />
                </g>
              </g>

              <g transform="translate(104, 12) scale(0.86)">
                <g transform="translate(45, 52) skewX(-14) scale(0.92)">
                  <path
                    d={KEJORA_GLYPHS[0].d}
                    pathLength={1}
                    fill={texture ? `url(#${stackedKTexPatId})` : palette.wordmark}
                    fillRule="evenodd"
                    stroke={
                      animationStyle === 'trace'
                        ? palette.wordmark
                        : texture
                          ? rimStroke
                          : 'none'
                    }
                    strokeWidth={animationStyle === 'trace' ? 2.4 : texture ? 1.4 : 0}
                    strokeDasharray={animationStyle === 'trace' ? '1.05 1.05' : undefined}
                    style={renderGlyphStyle(0, 180)}
                  />
                </g>
              </g>

              <g transform="translate(63, 180) scale(0.56) skewX(-14)">
                {KEJORA_GLYPHS.map((glyph, idx) => (
                  <g key={glyph.char} transform={`translate(${glyph.x}, 0)`}>
                    <path
                      d={glyph.d}
                      pathLength={1}
                      fill={texture ? `url(#kejora-st-g-${idx}-${uniqueId})` : palette.wordmark}
                      fillRule="evenodd"
                      stroke={
                        animationStyle === 'trace'
                          ? palette.wordmark
                          : texture
                            ? rimStroke
                            : 'none'
                      }
                      strokeWidth={animationStyle === 'trace' ? 2.8 : texture ? 1.9 : 0}
                      strokeDasharray={animationStyle === 'trace' ? '1.05 1.05' : undefined}
                      style={renderGlyphStyle(idx, 300)}
                    />
                  </g>
                ))}
              </g>

              <g transform="translate(67, 238) scale(0.78) skewX(-14)">
                <g
                  style={
                    animationStyle === 'orbit'
                      ? undefined
                      : {
                          animation: `kejoraSubReveal ${dur(540)} cubic-bezier(0.16, 1, 0.3, 1) ${subWordmarkDelay} both`,
                        }
                  }
                >
                  {TECHNOLOGIES_PATHS.map((glyph, idx) => (
                    <path
                      key={idx}
                      d={glyph.d}
                      transform={`translate(${glyph.x}, 0)`}
                      fill={palette.subtext}
                      fillRule="evenodd"
                    />
                  ))}
                </g>
              </g>
            </>
          ) : (
            <>
              {/* BLADE LAYER */}
              <g clipPath={useBladeClip ? `url(#${bladeClipId})` : undefined}>
                <path
                  d={bladePath}
                  pathLength={1}
                  fill={bladeUsesTexture ? `url(#${rootTexPatId})` : resolvedBladeAccent}
                  stroke={animationStyle === 'trace' ? railAccent : 'none'}
                  strokeWidth={animationStyle === 'trace' ? (isMonogram ? 1.8 : 2.2) : 0}
                  strokeLinejoin="miter"
                  strokeDasharray={animationStyle === 'trace' ? '1.05 1.05' : undefined}
                  style={
                    useBladeClip
                      ? {
                          animation: `kejoraBladeOpacity ${bladeClipDuration} ease-out ${bladeClipDelay} both`,
                        }
                      : animationStyle === 'trace'
                        ? {
                            animation: `kejoraStrokeDraw ${dur(1400)} cubic-bezier(0.22, 1, 0.36, 1) ${dur(
                              40
                            )} both`,
                          }
                        : undefined
                  }
                />
              </g>

              {/* WORDMARK / MONOGRAM GLYPHS */}
              {isMonogram ? (
                <g transform="translate(45, 52) skewX(-14) scale(0.92)">
                  <path
                    d={KEJORA_GLYPHS[0].d}
                    pathLength={1}
                    fill={texture ? `url(#${monoKTexPatId})` : palette.wordmark}
                    fillRule="evenodd"
                    stroke={
                      animationStyle === 'trace'
                        ? palette.wordmark
                        : texture
                          ? rimStroke
                          : 'none'
                    }
                    strokeWidth={animationStyle === 'trace' ? 2.2 : texture ? 1.2 : 0}
                    strokeDasharray={animationStyle === 'trace' ? '1.05 1.05' : undefined}
                    style={renderGlyphStyle(0, 240)}
                  />
                </g>
              ) : (
                <g transform={wordmarkTranslate}>
                  {KEJORA_GLYPHS.map((glyph, idx) => (
                    <g key={glyph.char} transform={`translate(${glyph.x}, 0)`}>
                      <path
                        d={glyph.d}
                        pathLength={1}
                        fill={texture ? `url(#kejora-g-${idx}-${uniqueId})` : palette.wordmark}
                        fillRule="evenodd"
                        stroke={
                          animationStyle === 'trace'
                            ? palette.wordmark
                            : texture
                              ? rimStroke
                              : 'none'
                        }
                        strokeWidth={animationStyle === 'trace' ? 2.4 : texture ? 1.25 : 0}
                        strokeDasharray={animationStyle === 'trace' ? '1.05 1.05' : undefined}
                        style={renderGlyphStyle(idx, 240)}
                      />
                    </g>
                  ))}
                </g>
              )}

              {/* TECHNOLOGIES SUB-WORDMARK */}
              {variant === 'technologies' && (
                <g transform="translate(46, 146) skewX(-14)">
                  <g
                    style={
                      animationStyle === 'orbit'
                        ? undefined
                        : {
                            animation: `kejoraSubReveal ${dur(540)} cubic-bezier(0.16, 1, 0.3, 1) ${subWordmarkDelay} both`,
                          }
                    }
                  >
                    {TECHNOLOGIES_PATHS.map((glyph, idx) => (
                      <path
                        key={idx}
                        d={glyph.d}
                        transform={`translate(${glyph.x}, 0)`}
                        fill={palette.subtext}
                        fillRule="evenodd"
                      />
                    ))}
                  </g>
                </g>
              )}
            </>
          )}

          {/* CONTINUOUS METALLIC LIGHT SHEEN — Static full-viewBox rect + gradientTransform sweep (zero vertical seam artifacts) */}
          <g mask={`url(#${logoMaskId})`} pointerEvents="none">
            <rect
              x="0"
              y="0"
              width={viewBoxWidth}
              height={viewBoxHeight}
              fill={`url(#${sheenGradientId})`}
            />
          </g>
        </svg>
      </div>

      {/* PROGRESS RAIL & STATUS */}
      {progressMode !== 'minimal' && (
        <div
          className="relative z-10 mt-8 w-[220px] sm:w-[280px] flex flex-col items-center gap-3"
          style={{
            animation: `kejoraSubReveal ${dur(520)} cubic-bezier(0.16, 1, 0.3, 1) ${dur(180)} both`,
          }}
        >
          <div
            className="w-full h-[2px] overflow-hidden rounded-full"
            style={{ backgroundColor: palette.railTrack }}
          >
            {progressMode === 'determinate' ? (
              <div
                className="h-full origin-left transition-transform duration-100 ease-out"
                style={{
                  backgroundColor: railAccent,
                  transform: `scaleX(${progress / 100})`,
                }}
              />
            ) : (
              <div
                className="h-full w-1/2 rounded-full"
                style={{
                  backgroundColor: railAccent,
                  animation: `kejoraIndeterminateRail ${dur(1400)} cubic-bezier(0.45, 0, 0.55, 1) infinite`,
                }}
              />
            )}
          </div>

          <div
            className="w-full flex items-center justify-between text-xs tracking-wide"
            style={{ color: palette.subtext }}
          >
            <span className="truncate">{statusLabel || 'Memuat Kejora...'}</span>
            {progressMode === 'determinate' && (
              <span className="font-mono tabular-nums shrink-0 ml-3">{progress}%</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
