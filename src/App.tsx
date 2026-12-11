import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileCode2,
  Grid2x2,
  Maximize2,
  Monitor,
  Play,
  RotateCcw,
  Smartphone,
} from 'lucide-react';
import {
  BladeTextureMode,
  computeHorizontalTextureFrame,
  DEFAULT_TEXTURE_ADJUST,
  getTexturePreset,
  KEJORA_PALETTES,
  KEJORA_TEXTURES,
  KejoraLogo,
  LogoPalette,
  LogoTextureId,
  LogoTexturePreset,
  LogoVariant,
  TextureAdjust,
} from './components/KejoraLogo';
import {
  KejoraLoadingScreen,
  LoadingAnimationStyle,
  ProgressMode,
} from './components/KejoraLoadingScreen';
import {
  downloadPngFile,
  downloadSvgFile,
  downloadTextFile,
  generateAiAgentAnchorMarkdown,
  generateBrandAnchorJson,
  generateHtmlLoaderSnippet,
  generateReactLoaderSnippet,
} from './utils/exportCode';

const VARIANT_META: Array<{
  id: LogoVariant;
  title: string;
  usage: string;
  ratio: string;
  summary: string;
}> = [
  {
    id: 'primary',
    title: 'Logo Utama',
    usage: 'Hero & Splash',
    ratio: '3.4:1',
    summary:
      'Wordmark miring 14° dengan bilah aerodinamis penuh yang memanjang tajam ke bawah, selaras dengan referensi utama.',
  },
  {
    id: 'technologies',
    title: 'Kejora Technologies',
    usage: 'Korporat & Portal',
    ratio: '3.3:1',
    summary:
      'Lockup resmi dengan sub-identitas teknologi vektor murni untuk presentasi, portal perusahaan, dan layar pembuka formal.',
  },
  {
    id: 'navbar',
    title: 'Header Ringkas',
    usage: 'Navbar & Footer',
    ratio: '4.0:1',
    summary:
      'Bilah atas berakhir sejajar garis dasar huruf tanpa ekor ke bawah agar proporsional di bilah navigasi web dan aplikasi.',
  },
  {
    id: 'stacked',
    title: 'Kejora Vertikal',
    usage: 'Login & Kartu',
    ratio: '1.3:1',
    summary:
      'Susunan terpusat memadukan Monogram K di atas wordmark KEJORA untuk halaman masuk, modal splash, dan profil sosial.',
  },
  {
    id: 'monogram',
    title: 'Monogram K',
    usage: 'Ikon & Favicon',
    ratio: '1:1',
    summary:
      'Tanda persegi ringkas memadukan huruf K dan bilah tajam untuk ikon aplikasi Android/iOS, favicon, dan loader kecil.',
  },
];

const ANIMATION_STYLES: Array<{
  id: LoadingAnimationStyle;
  label: string;
  detail: string;
}> = [
  {
    id: 'sweep',
    label: 'Sapuan Bilah',
    detail: 'Bilah atas melesat lalu menarik huruf Kejora masuk',
  },
  {
    id: 'trace',
    label: 'Garis Vektor',
    detail: 'Garis cetak biru presisi tergambar sebelum terisi penuh',
  },
  {
    id: 'stagger',
    label: 'Kinetik Huruf',
    detail: 'Tiap huruf terkunci berurutan lalu diselesaikan bilah',
  },
  {
    id: 'orbit',
    label: 'Kilau Kontinu',
    detail: 'Kilauan cahaya metalik melintas halus untuk muat berkelanjutan',
  },
];

const PROGRESS_MODES: Array<{ id: ProgressMode; label: string }> = [
  { id: 'determinate', label: 'Persentase' },
  { id: 'indeterminate', label: 'Berulang' },
  { id: 'minimal', label: 'Minimalis' },
];

const SPEEDS = [0.75, 1, 1.25, 1.5];

type CodeExportFormat = 'anchor-md' | 'anchor-json' | 'react' | 'html';

const HorizontalTextureStrip: React.FC<{
  texture: LogoTexturePreset;
  adjust?: TextureAdjust;
}> = ({ texture, adjust }) => {
  const { drawW, drawH, originX, originY } = computeHorizontalTextureFrame(
    texture,
    360,
    36,
    adjust
  );
  return (
    <svg
      viewBox="0 0 360 36"
      preserveAspectRatio="xMidYMid slice"
      className="w-full h-7 rounded-md block"
      aria-hidden="true"
    >
      <g
        transform={`translate(180, 18) rotate(${texture.rotation}) translate(${-originX}, ${-originY})`}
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
    </svg>
  );
};

export default function App() {
  const [variant, setVariant] = useState<LogoVariant>('primary');
  const [paletteId, setPaletteId] = useState<string>('obsidian');
  const [textureId, setTextureId] = useState<LogoTextureId>('strata-fajar');
  const [bladeTextureMode, setBladeTextureMode] = useState<BladeTextureMode>('curated');
  const [textureAdjust, setTextureAdjust] = useState<TextureAdjust>(DEFAULT_TEXTURE_ADJUST);
  const [heroTheme, setHeroTheme] = useState<'light' | 'dark'>('dark');
  const [textureShowcaseTheme, setTextureShowcaseTheme] = useState<'dark' | 'light'>('dark');
  const [showGrid, setShowGrid] = useState(false);
  const [showReference, setShowReference] = useState(false);
  const [refImgError, setRefImgError] = useState(false);

  const [animationStyle, setAnimationStyle] = useState<LoadingAnimationStyle>('sweep');
  const [progressMode, setProgressMode] = useState<ProgressMode>('determinate');
  const [statusLabel, setStatusLabel] = useState('Menyiapkan ruang kerja Kejora...');
  const [speed, setSpeed] = useState<number>(1);
  const [logoScale, setLogoScale] = useState<'sm' | 'md' | 'lg'>('md');
  const [deviceFrame, setDeviceFrame] = useState<'desktop' | 'mobile'>('desktop');
  const [replayKey, setReplayKey] = useState(1);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);

  const [exportWithBg, setExportWithBg] = useState(false);
  const [codeFormat, setCodeFormat] = useState<CodeExportFormat>('anchor-md');
  const [copiedCode, setCopiedCode] = useState(false);
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);

  const activePalette: LogoPalette = useMemo(
    () => KEJORA_PALETTES.find((p) => p.id === paletteId) ?? KEJORA_PALETTES[0],
    [paletteId]
  );

  const activeTexture: LogoTexturePreset | null = useMemo(
    () => getTexturePreset(textureId),
    [textureId]
  );

  // Close fullscreen preview on Escape
  useEffect(() => {
    if (!fullscreenOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFullscreenOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [fullscreenOpen]);

  const anchorMarkdown = useMemo(
    () =>
      generateAiAgentAnchorMarkdown({
        preferredVariant: variant,
        preferredPalette: activePalette,
        preferredAnimation: animationStyle,
        statusLabel,
        preferredTextureId: textureId,
        preferredBladeTextureMode: bladeTextureMode,
      }),
    [variant, activePalette, animationStyle, statusLabel, textureId, bladeTextureMode]
  );

  const anchorJson = useMemo(
    () =>
      generateBrandAnchorJson({
        preferredVariant: variant,
        preferredPalette: activePalette,
        preferredAnimation: animationStyle,
        statusLabel,
        preferredTextureId: textureId,
        preferredBladeTextureMode: bladeTextureMode,
      }),
    [variant, activePalette, animationStyle, statusLabel, textureId, bladeTextureMode]
  );

  const codeSnippet = useMemo(() => {
    if (codeFormat === 'anchor-md') return anchorMarkdown;
    if (codeFormat === 'anchor-json') return anchorJson;
    if (codeFormat === 'react') {
      return generateReactLoaderSnippet({
        variant,
        palette: activePalette,
        animationStyle,
        progressMode,
        statusLabel,
        textureId,
        bladeTextureMode,
        textureAdjust,
      });
    }
    return generateHtmlLoaderSnippet({
      variant,
      palette: activePalette,
      progressMode,
      statusLabel,
      textureId,
      bladeTextureMode,
      textureAdjust,
    });
  }, [
    codeFormat,
    anchorMarkdown,
    anchorJson,
    variant,
    activePalette,
    animationStyle,
    progressMode,
    statusLabel,
    textureId,
    bladeTextureMode,
    textureAdjust,
  ]);

  const triggerNotice = (msg: string) => {
    setDownloadNotice(msg);
    window.setTimeout(() => {
      setDownloadNotice((current) => (current === msg ? null : current));
    }, 2800);
  };

  const handleSelectTexture = (nextId: LogoTextureId) => {
    setTextureId(nextId);
    setTextureAdjust(DEFAULT_TEXTURE_ADJUST);
    setReplayKey((k) => k + 1);
  };

  const handleSelectBladeMode = (nextMode: BladeTextureMode) => {
    setBladeTextureMode(nextMode);
    setReplayKey((k) => k + 1);
  };

  const isAdjusted =
    textureAdjust.offsetX !== 0 ||
    textureAdjust.offsetY !== 0 ||
    textureAdjust.zoomScale !== 1;

  const handleDownloadSvg = async (
    targetVariant: LogoVariant = variant,
    targetPalette: LogoPalette = activePalette
  ) => {
    try {
      await downloadSvgFile({
        variant: targetVariant,
        palette: targetPalette,
        includeBackground: exportWithBg,
        textureId,
        bladeTextureMode,
        textureAdjust,
      });
      triggerNotice(
        activeTexture
          ? `File SVG tekstur ${activeTexture.name} (horizontal) berhasil diunduh.`
          : 'File vektor SVG berhasil diunduh.'
      );
    } catch {
      triggerNotice('Gagal membuat file SVG di peramban ini.');
    }
  };

  const handleDownloadPng = async (
    targetVariant: LogoVariant = variant,
    targetPalette: LogoPalette = activePalette,
    forceBg?: boolean
  ) => {
    try {
      await downloadPngFile({
        variant: targetVariant,
        palette: targetPalette,
        includeBackground: forceBg ?? exportWithBg,
        scale: 4,
        textureId,
        bladeTextureMode,
        textureAdjust,
      });
      triggerNotice('File PNG resolusi tinggi berhasil diunduh.');
    } catch {
      triggerNotice('Gagal membuat file PNG di peramban ini.');
    }
  };

  const handleDownloadAnchorMd = () => {
    downloadTextFile(anchorMarkdown, 'KEJORA_BRAND_ANCHOR.md', 'text/markdown;charset=utf-8');
    triggerNotice('File KEJORA_BRAND_ANCHOR.md siap di-feed ke AI Agent.');
  };

  const handleDownloadAnchorJson = () => {
    downloadTextFile(anchorJson, 'kejora-brand-anchor.json', 'application/json;charset=utf-8');
    triggerNotice('File kejora-brand-anchor.json berhasil diunduh.');
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(codeSnippet);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      triggerNotice('Tidak dapat menyalin otomatis. Pilih teks kode secara manual.');
    }
  };

  const triggerReplay = () => setReplayKey((k) => k + 1);

  const openFullscreen = () => {
    setReplayKey((k) => k + 1);
    setFullscreenOpen(true);
  };

  const heroWordmarkColor = heroTheme === 'light' ? '#09090B' : '#FFFFFF';
  const heroBladeColor = heroTheme === 'light' ? '#09090B' : '#3B82F6';
  const heroSubtextColor = heroTheme === 'light' ? '#52525B' : '#94A3B8';

  const heroPreviewWidth =
    variant === 'monogram'
      ? 'w-[164px]'
      : variant === 'stacked'
        ? 'w-[250px] sm:w-[270px]'
        : 'w-full max-w-[520px]';

  const showcasePreviewWidth =
    variant === 'monogram'
      ? 'w-[128px]'
      : variant === 'stacked'
        ? 'w-[196px]'
        : 'w-full max-w-[410px]';

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-zinc-950 flex flex-col">
      {/* Fullscreen Live Loading Screen Overlay */}
      {fullscreenOpen && (
        <KejoraLoadingScreen
          variant={variant}
          palette={activePalette}
          textureId={textureId}
          bladeTextureMode={bladeTextureMode}
          textureAdjust={textureAdjust}
          animationStyle={animationStyle}
          progressMode={progressMode}
          statusLabel={statusLabel}
          speed={speed}
          logoScale={logoScale}
          replayKey={replayKey}
          fullscreen
          onSkip={() => setFullscreenOpen(false)}
        />
      )}

      {/* Top Navigation — Strict 3-Zone Contract */}
      <header className="sticky top-0 z-30 bg-[#FAFAFA]/92 backdrop-blur-md border-b border-zinc-200">
        <div className="max-w-[1240px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#logo-utama"
            className="font-display text-lg font-bold tracking-tight text-zinc-950 whitespace-nowrap shrink-0"
          >
            Kejora
          </a>

          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-600"
          >
            <a
              href="#logo-utama"
              className="hover:text-zinc-950 transition-colors whitespace-nowrap shrink-0"
            >
              Logo Utama
            </a>
            <a
              href="#tekstur"
              className="hover:text-zinc-950 transition-colors whitespace-nowrap shrink-0"
            >
              Tekstur Horizontal
            </a>
            <a
              href="#loading-screen"
              className="hover:text-zinc-950 transition-colors whitespace-nowrap shrink-0"
            >
              Loading Screen
            </a>
            <a
              href="#varian"
              className="hover:text-zinc-950 transition-colors whitespace-nowrap shrink-0"
            >
              Varian Logo
            </a>
            <a
              href="#ekspor"
              className="hover:text-zinc-950 transition-colors whitespace-nowrap shrink-0"
            >
              Anchor &amp; Ekspor
            </a>
          </nav>

          <button
            type="button"
            onClick={openFullscreen}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-zinc-950 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <Play className="w-3.5 h-3.5" aria-hidden="true" />
            Pratinjau Penuh
          </button>
        </div>
      </header>

      <main className="flex-1">
        {/* SECTION 1: HERO & PRIMARY LOGO SHOWCASE */}
        <section id="logo-utama" className="max-w-[1240px] mx-auto px-6 pt-12 pb-16 lg:pt-16 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            {/* Left Editorial Column */}
            <div className="lg:col-span-5 flex flex-col justify-between">
              <div>
                <p className="text-xs font-medium text-zinc-500">
                  Brand Anchor · Teknologi &amp; Inovasi
                </p>
                <h1 className="mt-4 font-display text-4xl sm:text-5xl font-bold tracking-tight text-zinc-950 leading-[1.08] [text-wrap:balance]">
                  Logo utama Kejora dan layar loading aplikasi
                </h1>
                <p className="mt-5 text-[15px] leading-relaxed text-zinc-600 max-w-[46ch]">
                  Sumber acuan resmi identitas Kejora dengan 4 edisi tekstur karya horizontal,
                  pilihan bilah warna kurasi atau tekstur penuh, 5 varian lockup, dan paket AI
                  Agent Anchor siap pakai.
                </p>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a
                  href="#tekstur"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  Lihat 4 Style Tekstur
                </a>
                <button
                  type="button"
                  onClick={handleDownloadAnchorMd}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-zinc-900 bg-white border border-zinc-200 hover:border-zinc-400 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <FileCode2 className="w-4 h-4" aria-hidden="true" />
                  Unduh AI Anchor (.md)
                </button>
              </div>
            </div>

            {/* Right Dominant Logo Artboard */}
            <div className="lg:col-span-7 flex flex-col">
              <div
                className={`relative flex-1 min-h-[320px] sm:min-h-[360px] rounded-2xl border transition-colors duration-200 flex flex-col justify-between overflow-hidden ${
                  heroTheme === 'light'
                    ? 'bg-white border-zinc-200 text-zinc-900'
                    : 'bg-[#05070B] border-zinc-800 text-white'
                }`}
              >
                {/* Artboard Header Controls */}
                <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-current/10">
                  <span className="text-xs font-medium opacity-75 truncate">
                    {VARIANT_META.find((v) => v.id === variant)?.title} ·{' '}
                    {activeTexture
                      ? `${activeTexture.name} (${bladeTextureMode === 'curated' ? 'Bilah Kurasi' : 'Bilah Tekstur'})`
                      : 'Vektor Solid'}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setHeroTheme(heroTheme === 'light' ? 'dark' : 'light')}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        heroTheme === 'light'
                          ? 'bg-zinc-100 text-zinc-900 hover:bg-zinc-200'
                          : 'bg-white/10 text-white hover:bg-white/15'
                      }`}
                    >
                      {heroTheme === 'light' ? 'Latar Gelap' : 'Latar Putih'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowGrid((g) => !g)}
                      aria-pressed={showGrid}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        showGrid
                          ? 'bg-blue-600 text-white'
                          : heroTheme === 'light'
                            ? 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                            : 'bg-white/10 text-zinc-200 hover:bg-white/15'
                      }`}
                    >
                      <Grid2x2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Grid
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowReference((r) => !r)}
                      aria-pressed={showReference}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        showReference
                          ? 'bg-blue-600 text-white'
                          : heroTheme === 'light'
                            ? 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                            : 'bg-white/10 text-zinc-200 hover:bg-white/15'
                      }`}
                    >
                      Referensi
                    </button>
                  </div>
                </div>

                {/* Main SVG Canvas */}
                <div className="flex-1 flex items-center justify-center px-8 py-10 sm:px-14">
                  <div className={heroPreviewWidth}>
                    <KejoraLogo
                      variant={variant}
                      wordmarkColor={heroWordmarkColor}
                      bladeColor={heroBladeColor}
                      subtextColor={heroSubtextColor}
                      textureId={textureId}
                      bladeTextureMode={bladeTextureMode}
                      textureAdjust={textureAdjust}
                      isLightSurface={heroTheme === 'light'}
                      showGrid={showGrid}
                      ariaLabel="Pratinjau logo utama Kejora"
                    />
                  </div>
                </div>

                {/* Compact Quick Texture & Blade Switcher inside Artboard Footer */}
                <div
                  className={`px-5 py-3 border-t flex flex-wrap items-center justify-between gap-3 ${
                    heroTheme === 'light'
                      ? 'bg-zinc-50/80 border-zinc-200'
                      : 'bg-white/[0.03] border-white/10'
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleSelectTexture('none')}
                      className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors ${
                        textureId === 'none'
                          ? 'bg-blue-600 text-white'
                          : heroTheme === 'light'
                            ? 'text-zinc-600 hover:bg-zinc-200/80'
                            : 'text-zinc-300 hover:bg-white/10'
                      }`}
                    >
                      Polos
                    </button>
                    {KEJORA_TEXTURES.map((tex) => {
                      const active = textureId === tex.id;
                      return (
                        <button
                          key={tex.id}
                          type="button"
                          onClick={() => handleSelectTexture(tex.id)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors ${
                            active
                              ? 'bg-blue-600 text-white'
                              : heroTheme === 'light'
                                ? 'text-zinc-700 hover:bg-zinc-200/80'
                                : 'text-zinc-200 hover:bg-white/10'
                          }`}
                        >
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{
                              backgroundColor:
                                heroTheme === 'light' ? tex.bladeLight : tex.bladeDark,
                            }}
                            aria-hidden="true"
                          />
                          {tex.shortName}
                        </button>
                      );
                    })}
                  </div>

                  {activeTexture && (
                    <div
                      className={`inline-flex items-center p-0.5 rounded-md ${
                        heroTheme === 'light' ? 'bg-zinc-200/80' : 'bg-white/10'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectBladeMode('curated')}
                        className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                          bladeTextureMode === 'curated'
                            ? heroTheme === 'light'
                              ? 'bg-white text-zinc-950 shadow-xs'
                              : 'bg-white text-zinc-950'
                            : heroTheme === 'light'
                              ? 'text-zinc-600 hover:text-zinc-950'
                              : 'text-zinc-300 hover:text-white'
                        }`}
                      >
                        Bilah Kurasi
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectBladeMode('texture')}
                        className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                          bladeTextureMode === 'texture'
                            ? heroTheme === 'light'
                              ? 'bg-white text-zinc-950 shadow-xs'
                              : 'bg-white text-zinc-950'
                            : heroTheme === 'light'
                              ? 'text-zinc-600 hover:text-zinc-950'
                              : 'text-zinc-300 hover:text-white'
                        }`}
                      >
                        Bilah Tekstur
                      </button>
                    </div>
                  )}
                </div>

                {/* Optional Reference Comparison Strip */}
                {showReference && (
                  <div
                    className={`px-5 py-4 border-t flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
                      heroTheme === 'light'
                        ? 'bg-zinc-50 border-zinc-200'
                        : 'bg-white/[0.03] border-white/10'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-semibold">Referensi Gaya Anda</p>
                      <p className="text-xs opacity-65 mt-0.5">
                        Bilah atas meruncing dengan sudut tajam di sisi kanan dan huruf tebal miring.
                      </p>
                    </div>
                    <div className="w-44 h-12 rounded-md bg-white border border-zinc-200 p-1.5 flex items-center justify-center shrink-0 overflow-hidden">
                      {!refImgError ? (
                        <img
                          src="/assets/aistudio/image_41dede87.png"
                          alt="Gambar referensi gaya logo dengan garis bilah atas"
                          referrerPolicy="no-referrer"
                          onError={() => setRefImgError(true)}
                          className="max-h-full max-w-full object-contain"
                        />
                      ) : (
                        <span className="text-[11px] font-medium text-zinc-500">
                          Referensi Stark Style
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Full-Width Quantitative Specification Strip Below Split */}
          <div className="mt-12 pt-8 border-t border-zinc-200 grid grid-cols-2 lg:grid-cols-4 gap-8">
            <div>
              <p className="text-xs text-zinc-500">Edisi Tekstur Horizontal</p>
              <p className="mt-1 font-display text-2xl font-semibold text-zinc-950 tabular-nums">
                4 Style Karya (−90°)
              </p>
            </div>
            <div>
              <p className="text-xs text-zinc-500">Mode Bilah Tajam</p>
              <p className="mt-1 font-display text-2xl font-semibold text-zinc-950">
                Kurasi &amp; Tekstur
              </p>
            </div>
            <div>
              <p className="text-xs text-zinc-500">Varian &amp; Palet Layar</p>
              <p className="mt-1 font-display text-2xl font-semibold text-zinc-950 tabular-nums">
                5 Lockup · 9 Tema
              </p>
            </div>
            <div>
              <p className="text-xs text-zinc-500">Format AI Anchor</p>
              <p className="mt-1 font-display text-2xl font-semibold text-zinc-950">
                Markdown &amp; JSON
              </p>
            </div>
          </div>
        </section>

        {/* SECTION 2: 4 HORIZONTAL ARTWORK TEXTURE LOGO STYLES */}
        <section id="tekstur" className="border-t border-zinc-200 bg-white py-16 lg:py-24">
          <div className="max-w-[1240px] mx-auto px-6">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="max-w-2xl">
                <p className="text-xs font-medium text-zinc-500">
                  Kreasi Tekstur · Orientasi Horizontal (−90°)
                </p>
                <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-zinc-950 [text-wrap:balance]">
                  4 opsi style logo Kejora berlatar karya visual
                </h2>
                <p className="mt-3 text-[15px] text-zinc-600 leading-relaxed">
                  Keempat gambar diputar horizontal agar alur warna mengalir mengikuti lebar huruf{' '}
                  <span className="font-semibold text-zinc-900">KEJORA</span>. Pilih bilah tajam
                  berwarna kurasi atau samakan bilah dengan tekstur gambar, lalu klik kartu untuk
                  menerapkan ke loading screen dan ekspor.
                </p>
              </div>

              {/* Dual Blade Mode + Surface Controls */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <div className="inline-flex items-center p-1 bg-zinc-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => handleSelectBladeMode('curated')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      bladeTextureMode === 'curated'
                        ? 'bg-white text-zinc-950 shadow-xs font-semibold'
                        : 'text-zinc-600 hover:text-zinc-950'
                    }`}
                  >
                    Bilah Warna Kurasi
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectBladeMode('texture')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      bladeTextureMode === 'texture'
                        ? 'bg-white text-zinc-950 shadow-xs font-semibold'
                        : 'text-zinc-600 hover:text-zinc-950'
                    }`}
                  >
                    Bilah Tekstur Gambar
                  </button>
                </div>

                <div className="inline-flex items-center p-1 bg-zinc-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setTextureShowcaseTheme('dark')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      textureShowcaseTheme === 'dark'
                        ? 'bg-white text-zinc-950 shadow-xs font-semibold'
                        : 'text-zinc-600 hover:text-zinc-950'
                    }`}
                  >
                    Gelap
                  </button>
                  <button
                    type="button"
                    onClick={() => setTextureShowcaseTheme('light')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      textureShowcaseTheme === 'light'
                        ? 'bg-white text-zinc-950 shadow-xs font-semibold'
                        : 'text-zinc-600 hover:text-zinc-950'
                    }`}
                  >
                    Putih
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => handleSelectTexture('none')}
                  className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                    textureId === 'none'
                      ? 'border-blue-600 bg-blue-50/70 text-blue-950 font-semibold'
                      : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400'
                  }`}
                >
                  Mode Polos
                </button>
              </div>
            </div>

            {/* Live Position & Zoom Fine-Tuner for Active Texture */}
            {activeTexture && (
              <div className="mt-8 rounded-2xl border border-zinc-200 bg-[#FAFAFA] px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                <div className="shrink-0">
                  <p className="text-xs font-semibold text-zinc-950">
                    Posisi &amp; Zoom Gambar · {activeTexture.name}
                  </p>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Titik fokus otomatis dikunci pada area tercerah agar huruf KEJORA tetap terbaca tajam.
                  </p>
                </div>

                <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-4 items-center max-w-2xl">
                  <label className="block">
                    <div className="flex items-center justify-between text-[11px] text-zinc-600 mb-1">
                      <span>Geser Horizontal</span>
                      <span className="font-mono tabular-nums text-zinc-500">
                        {Math.round(textureAdjust.offsetX * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-0.35}
                      max={0.35}
                      step={0.01}
                      value={textureAdjust.offsetX}
                      onChange={(e) =>
                        setTextureAdjust((prev) => ({
                          ...prev,
                          offsetX: parseFloat(e.target.value),
                        }))
                      }
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                  </label>

                  <label className="block">
                    <div className="flex items-center justify-between text-[11px] text-zinc-600 mb-1">
                      <span>Geser Vertikal</span>
                      <span className="font-mono tabular-nums text-zinc-500">
                        {Math.round(textureAdjust.offsetY * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-0.35}
                      max={0.35}
                      step={0.01}
                      value={textureAdjust.offsetY}
                      onChange={(e) =>
                        setTextureAdjust((prev) => ({
                          ...prev,
                          offsetY: parseFloat(e.target.value),
                        }))
                      }
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                  </label>

                  <label className="block">
                    <div className="flex items-center justify-between text-[11px] text-zinc-600 mb-1">
                      <span>Zoom Area</span>
                      <span className="font-mono tabular-nums text-zinc-500">
                        {textureAdjust.zoomScale.toFixed(2)}×
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.75}
                      max={1.6}
                      step={0.05}
                      value={textureAdjust.zoomScale}
                      onChange={(e) =>
                        setTextureAdjust((prev) => ({
                          ...prev,
                          zoomScale: parseFloat(e.target.value),
                        }))
                      }
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                  </label>
                </div>

                <button
                  type="button"
                  disabled={!isAdjusted}
                  onClick={() => setTextureAdjust(DEFAULT_TEXTURE_ADJUST)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                    isAdjusted
                      ? 'border-zinc-300 bg-white text-zinc-900 hover:border-zinc-500'
                      : 'border-zinc-200 bg-zinc-100 text-zinc-400 cursor-not-allowed'
                  }`}
                >
                  Reset Optimal
                </button>
              </div>
            )}

            {/* 2×2 Gallery of the 4 Horizontal Textured Kejora Logo Styles */}
            <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
              {KEJORA_TEXTURES.map((tex, index) => {
                const isSelected = textureId === tex.id;
                const isLight = textureShowcaseTheme === 'light';
                const curatedHex = isLight ? tex.bladeLight : tex.bladeDark;
                const cardAdjust = isSelected ? textureAdjust : DEFAULT_TEXTURE_ADJUST;

                return (
                  <button
                    key={tex.id}
                    type="button"
                    onClick={() => handleSelectTexture(tex.id)}
                    className={`group text-left rounded-2xl border bg-[#FAFAFA] p-4 sm:p-5 flex flex-col justify-between transition-all ${
                      isSelected
                        ? 'border-blue-600 ring-1 ring-blue-600 bg-white'
                        : 'border-zinc-200 hover:border-zinc-400 bg-white'
                    }`}
                  >
                    {/* Large Textured Logo Stage */}
                    <div
                      className={`h-48 sm:h-56 rounded-xl px-6 sm:px-10 flex items-center justify-center transition-colors border ${
                        isLight
                          ? 'bg-white border-zinc-200/80'
                          : 'bg-[#05070B] border-zinc-900'
                      }`}
                    >
                      <div className={showcasePreviewWidth}>
                        <KejoraLogo
                          variant={variant}
                          wordmarkColor={isLight ? '#09090B' : '#FFFFFF'}
                          bladeColor={curatedHex}
                          subtextColor={isLight ? '#52525B' : '#94A3B8'}
                          textureId={tex.id}
                          bladeTextureMode={bladeTextureMode}
                          textureAdjust={cardAdjust}
                          isLightSurface={isLight}
                          ariaLabel={`Logo Kejora edisi tekstur ${tex.name}`}
                        />
                      </div>
                    </div>

                    {/* Metadata, Horizontal Artwork Strip & Blade Color Reasoning */}
                    <div className="mt-4">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-baseline gap-2.5 min-w-0">
                          <span className="font-mono text-xs text-zinc-400 tabular-nums">
                            0{index + 1}
                          </span>
                          <h3 className="font-display text-lg font-semibold text-zinc-950 truncate">
                            {tex.name}
                          </h3>
                        </div>
                        <span
                          className={`text-xs font-semibold shrink-0 ${
                            isSelected ? 'text-blue-600' : 'text-zinc-400 group-hover:text-zinc-700'
                          }`}
                        >
                          {isSelected ? 'Aktif' : 'Pilih Style'}
                        </span>
                      </div>

                      <p className="mt-0.5 text-xs text-zinc-500">{tex.tag}</p>

                      {/* Horizontal Rotated Source Artwork Preview Strip */}
                      <div className="mt-3">
                        <HorizontalTextureStrip texture={tex} adjust={cardAdjust} />
                      </div>

                      {/* Curated Blade Color Reasoning or Full-Texture Blade Description */}
                      <div className="mt-3 pt-3 border-t border-zinc-100">
                        {bladeTextureMode === 'curated' ? (
                          <div className="flex items-start gap-2.5">
                            <span
                              className="mt-0.5 w-3.5 h-3.5 rounded-sm border border-black/15 shrink-0"
                              style={{ backgroundColor: curatedHex }}
                              aria-hidden="true"
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-medium text-zinc-900">
                                Bilah {tex.bladeColorName} ·{' '}
                                <span className="font-mono text-[11px] text-zinc-500">
                                  {curatedHex}
                                </span>
                              </p>
                              <p className="mt-1 text-xs leading-relaxed text-zinc-600">
                                {tex.bladeRationale}
                              </p>
                            </div>
                          </div>
                        ) : (
                          <p className="text-xs leading-relaxed text-zinc-600">
                            <span className="font-medium text-zinc-900">Bilah Tekstur Penuh · </span>
                            Huruf KEJORA dan bilah tajam atas menyatu dalam satu kanvas karya
                            horizontal tanpa sambungan.
                          </p>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECTION 3: INTERACTIVE LOADING SCREEN STUDIO */}
        <section id="loading-screen" className="border-t border-zinc-200 bg-[#FAFAFA] py-16 lg:py-24">
          <div className="max-w-[1240px] mx-auto px-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div>
                <p className="text-xs font-medium text-zinc-500">
                  Studio Interaktif · Layar Splash Aplikasi
                </p>
                <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-zinc-950 [text-wrap:balance]">
                  Simulasi loading screen Kejora
                </h2>
              </div>

              {/* Viewport Toolbar */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center p-1 bg-zinc-200/70 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setDeviceFrame('desktop')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      deviceFrame === 'desktop'
                        ? 'bg-white text-zinc-950 shadow-xs'
                        : 'text-zinc-600 hover:text-zinc-950'
                    }`}
                  >
                    <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
                    Desktop
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeviceFrame('mobile')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      deviceFrame === 'mobile'
                        ? 'bg-white text-zinc-950 shadow-xs'
                        : 'text-zinc-600 hover:text-zinc-950'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
                    Ponsel
                  </button>
                </div>

                <button
                  type="button"
                  onClick={triggerReplay}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-zinc-900 bg-white border border-zinc-200 hover:border-zinc-400 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  Putar Ulang
                </button>

                <button
                  type="button"
                  onClick={openFullscreen}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Layar Penuh
                </button>
              </div>
            </div>

            <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              {/* Live Stage Viewport */}
              <div className="lg:col-span-8">
                <div className="rounded-2xl bg-zinc-200/70 border border-zinc-200 p-4 sm:p-6 flex items-center justify-center min-h-[480px] sm:min-h-[540px]">
                  <div
                    className={`transition-all duration-300 overflow-hidden shadow-lg border border-black/10 ${
                      deviceFrame === 'mobile'
                        ? 'w-[300px] sm:w-[320px] h-[560px] rounded-[34px] ring-4 ring-zinc-900/90'
                        : 'w-full h-[460px] sm:h-[500px] rounded-xl'
                    }`}
                  >
                    <KejoraLoadingScreen
                      variant={variant}
                      palette={activePalette}
                      textureId={textureId}
                      bladeTextureMode={bladeTextureMode}
                      textureAdjust={textureAdjust}
                      animationStyle={animationStyle}
                      progressMode={progressMode}
                      statusLabel={statusLabel}
                      speed={speed}
                      logoScale={deviceFrame === 'mobile' ? 'sm' : logoScale}
                      replayKey={replayKey}
                    />
                  </div>
                </div>
                <p className="mt-3 text-xs text-zinc-500">
                  Varian: {VARIANT_META.find((v) => v.id === variant)?.title} · Isi:{' '}
                  {activeTexture
                    ? `${activeTexture.name} (${bladeTextureMode === 'curated' ? 'Bilah Kurasi' : 'Bilah Tekstur'})`
                    : `Polos (${activePalette.name})`}{' '}
                  · Gaya: {ANIMATION_STYLES.find((a) => a.id === animationStyle)?.label} ·{' '}
                  <span className="font-mono tabular-nums">{speed}×</span>
                </p>
              </div>

              {/* Clean Customizer Controls */}
              <div className="lg:col-span-4 space-y-6">
                {/* Animation Style */}
                <div>
                  <h3 className="text-sm font-semibold text-zinc-950">Gaya Animasi</h3>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {ANIMATION_STYLES.map((style) => {
                      const active = animationStyle === style.id;
                      return (
                        <button
                          key={style.id}
                          type="button"
                          onClick={() => {
                            setAnimationStyle(style.id);
                            setReplayKey((k) => k + 1);
                          }}
                          className={`text-left px-3.5 py-2.5 rounded-lg border text-xs transition-colors ${
                            active
                              ? 'border-blue-600 bg-blue-50/70 text-blue-950 font-semibold'
                              : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400'
                          }`}
                        >
                          <div className="truncate">{style.label}</div>
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-2 text-xs text-zinc-500 leading-relaxed">
                    {ANIMATION_STYLES.find((a) => a.id === animationStyle)?.detail}
                  </p>
                </div>

                {/* Horizontal Artwork Texture & Blade Mode */}
                <div className="pt-5 border-t border-zinc-200">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-sm font-semibold text-zinc-950">Isi Tekstur &amp; Bilah</h3>
                    <span className="text-xs text-zinc-500">Horizontal</span>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleSelectTexture('none')}
                      className={`px-2.5 py-2 rounded-lg border text-xs font-medium transition-colors truncate ${
                        textureId === 'none'
                          ? 'border-blue-600 bg-blue-50/70 text-blue-950 font-semibold'
                          : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400'
                      }`}
                    >
                      Polos
                    </button>
                    {KEJORA_TEXTURES.map((tex) => {
                      const active = textureId === tex.id;
                      return (
                        <button
                          key={tex.id}
                          type="button"
                          onClick={() => handleSelectTexture(tex.id)}
                          className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border text-xs transition-colors min-w-0 ${
                            active
                              ? 'border-blue-600 bg-blue-50/70 text-blue-950 font-semibold'
                              : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400 font-medium'
                          }`}
                        >
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: tex.bladeDark }}
                            aria-hidden="true"
                          />
                          <span className="truncate">{tex.shortName}</span>
                        </button>
                      );
                    })}
                  </div>

                  {activeTexture && (
                    <div className="mt-2.5 grid grid-cols-2 gap-1 p-1 bg-zinc-200/70 rounded-lg">
                      <button
                        type="button"
                        onClick={() => handleSelectBladeMode('curated')}
                        className={`py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                          bladeTextureMode === 'curated'
                            ? 'bg-white text-zinc-950 shadow-xs font-semibold'
                            : 'text-zinc-600 hover:text-zinc-950'
                        }`}
                      >
                        Bilah Kurasi
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectBladeMode('texture')}
                        className={`py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                          bladeTextureMode === 'texture'
                            ? 'bg-white text-zinc-950 shadow-xs font-semibold'
                            : 'text-zinc-600 hover:text-zinc-950'
                        }`}
                      >
                        Bilah Tekstur
                      </button>
                    </div>
                  )}
                </div>

                {/* Color Palette — Compact 2-column grid for all 9 palettes */}
                <div className="pt-5 border-t border-zinc-200">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-sm font-semibold text-zinc-950">Palet Warna Layar</h3>
                    <span className="text-xs text-zinc-500 tabular-nums">
                      {KEJORA_PALETTES.length} tema
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {KEJORA_PALETTES.map((p) => {
                      const active = p.id === paletteId;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setPaletteId(p.id)}
                          className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg border text-left transition-colors min-w-0 ${
                            active
                              ? 'border-blue-600 bg-blue-50/70'
                              : 'border-zinc-200 bg-white hover:border-zinc-400'
                          }`}
                        >
                          <span
                            className="w-5 h-5 rounded-md border border-black/15 shrink-0 flex items-center justify-center"
                            style={{ backgroundColor: p.background }}
                            aria-hidden="true"
                          >
                            <span
                              className="w-2.5 h-1 rounded-xs"
                              style={{ backgroundColor: p.blade }}
                            />
                          </span>
                          <span
                            className={`text-xs truncate ${
                              active ? 'font-semibold text-blue-950' : 'font-medium text-zinc-800'
                            }`}
                          >
                            {p.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-2 text-xs text-zinc-500 leading-relaxed">
                    {activePalette.description}
                  </p>
                </div>

                {/* Progress Mode & Status Text */}
                <div className="pt-5 border-t border-zinc-200 space-y-4">
                  <div>
                    <h3 className="text-sm font-semibold text-zinc-950">Indikator Progres</h3>
                    <div className="mt-2.5 grid grid-cols-3 gap-1 p-1 bg-zinc-200/70 rounded-lg">
                      {PROGRESS_MODES.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            setProgressMode(m.id);
                            setReplayKey((k) => k + 1);
                          }}
                          className={`py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                            progressMode === m.id
                              ? 'bg-white text-zinc-950 shadow-xs'
                              : 'text-zinc-600 hover:text-zinc-950'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {progressMode !== 'minimal' && (
                    <div>
                      <label
                        htmlFor="kejora-status-input"
                        className="block text-xs font-medium text-zinc-700"
                      >
                        Teks Status Aplikasi
                      </label>
                      <input
                        id="kejora-status-input"
                        type="text"
                        value={statusLabel}
                        onChange={(e) => setStatusLabel(e.target.value)}
                        placeholder="Memuat aplikasi..."
                        maxLength={48}
                        className="mt-1.5 w-full px-3 py-2 text-xs text-zinc-950 bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-blue-600"
                      />
                    </div>
                  )}

                  {/* Speed & Scale */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <span className="block text-xs font-medium text-zinc-700">Kecepatan</span>
                      <div className="mt-1.5 grid grid-cols-4 gap-1 p-1 bg-zinc-200/70 rounded-lg">
                        {SPEEDS.map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => {
                              setSpeed(s);
                              setReplayKey((k) => k + 1);
                            }}
                            className={`py-1 text-[11px] font-mono tabular-nums rounded transition-colors ${
                              speed === s
                                ? 'bg-white text-zinc-950 font-semibold shadow-xs'
                                : 'text-zinc-600 hover:text-zinc-950'
                            }`}
                          >
                            {s}×
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className="block text-xs font-medium text-zinc-700">Ukuran Logo</span>
                      <div className="mt-1.5 grid grid-cols-3 gap-1 p-1 bg-zinc-200/70 rounded-lg">
                        {(
                          [
                            ['sm', 'S'],
                            ['md', 'M'],
                            ['lg', 'L'],
                          ] as const
                        ).map(([id, label]) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => setLogoScale(id)}
                            className={`py-1 text-[11px] font-medium rounded transition-colors ${
                              logoScale === id
                                ? 'bg-white text-zinc-950 font-semibold shadow-xs'
                                : 'text-zinc-600 hover:text-zinc-950'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 4: LOGO VARIANTS & LOCKUP SYSTEM */}
        <section id="varian" className="border-t border-zinc-200 bg-white py-16 lg:py-24">
          <div className="max-w-[1240px] mx-auto px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-zinc-500">
                Sistem Identitas · 5 Variasi Penggunaan
              </p>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-zinc-950 [text-wrap:balance]">
                Satu garis bilah untuk seluruh kebutuhan aplikasi
              </h2>
              <p className="mt-3 text-[15px] text-zinc-600 leading-relaxed">
                Dari layar splash utama, navbar aplikasi web yang ringkas, halaman login vertikal,
                hingga ikon aplikasi 1:1. Seluruh varian mengikuti style tekstur dan bilah yang aktif.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
              {VARIANT_META.map((item) => {
                const isSelected = variant === item.id;
                const previewSize =
                  item.id === 'monogram'
                    ? 'w-20'
                    : item.id === 'stacked'
                      ? 'w-28'
                      : 'w-full max-w-[195px]';

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setVariant(item.id);
                      setReplayKey((k) => k + 1);
                    }}
                    className={`group text-left rounded-2xl border bg-[#FAFAFA] p-4 flex flex-col justify-between transition-all ${
                      isSelected
                        ? 'border-blue-600 ring-1 ring-blue-600 bg-white'
                        : 'border-zinc-200 hover:border-zinc-400 bg-white'
                    }`}
                  >
                    <div>
                      <div
                        className="h-32 rounded-xl flex items-center justify-center px-4 transition-colors"
                        style={{ backgroundColor: activePalette.background }}
                      >
                        <div className={previewSize}>
                          <KejoraLogo
                            variant={item.id}
                            wordmarkColor={activePalette.wordmark}
                            bladeColor={activePalette.blade}
                            subtextColor={activePalette.subtext}
                            textureId={textureId}
                            bladeTextureMode={bladeTextureMode}
                            textureAdjust={textureAdjust}
                            isLightSurface={!activePalette.isDark}
                            ariaLabel={`Varian ${item.title}`}
                          />
                        </div>
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-2">
                        <h3 className="font-display text-[15px] font-semibold text-zinc-950 truncate">
                          {item.title}
                        </h3>
                        {isSelected && (
                          <span className="text-[11px] font-semibold text-blue-600 shrink-0">
                            Aktif
                          </span>
                        )}
                      </div>

                      <p className="mt-1 text-xs text-zinc-500">
                        {item.usage} · {item.ratio}
                      </p>
                      <p className="mt-2.5 text-xs leading-relaxed text-zinc-600">{item.summary}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECTION 5: AI AGENT BRAND ANCHOR & ASSET EXPORTS */}
        <section id="ekspor" className="border-t border-zinc-200 bg-[#FAFAFA] py-16 lg:py-24">
          <div className="max-w-[1240px] mx-auto px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
              {/* Left: AI Anchor Pack & Visual Exports */}
              <div className="lg:col-span-5">
                <p className="text-xs font-medium text-zinc-500">
                  AI Agent Brand Anchor · Aset Produksi
                </p>
                <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-zinc-950 [text-wrap:balance]">
                  Jadikan acuan resmi untuk AI Agent &amp; aplikasi Anda
                </h2>
                <p className="mt-3 text-[15px] text-zinc-600 leading-relaxed">
                  Lampirkan file{' '}
                  <span className="font-mono text-xs text-zinc-900">KEJORA_BRAND_ANCHOR.md</span>{' '}
                  atau{' '}
                  <span className="font-mono text-xs text-zinc-900">kejora-brand-anchor.json</span>{' '}
                  ke AI Agent agar seluruh path SVG, 4 edisi tekstur horizontal, warna bilah, dan
                  animasi loading Kejora direplikasi presisi.
                </p>

                {/* Primary AI Anchor Downloads */}
                <div className="mt-6 space-y-2.5">
                  <button
                    type="button"
                    onClick={handleDownloadAnchorMd}
                    className="w-full flex items-center justify-between px-4 py-3 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <FileCode2 className="w-4 h-4" aria-hidden="true" />
                      Unduh Spesifikasi AI Agent Anchor
                    </span>
                    <span className="text-xs font-mono opacity-85">.md</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadAnchorJson}
                    className="w-full flex items-center justify-between px-4 py-3 text-sm font-semibold text-white bg-zinc-950 hover:bg-zinc-800 rounded-lg transition-colors"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Download className="w-4 h-4" aria-hidden="true" />
                      Unduh Token Desain &amp; Path Vektor
                    </span>
                    <span className="text-xs font-mono opacity-75">.json</span>
                  </button>
                </div>

                {/* Background option toggle for SVG/PNG */}
                <div className="mt-6 flex items-center justify-between py-3.5 border-y border-zinc-200">
                  <div>
                    <p className="text-sm font-medium text-zinc-950">Sertakan Latar pada SVG/PNG</p>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      Matikan untuk hasil transparan saat ditempel ke desain lain
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={exportWithBg}
                    onClick={() => setExportWithBg((v) => !v)}
                    className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors ${
                      exportWithBg ? 'bg-blue-600' : 'bg-zinc-200'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform mt-0.5 ${
                        exportWithBg ? 'translate-x-5.5' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>

                {/* Visual Asset Downloads */}
                <div className="mt-5 space-y-2.5">
                  <button
                    type="button"
                    onClick={() => handleDownloadSvg(variant, activePalette)}
                    className="w-full flex items-center justify-between px-4 py-2.5 text-sm font-medium text-zinc-900 bg-white border border-zinc-200 hover:border-zinc-400 rounded-lg transition-colors"
                  >
                    <span className="inline-flex items-center gap-2.5 truncate">
                      <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">
                        Unduh SVG ({VARIANT_META.find((v) => v.id === variant)?.title}
                        {activeTexture ? ` · ${activeTexture.shortName}` : ''})
                      </span>
                    </span>
                    <span className="text-xs font-mono text-zinc-500 shrink-0">.svg</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDownloadPng(variant, activePalette)}
                    className="w-full flex items-center justify-between px-4 py-2.5 text-sm font-medium text-zinc-900 bg-white border border-zinc-200 hover:border-zinc-400 rounded-lg transition-colors"
                  >
                    <span className="inline-flex items-center gap-2.5 truncate">
                      <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">
                        Unduh PNG Resolusi Tinggi (4×
                        {activeTexture ? ` · ${activeTexture.shortName}` : ''})
                      </span>
                    </span>
                    <span className="text-xs font-mono text-zinc-500 shrink-0">.png</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDownloadPng('monogram', activePalette, true)}
                    className="w-full flex items-center justify-between px-4 py-2.5 text-sm font-medium text-zinc-900 bg-white border border-zinc-200 hover:border-zinc-400 rounded-lg transition-colors"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                      Unduh Ikon Aplikasi Monogram K (1024 px)
                    </span>
                    <span className="text-xs font-mono text-zinc-500 shrink-0">1:1 .png</span>
                  </button>
                </div>

                {downloadNotice && (
                  <p
                    role="status"
                    className="mt-4 text-xs font-medium text-blue-700 flex items-center gap-1.5"
                  >
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    {downloadNotice}
                  </p>
                )}
              </div>

              {/* Right: Copy-Ready Anchor Spec & Loading Screen Code */}
              <div className="lg:col-span-7">
                <div className="rounded-2xl border border-zinc-200 overflow-hidden bg-zinc-950 text-zinc-100">
                  <div className="px-4 py-3 border-b border-zinc-800 flex flex-wrap items-center justify-between gap-3">
                    <div className="inline-flex items-center p-0.5 bg-zinc-900 rounded-lg">
                      {(
                        [
                          ['anchor-md', 'AI Agent (.md)'],
                          ['anchor-json', 'Token (.json)'],
                          ['react', 'React (TSX)'],
                          ['html', 'HTML & CSS'],
                        ] as const
                      ).map(([id, label]) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setCodeFormat(id)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                            codeFormat === id
                              ? 'bg-zinc-800 text-white'
                              : 'text-zinc-400 hover:text-white'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={handleCopyCode}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md bg-white text-zinc-950 hover:bg-blue-600 hover:text-white transition-colors whitespace-nowrap shrink-0"
                    >
                      {copiedCode ? (
                        <>
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          Tersalin
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          Salin Isi
                        </>
                      )}
                    </button>
                  </div>

                  <pre className="p-5 text-xs leading-relaxed font-mono text-zinc-300 overflow-x-auto max-h-[470px]">
                    <code>{codeSnippet}</code>
                  </pre>
                </div>
                <p className="mt-3 text-xs text-zinc-500">
                  Mode <span className="font-medium text-zinc-700">AI Agent (.md)</span> memuat
                  aturan lengkap 5 varian, 4 edisi tekstur horizontal, pilihan bilah kurasi/tekstur,
                  seluruh path SVG kanonis, dan panduan animasi bebas kedip.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Minimal Footer */}
      <footer className="border-t border-zinc-200 bg-white">
        <div className="max-w-[1240px] mx-auto px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-zinc-500">
          <span>© {new Date().getFullYear()} Kejora · Brand Anchor &amp; Layar Loading</span>
          <div className="flex items-center gap-6">
            <a href="#logo-utama" className="hover:text-zinc-900 transition-colors">
              Logo Utama
            </a>
            <a href="#tekstur" className="hover:text-zinc-900 transition-colors">
              Tekstur
            </a>
            <a href="#loading-screen" className="hover:text-zinc-900 transition-colors">
              Simulasi
            </a>
            <a href="#ekspor" className="hover:text-zinc-900 transition-colors">
              AI Anchor
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
