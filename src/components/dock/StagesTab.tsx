import React, { useCallback, useMemo, useState } from 'react';
import {
  Flame,
  Layers,
  Lock,
  Palette,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Unlock,
} from 'lucide-react';
import {
  CachedAssetEntry,
  DEFAULT_STAGE_PROPERTIES,
  StageAdvancedConfig,
  StageAutoLuminousConfig,
  StageBackdrop,
  StageFloorPattern,
  StageFloorReflectionConfig,
  StageFloorShape,
  StageFloorType,
  StageParticleType,
  StageProperties,
} from '../../types';
import { translateMMDName } from '../../mmd/AutoTranslator';
import {
  ALL_STAGE_THEMES,
  DEFAULT_STAGE_ADVANCED_CONFIG,
  DEFAULT_STAGE_AUTO_LUMINOUS_CONFIG,
  DEFAULT_STAGE_FLOOR_REFLECTION_CONFIG,
  MODULAR_STAGE_VARIANTS,
} from '../../mmd/StageThemes';
import { SliderRow } from './SliderRow';

export interface ImportedStageMorphItem {
  name: string;
  typeLabel: string;
  weight: number;
}

export interface ImportedStageStatsInfo {
  total: number;
  autoLuminousCount: number;
  morphCount: number;
  source: string;
}

export interface StagesTabProps {
  sectionMode?: 'all' | 'builtin' | 'custom';
  config: StageAdvancedConfig;
  onChange: (next: StageAdvancedConfig) => void;
  locked: boolean;
  onToggleLock: () => void;
  importedStageName: string | null;
  importedStageVMDName: string | null;
  importedStageMorphs: ImportedStageMorphItem[];
  importedStageStats: ImportedStageStatsInfo | null;
  stageImportMode?: 'replace' | 'add';
  onStageImportModeChange?: (mode: 'replace' | 'add') => void;
  loadedStageEntries?: { cacheId: string; name: string; kind: 'glb' | 'obj' | 'pmx' | 'x' }[];
  cachedAssets?: CachedAssetEntry[];
  onLoadCachedAsset?: (entry: CachedAssetEntry) => void;
  onDeleteCachedAsset?: (id: string) => void;
  onUploadStageFiles: (files: FileList | File[]) => void;
  onClearStageProp: () => void;
  onUploadStageVMD: (files: FileList | File[]) => void;
  onClearStageVMD: () => void;
  onStageMorphChange: (name: string, weight: number) => void;
  onResetStageMorphs: () => void;
  stageShaderApplier: boolean;
  onToggleStageShaderApplier: () => void;
}

const KAWAII_STAGE_PRESETS: {
  id: StageBackdrop;
  label: string;
  desc: string;
  accent: string;
}[] = [
  { id: 'vanilla_normal', label: 'Love Neon', desc: 'Crimson ring & hearts', accent: '#ff2e74' },
  { id: 'sakura_dream', label: 'Sakura Neon', desc: 'Pink petals & mist', accent: '#ff66b2' },
  { id: 'butterfly_fairy', label: 'Fairy Butterfly', desc: 'Violet wings & aura', accent: '#c45eff' },
  { id: 'crystal_prism', label: 'Crystal Prism', desc: 'Ice bows & diamond', accent: '#4ee8ff' },
  { id: 'cyberpunk_arena', label: 'Cyber City 360°', desc: 'Neon skyline dome', accent: '#00f0ff' },
  { id: 'aurora_borealis', label: 'Aurora Night 360°', desc: 'Northern lights dome', accent: '#1affb2' },
  { id: 'sunset_idol', label: 'Sunset Idol 360°', desc: 'Amber & rose dusk', accent: '#ff8a3c' },
  { id: 'midnight_galaxy', label: 'Galaxy Nebula 360°', desc: 'Cosmic starfield', accent: '#8b6eff' },
  { id: 'idol_concert', label: 'Crimson Stage 360°', desc: 'Sweeping arena lasers', accent: '#ff1c55' },
  { id: 'nothing_at_all', label: 'Empty Stage', desc: 'Isolated transparent space', accent: '#94a3b8' },
];

const KAWAII_FLOOR_PATTERNS: { id: StageFloorPattern; label: string }[] = [
  { id: 'clean', label: 'Clean' },
  { id: 'grid', label: 'Grid' },
  { id: 'hearts', label: 'Hearts' },
  { id: 'stars', label: 'Stars' },
];

const FLOOR_SHAPES: { id: StageFloorShape; label: string }[] = [
  { id: 'square', label: 'Square (Petak)' },
  { id: 'triangle', label: 'Triangle (Segi Tiga)' },
  { id: 'circle', label: 'Circle (Bulat)' },
  { id: 'hexagon', label: 'Hexagon' },
  { id: 'octagon', label: 'Octagon' },
];

const FLOOR_TYPES: { id: StageFloorType; label: string }[] = [
  { id: 'office', label: 'Office Floor' },
  { id: 'mosaic', label: 'Mosaic (Lantai Mozek)' },
  { id: 'white', label: 'Pure White (Lantai Putih)' },
  { id: 'grid', label: 'Cyber Grid' },
  { id: 'mirror', label: 'Mirror PBR' },
];

const PARTICLE_CHOICES: { id: 'auto' | StageParticleType; label: string }[] = [
  { id: 'auto', label: 'Theme Auto' },
  { id: 'love', label: 'Love ♥' },
  { id: 'sakura', label: 'Sakura' },
  { id: 'ice', label: 'Ice' },
  { id: 'fire', label: 'Fire' },
  { id: 'star', label: 'Star' },
  { id: 'ember', label: 'Ember' },
  { id: 'bubble', label: 'Bubble' },
];

export const StagesTab: React.FC<StagesTabProps> = React.memo(
  ({
    sectionMode = 'all',
    config,
    onChange,
    locked,
    onToggleLock,
    importedStageName,
    importedStageVMDName,
    importedStageMorphs,
    importedStageStats,
    stageImportMode = 'replace',
    onStageImportModeChange,
    loadedStageEntries = [],
    cachedAssets = [],
    onLoadCachedAsset,
    onDeleteCachedAsset,
    onUploadStageFiles,
    onClearStageProp,
    onUploadStageVMD,
    onClearStageVMD,
    onStageMorphChange,
    onResetStageMorphs,
    stageShaderApplier,
    onToggleStageShaderApplier,
  }) => {
    const [themeSearch, setThemeSearch] = useState('');
    const [morphSearch, setMorphSearch] = useState('');
    const stageMode = config.stageMode ?? 'kawaii360';
    const modularVariant = config.modularVariant ?? 'classic_room';
    const kawaiiBackdrop = config.kawaiiBackdrop ?? 'vanilla_normal';
    const kawaiiFloorFog = config.kawaiiFloorFog ?? true;
    const stageProperties: StageProperties = config.kawaiiProperties ?? DEFAULT_STAGE_PROPERTIES;
    const stageAutoLuminous: StageAutoLuminousConfig =
      config.stageAutoLuminous ?? DEFAULT_STAGE_AUTO_LUMINOUS_CONFIG;
    const floorReflection: StageFloorReflectionConfig =
      config.floorReflection ?? DEFAULT_STAGE_FLOOR_REFLECTION_CONFIG;

    const currentTheme = ALL_STAGE_THEMES[config.themeIndex] || ALL_STAGE_THEMES[0];

    const filteredThemes = useMemo(() => {
      const q = themeSearch.trim().toLowerCase();
      return ALL_STAGE_THEMES.map((th, idx) => ({ th, idx })).filter(({ th }) => {
        if (!q) return true;
        return (
          th.name.toLowerCase().includes(q) ||
          th.particleType.toLowerCase().includes(q) ||
          String(th.themeId).includes(q)
        );
      });
    }, [themeSearch]);

    const filteredStageMorphs = useMemo(() => {
      const q = morphSearch.trim().toLowerCase();
      if (!q) return importedStageMorphs;
      return importedStageMorphs.filter(
        (m) => m.name.toLowerCase().includes(q) || m.typeLabel.toLowerCase().includes(q)
      );
    }, [importedStageMorphs, morphSearch]);

    const activePrimary = config.customColorsEnabled ? config.primaryColor : currentTheme.primaryColor;
    const activeSecondary = config.customColorsEnabled ? config.secondaryColor : currentTheme.secondaryColor;
    const showBuiltin = sectionMode !== 'custom';
    const showCustom = sectionMode !== 'builtin';

    const stageHistory = useMemo(
      () => cachedAssets.filter((item) => item.kind === 'stage'),
      [cachedAssets]
    );
    const stageVmdHistory = useMemo(
      () => cachedAssets.filter((item) => item.kind === 'stage_vmd'),
      [cachedAssets]
    );

    const updateKawaiiProp = useCallback(
      <K extends keyof StageProperties>(key: K, value: StageProperties[K]) => {
        onChange({
          ...config,
          stageMode: 'kawaii360',
          kawaiiProperties: {
            ...stageProperties,
            [key]: value,
          },
        });
      },
      [config, onChange, stageProperties]
    );

    const updateAutoLuminous = useCallback(
      <K extends keyof StageAutoLuminousConfig>(key: K, value: StageAutoLuminousConfig[K]) => {
        onChange({
          ...config,
          stageAutoLuminous: {
            ...stageAutoLuminous,
            [key]: value,
          },
        });
      },
      [config, onChange, stageAutoLuminous]
    );

    const handleResetAutoLuminous = useCallback(() => {
      onChange({
        ...config,
        stageAutoLuminous: { ...DEFAULT_STAGE_AUTO_LUMINOUS_CONFIG },
      });
    }, [config, onChange]);

    const updateFloorReflection = useCallback(
      <K extends keyof StageFloorReflectionConfig>(key: K, value: StageFloorReflectionConfig[K]) => {
        onChange({
          ...config,
          floorReflection: {
            ...floorReflection,
            [key]: value,
          },
        });
      },
      [config, onChange, floorReflection]
    );

    const handleResetFloorReflection = useCallback(() => {
      onChange({
        ...config,
        floorReflection: { ...DEFAULT_STAGE_FLOOR_REFLECTION_CONFIG },
      });
    }, [config, onChange]);

    const handleResetStage = useCallback(() => {
      if (stageMode === 'kawaii360') {
        onChange({
          ...config,
          stageMode: 'kawaii360',
          kawaiiBackdrop: 'vanilla_normal',
          kawaiiFloorFog: true,
          kawaiiProperties: { ...DEFAULT_STAGE_PROPERTIES },
        });
      } else {
        onChange({
          ...DEFAULT_STAGE_ADVANCED_CONFIG,
          stageMode: 'modular',
          modularVariant: 'classic_room',
          kawaiiBackdrop,
          kawaiiFloorFog,
          kawaiiProperties: stageProperties,
        });
      }
    }, [config, kawaiiBackdrop, kawaiiFloorFog, onChange, stageMode, stageProperties]);

    const handleResetCustomAll = useCallback(() => {
      onChange({
        ...config,
        stageAutoLuminous: { ...DEFAULT_STAGE_AUTO_LUMINOUS_CONFIG },
        floorReflection: { ...DEFAULT_STAGE_FLOOR_REFLECTION_CONFIG },
      });
    }, [config, onChange]);

    return (
      <div className="space-y-2 text-xs">
        <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-white/20">
          <div className="min-w-0">
            <h3 className="metallic-title-plate font-bold uppercase text-[10.5px]">
              {sectionMode === 'builtin'
                ? 'Built-in Stages'
                : sectionMode === 'custom'
                  ? 'Custom Stages'
                  : '360° Kawaii & Modular Stages'}
            </h3>
            <p className="text-[9.5px] neon-ui/75 mt-1">
              {sectionMode === 'custom'
                ? 'Import PC MMD stages (.pmx/.x/.glb/.zip), Stage VMD/Light, AutoLuminous & Mirror Floor'
                : stageMode === 'kawaii360'
                  ? '360° panoramic sky domes, neon street lamps, flame groove & glowing floor fog'
                  : '5 modular 3D architectures, mirror floor, rising twinkle particles & 100 themes'}
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={sectionMode === 'custom' ? handleResetCustomAll : handleResetStage}
              className="min-h-[22px] px-1.5 rounded bg-[#0d1016] border border-white/40 neon-ui text-[9.5px] font-semibold flex items-center gap-0.5"
              title="Reset stage settings to default"
            >
              <RotateCcw className="w-2.5 h-2.5" /> Reset
            </button>
            <button
              onClick={onToggleLock}
              className={`min-h-[22px] px-2 rounded text-[10px] font-semibold border flex items-center gap-1 ${
                locked ? 'border-white/35 bg-[#0d1016] neon-ui' : 'border-white bg-zinc-800/85 neon-cyan'
              }`}
            >
              {locked ? <Lock className="w-2.5 h-2.5" /> : <Unlock className="w-2.5 h-2.5" />}
              <span>{locked ? 'Locked' : 'Unlocked'}</span>
            </button>
          </div>
        </div>

        {/* Mode Switcher: 360° Kawaii Stages vs Modular Studio (100 Themes) */}
        {showBuiltin && (
          <>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => onChange({ ...config, stageMode: 'kawaii360' })}
                className={`min-h-[28px] px-2 rounded-lg text-[10.5px] font-bold border transition-colors ${
                  stageMode === 'kawaii360'
                    ? 'border-white bg-zinc-800/90 neon-cyan'
                    : 'border-white/20 bg-[#0a0c10] neon-ui opacity-70'
                }`}
              >
                360° Kawaii Stages
              </button>
              <button
                onClick={() => onChange({ ...config, stageMode: 'modular' })}
                className={`min-h-[28px] px-2 rounded-lg text-[10.5px] font-bold border transition-colors ${
                  stageMode === 'modular'
                    ? 'border-white bg-zinc-800/90 neon-cyan'
                    : 'border-white/20 bg-[#0a0c10] neon-ui opacity-70'
                }`}
              >
                Modular Studio (100)
              </button>
            </div>

            {stageMode === 'kawaii360' ? (
              <div className="space-y-2">
                {/* 10 Kawaii 360° Stage Presets */}
                <div className="space-y-1.5 bg-[#090b0f]/80 p-2 rounded-lg border border-white/25">
                  <div className="flex items-center justify-between">
                <span className="metallic-title-plate text-[10px] font-bold">
                  <Sparkles className="w-3 h-3" /> 360° Stage Themes
                </span>
                <span className="text-[9px] neon-ui/65">Phone Optimized</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {KAWAII_STAGE_PRESETS.map((preset) => {
                  const selected = kawaiiBackdrop === preset.id;
                  return (
                    <button
                      key={preset.id}
                      onClick={() =>
                        onChange({
                          ...config,
                          stageMode: 'kawaii360',
                          kawaiiBackdrop: preset.id,
                        })
                      }
                      className={`px-2 py-1.5 rounded-lg border text-left transition-colors ${
                        selected
                          ? 'border-white bg-zinc-800/85'
                          : 'border-white/20 bg-[#0d1016] opacity-85 hover:opacity-100'
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/35"
                          style={{
                            backgroundColor: preset.accent,
                          }}
                        />
                        <span className={`text-[10.5px] font-bold truncate ${selected ? 'neon-cyan' : 'neon-ui'}`}>
                          {preset.label}
                        </span>
                      </div>
                      <div className="text-[9px] neon-ui/65 truncate pl-4">{preset.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {kawaiiBackdrop !== 'nothing_at_all' && (
              <>
                {/* Props, Floor Fog, Custom Neon Tint & Floor Pattern */}
                <div className="space-y-2 bg-[#090b0f]/80 p-2 rounded-lg border border-white/25">
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      onClick={() => updateKawaiiProp('propsVisible', !stageProperties.propsVisible)}
                      className={`min-h-[24px] px-2 rounded text-[10px] font-semibold border ${
                        stageProperties.propsVisible
                          ? 'border-white bg-zinc-800/85 neon-cyan'
                          : 'border-white/20 bg-[#0d1016] neon-ui opacity-65'
                      }`}
                    >
                      Lamps &amp; Benches: {stageProperties.propsVisible ? 'ON' : 'OFF'}
                    </button>
                    <button
                      onClick={() =>
                        onChange({
                          ...config,
                          stageMode: 'kawaii360',
                          kawaiiFloorFog: !kawaiiFloorFog,
                        })
                      }
                      className={`min-h-[24px] px-2 rounded text-[10px] font-semibold border ${
                        kawaiiFloorFog
                          ? 'border-white bg-zinc-800/85 neon-cyan'
                          : 'border-white/20 bg-[#0d1016] neon-ui opacity-65'
                      }`}
                    >
                      Floor Fog: {kawaiiFloorFog ? 'ON' : 'OFF'}
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <button
                      onClick={() => updateKawaiiProp('customTintEnabled', !stageProperties.customTintEnabled)}
                      className={`flex-1 min-h-[24px] px-2 rounded text-[10px] font-semibold border flex items-center justify-center gap-1 ${
                        stageProperties.customTintEnabled
                          ? 'border-white bg-zinc-800/85 neon-cyan'
                          : 'border-white/25 bg-[#0d1016] neon-ui opacity-75'
                      }`}
                    >
                      <Palette className="w-3 h-3" />
                      <span>Custom Stage Tint: {stageProperties.customTintEnabled ? 'ON' : 'OFF'}</span>
                    </button>
                    {stageProperties.customTintEnabled && (
                      <label className="flex items-center gap-1.5 px-2 py-0.5 rounded border border-white/40 bg-[#0d1016] cursor-pointer">
                        <span className="text-[9.5px] neon-cyan font-mono">{stageProperties.customNeonColor}</span>
                        <input
                          type="color"
                          value={stageProperties.customNeonColor}
                          onChange={(e) => updateKawaiiProp('customNeonColor', e.target.value)}
                          className="w-5 h-4 p-0 border-0 bg-transparent cursor-pointer"
                        />
                      </label>
                    )}
                  </div>

                  <div>
                    <div className="text-[9.5px] neon-ui/80 mb-1">Floor Surface Pattern</div>
                    <div className="grid grid-cols-4 gap-1">
                      {KAWAII_FLOOR_PATTERNS.map((fp) => (
                        <button
                          key={fp.id}
                          onClick={() => updateKawaiiProp('floorPattern', fp.id)}
                          className={`min-h-[22px] rounded text-[9.5px] font-semibold border ${
                            stageProperties.floorPattern === fp.id
                              ? 'border-white bg-zinc-800/85 neon-cyan'
                              : 'border-white/20 bg-[#0d1016] neon-ui opacity-70'
                          }`}
                        >
                          {fp.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 11 GPU Stage Environment Sliders */}
                <div className="space-y-1.5 bg-[#090b0f]/80 p-2 rounded-lg border border-white/25">
                  <div className="metallic-title-plate text-[10px] font-bold">Stage Atmosphere &amp; Sky Dome</div>
                  <div className={`flex flex-col gap-1.5 ${locked ? 'pointer-events-none opacity-75' : ''}`}>
                    <SliderRow
                      label="Floating Hearts / Petals"
                      description="Density of rising GPU neon particles circling dancer & stage."
                      value={stageProperties.particleDensity}
                      defaultValue={DEFAULT_STAGE_PROPERTIES.particleDensity}
                      min={0}
                      max={1}
                      step={0.05}
                      unit="x"
                      rose
                      locked={locked}
                      onChange={(v) => updateKawaiiProp('particleDensity', v)}
                    />
                    <SliderRow
                      label="Particle Float Speed"
                      description="Rise & spiral swirl velocity of glowing stage icons."
                      value={stageProperties.particleSpeed}
                      defaultValue={DEFAULT_STAGE_PROPERTIES.particleSpeed}
                      min={0.1}
                      max={2.5}
                      step={0.05}
                      unit="x"
                      locked={locked}
                      onChange={(v) => updateKawaiiProp('particleSpeed', v)}
                    />
                    <SliderRow
                      label="Particle Size"
                      description="Scale of floating hearts, cherry petals, butterflies & stars."
                      value={stageProperties.particleSize}
                      defaultValue={DEFAULT_STAGE_PROPERTIES.particleSize}
                      min={0.4}
                      max={2.4}
                      step={0.05}
                      unit="x"
                      locked={locked}
                      onChange={(v) => updateKawaiiProp('particleSize', v)}
                    />
                    <SliderRow
                      label="Neon Glow Intensity"
                      description="Brightness of neon rings, lamp outlines & floor halo bloom."
                      value={stageProperties.neonGlow}
                      defaultValue={DEFAULT_STAGE_PROPERTIES.neonGlow}
                      min={0}
                      max={2.0}
                      step={0.05}
                      unit="x"
                      rose
                      locked={locked}
                      onChange={(v) => updateKawaiiProp('neonGlow', v)}
                    />
                    <SliderRow
                      label="Spotlight Beams"
                      description="Intensity of volumetric concert lamp beams & floor pools."
                      value={stageProperties.spotlightIntensity}
                      defaultValue={DEFAULT_STAGE_PROPERTIES.spotlightIntensity}
                      min={0}
                      max={2.0}
                      step={0.05}
                      unit="x"
                      locked={locked}
                      onChange={(v) => updateKawaiiProp('spotlightIntensity', v)}
                    />
                    <SliderRow
                      label="Outer Floor Brightness"
                      description="Ambient bounce illumination across the outer stage floor."
                      value={stageProperties.floorAmbient}
                      defaultValue={DEFAULT_STAGE_PROPERTIES.floorAmbient}
                      min={0.02}
                      max={0.60}
                      step={0.02}
                      unit="x"
                      locked={locked}
                      onChange={(v) => updateKawaiiProp('floorAmbient', v)}
                    />
                    <SliderRow
                      label="Floor Fog Density"
                      description="Soft ground mist drifting inside spotlight cones."
                      value={stageProperties.fogDensity}
                      defaultValue={DEFAULT_STAGE_PROPERTIES.fogDensity}
                      min={0}
                      max={1.5}
                      step={0.05}
                      unit="x"
                      locked={locked}
                      onChange={(v) => updateKawaiiProp('fogDensity', v)}
                    />
                    <SliderRow
                      label="Floor Fog Speed"
                      description="Swirl flow velocity of ground mist across the stage floor."
                      value={stageProperties.fogSpeed}
                      defaultValue={DEFAULT_STAGE_PROPERTIES.fogSpeed}
                      min={0}
                      max={2.5}
                      step={0.05}
                      unit="x"
                      locked={locked}
                      onChange={(v) => updateKawaiiProp('fogSpeed', v)}
                    />
                    <SliderRow
                      label="360° Sky Brightness"
                      description="Luminance of panoramic 360° skyline, aurora or nebula dome."
                      value={stageProperties.skyBrightness}
                      defaultValue={DEFAULT_STAGE_PROPERTIES.skyBrightness}
                      min={0}
                      max={2.0}
                      step={0.05}
                      unit="x"
                      locked={locked}
                      onChange={(v) => updateKawaiiProp('skyBrightness', v)}
                    />
                    <SliderRow
                      label="360° Sky Drift Speed"
                      description="Panoramic horizon slow rotation velocity."
                      value={stageProperties.skyRotationSpeed}
                      defaultValue={DEFAULT_STAGE_PROPERTIES.skyRotationSpeed}
                      min={0}
                      max={2.0}
                      step={0.05}
                      unit="x"
                      locked={locked}
                      onChange={(v) => updateKawaiiProp('skyRotationSpeed', v)}
                    />
                    <SliderRow
                      label="Stage Platform Size"
                      description="Scales stage floor, perimeter lamps & neon benches."
                      value={stageProperties.stageScale}
                      defaultValue={DEFAULT_STAGE_PROPERTIES.stageScale}
                      min={0.75}
                      max={1.35}
                      step={0.05}
                      unit="x"
                      locked={locked}
                      onChange={(v) => updateKawaiiProp('stageScale', v)}
                    />
                  </div>
                </div>

                {/* Outline Groove Lights & Localized Fire Bloom */}
                <div className="space-y-2 bg-[#090b0f]/80 p-2 rounded-lg border border-white/25">
                  <div className="flex items-center justify-between gap-2">
                    <span className="metallic-title-plate text-[10px] font-bold">
                      <Flame className="w-3 h-3" /> Outline Groove &amp; Fire Bloom
                    </span>
                    <button
                      onClick={() => updateKawaiiProp('outlineGrooveEnabled', !stageProperties.outlineGrooveEnabled)}
                      className={`min-h-[22px] px-2 rounded text-[9.5px] font-semibold border ${
                        stageProperties.outlineGrooveEnabled
                          ? 'border-white bg-zinc-800/85 neon-cyan'
                          : 'border-white/20 bg-[#0d1016] neon-ui opacity-65'
                      }`}
                    >
                      {stageProperties.outlineGrooveEnabled ? 'ON' : 'OFF'}
                    </button>
                  </div>

                  <div
                    className={`flex flex-col gap-1.5 ${
                      locked || !stageProperties.outlineGrooveEnabled ? 'pointer-events-none opacity-65' : ''
                    }`}
                  >
                    <SliderRow
                      label="Groove Travel Speed"
                      description="Velocity of neon fire streams & comet orbs tracing stage outlines."
                      value={stageProperties.outlineGrooveSpeed}
                      defaultValue={DEFAULT_STAGE_PROPERTIES.outlineGrooveSpeed}
                      min={0}
                      max={3.0}
                      step={0.05}
                      unit="x"
                      rose
                      locked={locked || !stageProperties.outlineGrooveEnabled}
                      onChange={(v) => updateKawaiiProp('outlineGrooveSpeed', v)}
                    />
                    <SliderRow
                      label="Outline Fire Bloom"
                      description="Localized neon fire aura hugging stage rings, lamps & benches."
                      value={stageProperties.outlineGrooveBloom}
                      defaultValue={DEFAULT_STAGE_PROPERTIES.outlineGrooveBloom}
                      min={0}
                      max={2.5}
                      step={0.05}
                      unit="x"
                      rose
                      locked={locked || !stageProperties.outlineGrooveEnabled}
                      onChange={(v) => updateKawaiiProp('outlineGrooveBloom', v)}
                    />
                    <SliderRow
                      label="Grooving Orbs Density"
                      description="Active luminous comet orbs chasing along each neon outline."
                      value={stageProperties.outlineGrooveDensity}
                      defaultValue={DEFAULT_STAGE_PROPERTIES.outlineGrooveDensity}
                      min={0.1}
                      max={1.5}
                      step={0.05}
                      unit="x"
                      locked={locked || !stageProperties.outlineGrooveEnabled}
                      onChange={(v) => updateKawaiiProp('outlineGrooveDensity', v)}
                    />
                    <SliderRow
                      label="Flame & Orb Size"
                      description="Scale of grooving comet orbs & fiery outline ribbon width."
                      value={stageProperties.outlineGrooveSize}
                      defaultValue={DEFAULT_STAGE_PROPERTIES.outlineGrooveSize}
                      min={0.4}
                      max={2.2}
                      step={0.05}
                      unit="x"
                      locked={locked || !stageProperties.outlineGrooveEnabled}
                      onChange={(v) => updateKawaiiProp('outlineGrooveSize', v)}
                    />
                    <SliderRow
                      label="Fire vs Theme Color"
                      description="Blend between incandescent plasma fire and stage neon hue."
                      value={stageProperties.outlineGrooveFireMix}
                      defaultValue={DEFAULT_STAGE_PROPERTIES.outlineGrooveFireMix}
                      min={0}
                      max={1.0}
                      step={0.05}
                      unit="x"
                      rose
                      locked={locked || !stageProperties.outlineGrooveEnabled}
                      onChange={(v) => updateKawaiiProp('outlineGrooveFireMix', v)}
                    />
                  </div>
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            {/* NEW: 5-Option Modular 3D Stage Architecture Selector (Classic + 4 Alt 3D Modular Stages) */}
            <div className="space-y-1.5 bg-[#090b0f]/80 p-2 rounded-lg border border-white/30">
              <div className="flex items-center justify-between gap-1">
                <span className="metallic-title-plate text-[10px] font-bold">
                  Modular 3D Architecture (1 + 4 Alts)
                </span>
                <span className="text-[9px] neon-ui/65">Uses your room sliders</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {MODULAR_STAGE_VARIANTS.map((v) => {
                  const selected = modularVariant === v.id;
                  return (
                    <button
                      key={v.id}
                      onClick={() => onChange({ ...config, stageMode: 'modular', modularVariant: v.id })}
                      className={`p-1.5 rounded-lg border text-left transition-colors ${
                        selected
                          ? 'border-white bg-zinc-800/90 neon-cyan'
                          : 'border-white/20 bg-[#0d1016] neon-ui opacity-80 hover:opacity-100'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] font-bold truncate">{v.label}</span>
                        <span
                          className={`text-[8.5px] px-1 rounded border font-mono-tabular ${
                            selected ? 'border-white/75 neon-cyan' : 'border-white/20 opacity-65'
                          }`}
                        >
                          {v.tag}
                        </span>
                      </div>
                      <div className="text-[8.5px] neon-ui/65 truncate mt-0.5">{v.summary}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Room Structure Toggles & Sizes */}
            <div className="space-y-2 bg-[#090b0f]/80 p-2 rounded-lg border border-white/25">
              <div className="metallic-title-plate text-[10px] font-bold">Room Structure &amp; Dimensions</div>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  onClick={() => onChange({ ...config, floorEnabled: !config.floorEnabled })}
                  className={`min-h-[24px] px-2 rounded text-[10px] font-semibold border ${
                    config.floorEnabled ? 'border-white bg-zinc-800/85 neon-cyan' : 'border-white/20 bg-[#0d1016] neon-ui opacity-65'
                  }`}
                >
                  Floor {config.floorEnabled ? 'ON' : 'OFF'}
                </button>
                <button
                  onClick={() => onChange({ ...config, wallEnabled: !config.wallEnabled })}
                  className={`min-h-[24px] px-2 rounded text-[10px] font-semibold border ${
                    config.wallEnabled ? 'border-white bg-zinc-800/85 neon-cyan' : 'border-white/20 bg-[#0d1016] neon-ui opacity-65'
                  }`}
                >
                  Walls {config.wallEnabled ? 'ON' : 'OFF'}
                </button>
                <button
                  onClick={() => onChange({ ...config, ceilingEnabled: !config.ceilingEnabled })}
                  className={`min-h-[24px] px-2 rounded text-[10px] font-semibold border ${
                    config.ceilingEnabled ? 'border-white bg-zinc-800/85 neon-cyan' : 'border-white/20 bg-[#0d1016] neon-ui opacity-65'
                  }`}
                >
                  Ceiling {config.ceilingEnabled ? 'ON' : 'OFF'}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <div>
                  <label className="text-[9.5px] neon-ui/80 block mb-1">Floor Shape (Bentuk)</label>
                  <select
                    value={config.floorShape}
                    onChange={(e) => onChange({ ...config, floorShape: e.target.value as StageFloorShape })}
                    className="w-full bg-[#090b0f] border border-white/35 rounded px-2 py-1 text-[10.5px] neon-cyan"
                  >
                    {FLOOR_SHAPES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[9.5px] neon-ui/80 block mb-1">Floor Material (Jenis)</label>
                  <select
                    value={config.floorType}
                    onChange={(e) => onChange({ ...config, floorType: e.target.value as StageFloorType })}
                    className="w-full bg-[#090b0f] border border-white/35 rounded px-2 py-1 text-[10.5px] neon-cyan"
                  >
                    {FLOOR_TYPES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className={`flex flex-col gap-1.5 ${locked ? 'pointer-events-none opacity-75' : ''}`}>
                <SliderRow
                  label="Stage Radius Size"
                  description="Metaphor: Like stretching a dance rug wider or smaller around your character."
                  value={config.floorSize}
                  defaultValue={DEFAULT_STAGE_ADVANCED_CONFIG.floorSize}
                  min={4}
                  max={18}
                  step={0.5}
                  unit="m"
                  locked={locked}
                  onChange={(v) => onChange({ ...config, floorSize: v })}
                />
                {config.wallEnabled && (
                  <>
                    <SliderRow
                      label="Wall Height"
                      description="Metaphor: Raises the studio backdrop walls taller toward the ceiling."
                      value={config.wallHeight}
                      defaultValue={DEFAULT_STAGE_ADVANCED_CONFIG.wallHeight}
                      min={2}
                      max={10}
                      step={0.5}
                      unit="m"
                      locked={locked}
                      onChange={(v) => onChange({ ...config, wallHeight: v })}
                    />
                    <SliderRow
                      label="Wall Opacity"
                      description="Metaphor: Turns walls from sheer frosted glass to solid studio panels."
                      value={config.wallOpacity}
                      defaultValue={DEFAULT_STAGE_ADVANCED_CONFIG.wallOpacity}
                      min={0.1}
                      max={1.0}
                      step={0.05}
                      locked={locked}
                      onChange={(v) => onChange({ ...config, wallOpacity: v })}
                    />
                  </>
                )}
                {config.ceilingEnabled && (
                  <>
                    <SliderRow
                      label="Ceiling Height"
                      description="Metaphor: Raises or lowers the overhead canopy ceiling height."
                      value={config.ceilingHeight}
                      defaultValue={DEFAULT_STAGE_ADVANCED_CONFIG.ceilingHeight}
                      min={2.5}
                      max={11}
                      step={0.5}
                      unit="m"
                      rose
                      locked={locked}
                      onChange={(v) => onChange({ ...config, ceilingHeight: v })}
                    />
                    <SliderRow
                      label="Ceiling Opacity"
                      description="Metaphor: Sets how see-through or solid the overhead canopy looks."
                      value={config.ceilingOpacity}
                      defaultValue={DEFAULT_STAGE_ADVANCED_CONFIG.ceilingOpacity}
                      min={0.1}
                      max={1.0}
                      step={0.05}
                      rose
                      locked={locked}
                      onChange={(v) => onChange({ ...config, ceilingOpacity: v })}
                    />
                  </>
                )}
              </div>
            </div>

            {/* Reflection, Neon Outlines & Slow Groovy Floor Fog */}
            <div className="space-y-2 bg-[#090b0f]/80 p-2 rounded-lg border border-white/25">
              <div className="metallic-title-plate text-[10px] font-bold">Mirror, Outlines &amp; Floor Fog</div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  onClick={() => onChange({ ...config, neonOutlines: !config.neonOutlines })}
                  className={`min-h-[24px] px-2 rounded text-[10px] font-semibold border ${
                    config.neonOutlines ? 'border-white bg-zinc-800/85 neon-cyan' : 'border-white/20 bg-[#0d1016] neon-ui opacity-65'
                  }`}
                >
                  Neon Outlines {config.neonOutlines ? 'ON' : 'OFF'}
                </button>
                <button
                  onClick={() => onChange({ ...config, grooveFog: !config.grooveFog })}
                  className={`min-h-[24px] px-2 rounded text-[10px] font-semibold border ${
                    config.grooveFog ? 'border-white bg-zinc-800/85 neon-cyan' : 'border-white/20 bg-[#0d1016] neon-ui opacity-65'
                  }`}
                >
                  Groovy Floor Fog {config.grooveFog ? 'ON' : 'OFF'}
                </button>
              </div>

              <div className={`flex flex-col gap-1.5 ${locked ? 'pointer-events-none opacity-75' : ''}`}>
                <SliderRow
                  label="Mirror Reflection Strength"
                  description="Metaphor: Like polishing marble — higher gives a clear mirror reflection of your dancer on the floor."
                  value={config.reflectiveReflection}
                  defaultValue={DEFAULT_STAGE_ADVANCED_CONFIG.reflectiveReflection}
                  min={0}
                  max={1}
                  step={0.05}
                  rose
                  locked={locked}
                  onChange={(v) => onChange({ ...config, reflectiveReflection: v })}
                />
                {config.neonOutlines && (
                  <SliderRow
                    label="Outline Neon Boost"
                    description="Metaphor: Like neon tube voltage — pulses brighter automatically whenever rising particles twinkle."
                    value={config.outlineIntensity}
                    defaultValue={DEFAULT_STAGE_ADVANCED_CONFIG.outlineIntensity}
                    min={0.2}
                    max={2.5}
                    step={0.05}
                    unit="x"
                    rose
                    locked={locked}
                    onChange={(v) => onChange({ ...config, outlineIntensity: v })}
                  />
                )}
                {config.grooveFog && (
                  <SliderRow
                    label="Floor Fog Haze Density"
                    description="Metaphor: Like slow-moving dry-ice mist drifting lazily across a concert floor."
                    value={config.fogDensity}
                    defaultValue={DEFAULT_STAGE_ADVANCED_CONFIG.fogDensity}
                    min={0.1}
                    max={2.2}
                    step={0.05}
                    locked={locked}
                    onChange={(v) => onChange({ ...config, fogDensity: v })}
                  />
                )}
              </div>
            </div>

            {/* 100 Stage Themes + Color Customization */}
            <div className="space-y-2 bg-[#090b0f]/80 p-2 rounded-lg border border-white/25">
              <div className="flex items-center justify-between gap-1">
                <span className="metallic-title-plate font-bold text-[10px]">Stage Themes (1 - 100)</span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() =>
                      onChange({
                        ...config,
                        themeIndex: (config.themeIndex + 99) % ALL_STAGE_THEMES.length,
                      })
                    }
                    className="min-h-[20px] px-1.5 rounded border border-white/30 bg-[#0d1016] neon-cyan text-[9.5px]"
                  >
                    Prev
                  </button>
                  <button
                    onClick={() =>
                      onChange({
                        ...config,
                        themeIndex: (config.themeIndex + 1) % ALL_STAGE_THEMES.length,
                      })
                    }
                    className="min-h-[20px] px-1.5 rounded border border-white/30 bg-[#0d1016] neon-cyan text-[9.5px]"
                  >
                    Next
                  </button>
                </div>
              </div>

              <div className="relative">
                <Search className="w-3 h-3 neon-ui absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none opacity-75" />
                <input
                  type="text"
                  value={themeSearch}
                  onChange={(e) => setThemeSearch(e.target.value)}
                  placeholder="Filter 100 themes (sakura, fire, ice, star, 42)..."
                  className="w-full pl-6 pr-2 py-1 rounded bg-[#090b0f] border border-white/30 text-[10px] neon-ui placeholder-zinc-400/70 focus:outline-none focus:border-white"
                />
              </div>

              <select
                value={config.themeIndex}
                onChange={(e) => onChange({ ...config, themeIndex: parseInt(e.target.value, 10) })}
                className="w-full bg-[#090b0f] border border-white/35 rounded px-2 py-1.5 text-[10.5px] neon-cyan"
              >
                {filteredThemes.map(({ th, idx }) => (
                  <option key={th.themeId} value={idx}>
                    #{th.name} · [{th.particleType.toUpperCase()}]
                  </option>
                ))}
              </select>

              <div className="flex items-center justify-between text-[9.5px] pt-0.5">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full inline-block border border-white/30" style={{ backgroundColor: activePrimary }} />
                  <span className="w-2.5 h-2.5 rounded-full inline-block border border-white/30" style={{ backgroundColor: activeSecondary }} />
                  <span className="neon-ui">Theme Particle: {currentTheme.particleType.toUpperCase()}</span>
                </span>
                <button
                  onClick={() => onChange({ ...config, customColorsEnabled: !config.customColorsEnabled })}
                  className={`min-h-[20px] px-2 rounded border text-[9.5px] font-semibold flex items-center gap-1 ${
                    config.customColorsEnabled ? 'border-white bg-zinc-800/85 neon-cyan' : 'border-white/25 bg-[#0d1016] neon-ui'
                  }`}
                >
                  <Palette className="w-2.5 h-2.5" />
                  <span>Custom {config.customColorsEnabled ? 'ON' : 'OFF'}</span>
                </button>
              </div>

              {config.customColorsEnabled && (
                <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-white/15">
                  {(
                    [
                      ['primaryColor', 'Primary Glow'],
                      ['secondaryColor', 'Secondary Glow'],
                      ['floorColor', 'Floor Tint'],
                      ['fogColor', 'Fog & Mist'],
                    ] as const
                  ).map(([field, label]) => (
                    <label
                      key={field}
                      className="flex items-center justify-between gap-1 px-1.5 py-1 rounded border border-white/25 bg-[#0d1016] cursor-pointer"
                    >
                      <span className="text-[9.5px] neon-ui">{label}</span>
                      <input
                        type="color"
                        value={config[field]}
                        onChange={(e) => onChange({ ...config, [field]: e.target.value })}
                        className="w-5 h-4 p-0 rounded border-0 bg-transparent cursor-pointer"
                      />
                    </label>
                  ))}
                </div>
              )}
            </div>

            {/* Twinkling Upward Particles */}
            <div className="space-y-2 bg-[#090b0f]/80 p-2 rounded-lg border border-white/25">
              <div className="metallic-title-plate text-[10px] font-bold">
                <Sparkles className="w-3 h-3" /> Rising Twinkle Particles
              </div>
              <div className="flex items-center gap-1 overflow-x-auto studio-hscroll">
                {PARTICLE_CHOICES.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => onChange({ ...config, particleTypeOverride: p.id })}
                    className={`shrink-0 min-h-[22px] px-2 rounded text-[9.5px] font-semibold border ${
                      config.particleTypeOverride === p.id
                        ? 'border-white bg-zinc-800/85 neon-cyan'
                        : 'border-white/20 bg-[#0d1016] neon-ui'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <div className={`flex flex-col gap-1.5 ${locked ? 'pointer-events-none opacity-75' : ''}`}>
                <SliderRow
                  label="Particle Size"
                  description="Metaphor: Like snowflake size — small fine sparkles vs bold floating petals."
                  value={config.particleSize}
                  defaultValue={DEFAULT_STAGE_ADVANCED_CONFIG.particleSize}
                  min={0.4}
                  max={2.4}
                  step={0.05}
                  unit="x"
                  locked={locked}
                  onChange={(v) => onChange({ ...config, particleSize: v })}
                />
                <SliderRow
                  label="Rise Speed"
                  description="Metaphor: Like hot-air lanterns drifting upward slowly vs brisk fireplace sparks."
                  value={config.particleSpeed}
                  defaultValue={DEFAULT_STAGE_ADVANCED_CONFIG.particleSpeed}
                  min={0.2}
                  max={2.5}
                  step={0.05}
                  unit="x"
                  locked={locked}
                  onChange={(v) => onChange({ ...config, particleSpeed: v })}
                />
                <SliderRow
                  label="Twinkle Glow Boost"
                  description="Metaphor: Like firefly flashes — brightest moments also intensify nearby neon floor outlines."
                  value={config.particleGlow}
                  defaultValue={DEFAULT_STAGE_ADVANCED_CONFIG.particleGlow}
                  min={0.3}
                  max={2.5}
                  step={0.05}
                  unit="x"
                  rose
                  locked={locked}
                  onChange={(v) => onChange({ ...config, particleGlow: v })}
                />
                <SliderRow
                  label="Particle Count"
                  description="Metaphor: How many fireflies fill the stage air at once (zero-lag instanced batch)."
                  value={config.particleCount}
                  defaultValue={DEFAULT_STAGE_ADVANCED_CONFIG.particleCount}
                  min={0}
                  max={240}
                  step={8}
                  locked={locked}
                  onChange={(v) => onChange({ ...config, particleCount: v })}
                />
              </div>
            </div>
          </div>
        )}
          </>
        )}

        {/* CUSTOM STAGES: 3D Stage Prop Import (.pmx / .pmd / .x / .glb / .obj / .zip) + PC MMD AutoLuminous */}
        {showCustom && (
          <>
        <div className="space-y-2 bg-[#090b0f]/80 p-2 rounded-lg border border-white/30">
          <div className="flex items-center justify-between gap-1.5">
            <span className="metallic-title-plate text-[10px] font-semibold">
              <Layers className="w-3 h-3" /> Import Stage
            </span>
            <div className="flex items-center gap-1 shrink-0">
              {onStageImportModeChange && (
                <>
                  <button
                    onClick={() => onStageImportModeChange('replace')}
                    className={`min-h-[20px] px-1.5 rounded text-[9px] font-semibold border transition-colors ${
                      stageImportMode === 'replace'
                        ? 'border-white bg-zinc-800/90 neon-cyan'
                        : 'border-white/25 bg-[#0d1016] neon-ui opacity-75'
                    }`}
                  >
                    Replace
                  </button>
                  <button
                    onClick={() => onStageImportModeChange('add')}
                    className={`min-h-[20px] px-1.5 rounded text-[9px] font-semibold border flex items-center gap-0.5 transition-colors ${
                      stageImportMode === 'add'
                        ? 'border-white bg-zinc-800/90 neon-cyan'
                        : 'border-white/25 bg-[#0d1016] neon-ui opacity-75'
                    }`}
                  >
                    <Plus className="w-2.5 h-2.5" />
                    <span>Add</span>
                  </button>
                </>
              )}
              {importedStageName && (
                <button
                  onClick={onClearStageProp}
                  className="min-h-[20px] px-1.5 rounded border border-white/40 bg-[#0d1016] neon-ui text-[9px] flex items-center gap-0.5"
                >
                  <Trash2 className="w-2.5 h-2.5" /> Clear
                </button>
              )}
            </div>
          </div>

          <label className="w-full min-h-[28px] px-2.5 rounded bg-[#0d1016] border border-white/45 hover:border-white flex items-center justify-between gap-2 cursor-pointer text-[10px] font-semibold neon-cyan transition-colors">
            <span className="truncate">
              {importedStageName
                ? `Loaded: ${importedStageName}`
                : stageImportMode === 'add'
                  ? 'Add Stage (.pmx / .pmd / .x / .glb / .zip)'
                  : 'Import Stage (.pmx / .pmd / .x / .glb / .zip)'}
            </span>
            <span className="shrink-0">Browse</span>
            <input
              type="file"
              multiple
              accept=".glb,.gltf,.obj,.pmx,.pmd,.x,.zip,.vmd,.png,.jpg,.jpeg,.webp,.bmp,.tga,.spa,.sph"
              onChange={(e) => {
                if (e.target.files?.length) {
                  onUploadStageFiles(e.target.files);
                }
                e.target.value = '';
              }}
              className="sr-only"
            />
          </label>

          {importedStageName && importedStageStats && (
            <div className="flex flex-wrap items-center justify-between gap-1 px-2 py-1 rounded bg-[#0d1016] border border-white/20 text-[9.5px]">
              <span className="neon-cyan font-semibold">
                {importedStageStats.source} · {importedStageStats.total} Mats
              </span>
              <span className="neon-pink font-semibold">
                AutoLuminous: {importedStageStats.autoLuminousCount} · Morphs: {importedStageStats.morphCount}
              </span>
            </div>
          )}

          {/* Loaded ZIP / Multi-Stage Entries */}
          {loadedStageEntries.length > 0 && (
            <div className="space-y-1 pt-1 border-t border-white/15">
              <div className="text-[9px] font-semibold neon-cyan opacity-85">
                Loaded Stage Files ({loadedStageEntries.length})
              </div>
              <div className="flex flex-col gap-0.5">
                {loadedStageEntries.map((entry) => {
                  const stem = translateMMDName(entry.name.replace(/\.(pmx|pmd|glb|gltf|obj|x)$/i, ''), 'stage');
                  const matchedCached = stageHistory.find((c) => c.id === entry.cacheId);
                  return (
                    <button
                      key={`stage-pack-${entry.cacheId}`}
                      onClick={() => {
                        if (matchedCached && onLoadCachedAsset) {
                          onLoadCachedAsset(matchedCached);
                        } else if (onLoadCachedAsset) {
                          onLoadCachedAsset({
                            id: entry.cacheId,
                            name: entry.name,
                            kind: 'stage',
                            sizeBytes: 0,
                            createdAt: Date.now(),
                          });
                        }
                      }}
                      className="w-full px-2 py-1 rounded bg-[#0d1016] border border-white/20 hover:border-white/55 text-left flex items-center justify-between gap-1.5"
                    >
                      <span className="text-[9.5px] font-medium neon-ui truncate">{stem}</span>
                      <span className="text-[8.5px] font-mono-tabular neon-cyan shrink-0 uppercase">
                        {stageImportMode === 'add' ? '+ Add' : entry.kind}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Separated Stage History (All items visible, compact text) */}
          {stageHistory.length > 0 && (
            <div className="space-y-1 pt-1 border-t border-white/15">
              <div className="text-[9px] font-semibold neon-ui/80">
                Stage History ({stageHistory.length})
              </div>
              <div className="flex flex-col gap-0.5">
                {stageHistory.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-1 px-1.5 py-0.5 rounded bg-[#0d1016]/90 border border-white/15"
                  >
                    <button
                      onClick={() => onLoadCachedAsset?.(item)}
                      className="flex-1 min-w-0 text-left bg-transparent py-0.5 flex items-center justify-between gap-1.5"
                    >
                      <span className="text-[9.5px] font-medium neon-ui truncate">
                        {translateMMDName(item.name.replace(/\.(pmx|pmd|glb|gltf|obj|x)$/i, ''), 'stage')}
                      </span>
                      <span className="text-[8.5px] neon-cyan font-mono-tabular opacity-75 shrink-0">
                        {(item.sizeBytes / (1024 * 1024)).toFixed(1)}M
                      </span>
                    </button>
                    {onDeleteCachedAsset && (
                      <button
                        onClick={() => onDeleteCachedAsset(item.id)}
                        aria-label={`Delete ${item.name}`}
                        className="p-0.5 neon-ui opacity-70 hover:opacity-100 shrink-0 bg-transparent"
                      >
                        <Trash2 className="w-2.5 h-2.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Stage VMD Motion / Light Track */}
          <div className="flex items-center gap-1">
            <label className="flex-1 min-w-0 min-h-[26px] px-2 rounded bg-[#0d1016] border border-white/35 hover:border-white flex items-center justify-between gap-2 cursor-pointer text-[10px] font-semibold neon-cyan">
              <span className="truncate">
                {importedStageVMDName ? `Stage VMD: ${importedStageVMDName}` : 'Load Stage VMD / Light (.vmd / .zip)'}
              </span>
              <span className="shrink-0">Browse</span>
              <input
                type="file"
                multiple
                accept=".vmd,.zip"
                onChange={(e) => {
                  if (e.target.files?.length) onUploadStageVMD(e.target.files);
                  e.target.value = '';
                }}
                className="sr-only"
              />
            </label>
            {importedStageVMDName && (
              <button
                onClick={onClearStageVMD}
                className="min-h-[26px] px-2 rounded border border-white/40 bg-[#0d1016] neon-pink text-[9.5px] font-semibold shrink-0"
              >
                Clear
              </button>
            )}
          </div>

          {stageVmdHistory.length > 0 && (
            <div className="space-y-1 pt-1 border-t border-white/15">
              <div className="text-[9px] font-semibold neon-ui/80">
                Stage VMD History ({stageVmdHistory.length})
              </div>
              <div className="flex flex-col gap-0.5">
                {stageVmdHistory.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-1 px-1.5 py-0.5 rounded bg-[#0d1016]/90 border border-white/15"
                  >
                    <button
                      onClick={() => onLoadCachedAsset?.(item)}
                      className="flex-1 min-w-0 text-left bg-transparent py-0.5 flex items-center justify-between gap-1.5"
                    >
                      <span className="text-[9.5px] font-medium neon-ui truncate">
                        {translateMMDName(item.name, 'stage_vmd')}
                      </span>
                      <span className="text-[8.5px] neon-cyan font-mono-tabular opacity-75 shrink-0">
                        {(item.sizeBytes / 1024).toFixed(0)}K
                      </span>
                    </button>
                    {onDeleteCachedAsset && (
                      <button
                        onClick={() => onDeleteCachedAsset(item.id)}
                        aria-label={`Delete ${item.name}`}
                        className="p-0.5 neon-ui opacity-70 hover:opacity-100 shrink-0 bg-transparent"
                      >
                        <Trash2 className="w-2.5 h-2.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <button
            onClick={onToggleStageShaderApplier}
            className={`w-full min-h-[26px] px-2 rounded border text-[10px] font-semibold flex items-center justify-between ${
              stageShaderApplier
                ? 'border-white bg-zinc-800/85 neon-cyan'
                : 'border-white/25 bg-[#0d1016] neon-ui opacity-80'
            }`}
          >
            <span>Experimental Stage Shader Applier</span>
            <span>{stageShaderApplier ? 'ON' : 'OFF'}</span>
          </button>
        </div>

        {/* PC MMD AutoLuminous, Lighting, Grounding & Morphs (32 Properties) */}
        <div className="space-y-2 bg-[#090b0f]/80 p-2 rounded-lg border border-white/25">
          <div className="flex items-center justify-between gap-1">
            <span className="metallic-title-plate text-[10px] font-bold">
              <Sparkles className="w-3 h-3" /> PC MMD AutoLuminous &amp; Stage Fidelity (32)
            </span>
            <button
              onClick={handleResetAutoLuminous}
              className="min-h-[20px] px-1.5 rounded border border-white/35 bg-[#0d1016] neon-ui text-[9px] flex items-center gap-0.5 shrink-0"
              title="Reset all 32 AutoLuminous, neon bloom, overlay & stair properties"
            >
              <RotateCcw className="w-2.5 h-2.5" /> Reset AL
            </button>
          </div>

          {/* 5 Toggle Switches (Props #1, #13, #14, #17, #20) */}
          <div className="grid grid-cols-3 gap-1">
            <button
              onClick={() => updateAutoLuminous('enabled', !stageAutoLuminous.enabled)}
              className={`min-h-[24px] px-1.5 rounded text-[9.5px] font-semibold border ${
                stageAutoLuminous.enabled
                  ? 'border-white bg-zinc-800/85 neon-cyan'
                  : 'border-white/20 bg-[#0d1016] neon-ui opacity-65'
              }`}
            >
              AutoLuminous: {stageAutoLuminous.enabled ? 'ON' : 'OFF'}
            </button>
            <button
              onClick={() => updateAutoLuminous('stageShadowReceive', !stageAutoLuminous.stageShadowReceive)}
              className={`min-h-[24px] px-1.5 rounded text-[9.5px] font-semibold border ${
                stageAutoLuminous.stageShadowReceive
                  ? 'border-white bg-zinc-800/85 neon-cyan'
                  : 'border-white/20 bg-[#0d1016] neon-ui opacity-65'
              }`}
            >
              Shadows: {stageAutoLuminous.stageShadowReceive ? 'ON' : 'OFF'}
            </button>
            <button
              onClick={() => updateAutoLuminous('fallbackNeonDetect', !stageAutoLuminous.fallbackNeonDetect)}
              className={`min-h-[24px] px-1.5 rounded text-[9.5px] font-semibold border ${
                stageAutoLuminous.fallbackNeonDetect
                  ? 'border-white bg-zinc-800/85 neon-cyan'
                  : 'border-white/20 bg-[#0d1016] neon-ui opacity-65'
              }`}
            >
              Name Neon: {stageAutoLuminous.fallbackNeonDetect ? 'ON' : 'OFF'}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1">
            <button
              onClick={() =>
                updateAutoLuminous(
                  'preserveOriginalColors',
                  stageAutoLuminous.preserveOriginalColors === false
                )
              }
              className={`min-h-[24px] px-1.5 rounded text-[9.5px] font-semibold border ${
                stageAutoLuminous.preserveOriginalColors !== false
                  ? 'border-white bg-zinc-800/85 neon-cyan'
                  : 'border-white/20 bg-[#0d1016] neon-ui opacity-65'
              }`}
            >
              Keep Stage Colors: {stageAutoLuminous.preserveOriginalColors !== false ? 'ON' : 'OFF'}
            </button>
            <button
              onClick={() =>
                updateAutoLuminous('doubleSidedStage', stageAutoLuminous.doubleSidedStage === false)
              }
              className={`min-h-[24px] px-1.5 rounded text-[9.5px] font-semibold border ${
                stageAutoLuminous.doubleSidedStage !== false
                  ? 'border-white bg-zinc-800/85 neon-cyan'
                  : 'border-white/20 bg-[#0d1016] neon-ui opacity-65'
              }`}
            >
              2-Sided Walls: {stageAutoLuminous.doubleSidedStage !== false ? 'ON' : 'OFF'}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1">
            <button
              onClick={() => updateAutoLuminous('allowSkyOverlay', !stageAutoLuminous.allowSkyOverlay)}
              className={`min-h-[24px] px-1.5 rounded text-[9.5px] font-semibold border ${
                stageAutoLuminous.allowSkyOverlay
                  ? 'border-white bg-zinc-800/85 neon-cyan'
                  : 'border-white/20 bg-[#0d1016] neon-ui opacity-65'
              }`}
            >
              Sky Dome Overlay: {stageAutoLuminous.allowSkyOverlay ? 'ON' : 'OFF'}
            </button>
            <button
              onClick={() => updateAutoLuminous('allowParticleOverlay', !stageAutoLuminous.allowParticleOverlay)}
              className={`min-h-[24px] px-1.5 rounded text-[9.5px] font-semibold border ${
                stageAutoLuminous.allowParticleOverlay
                  ? 'border-white bg-zinc-800/85 neon-cyan'
                  : 'border-white/20 bg-[#0d1016] neon-ui opacity-65'
              }`}
            >
              Particles Overlay: {stageAutoLuminous.allowParticleOverlay ? 'ON' : 'OFF'}
            </button>
            <button
              onClick={() => updateAutoLuminous('allowFloorFogOverlay', !stageAutoLuminous.allowFloorFogOverlay)}
              className={`min-h-[24px] px-1.5 rounded text-[9.5px] font-semibold border ${
                stageAutoLuminous.allowFloorFogOverlay
                  ? 'border-white bg-zinc-800/85 neon-cyan'
                  : 'border-white/20 bg-[#0d1016] neon-ui opacity-65'
              }`}
            >
              Floor Fog Overlay: {stageAutoLuminous.allowFloorFogOverlay ? 'ON' : 'OFF'}
            </button>
            <button
              onClick={() => updateAutoLuminous('autoGroundStairs', stageAutoLuminous.autoGroundStairs === false)}
              className={`min-h-[24px] px-1.5 rounded text-[9.5px] font-semibold border ${
                stageAutoLuminous.autoGroundStairs !== false
                  ? 'border-white bg-zinc-800/85 neon-cyan'
                  : 'border-white/20 bg-[#0d1016] neon-ui opacity-65'
              }`}
            >
              Auto Stair Ground: {stageAutoLuminous.autoGroundStairs !== false ? 'ON' : 'OFF'}
            </button>
          </div>

          {/* Precision Sliders */}
          <div className={`flex flex-col gap-1.5 ${locked ? 'pointer-events-none opacity-75' : ''}`}>
            <SliderRow
              label="Neutral Light Balance"
              description="Prevents warm/colored character shader tints from overwriting custom imported stage colors (1.00 = true white)."
              value={stageAutoLuminous.neutralLightBalance ?? DEFAULT_STAGE_AUTO_LUMINOUS_CONFIG.neutralLightBalance}
              defaultValue={DEFAULT_STAGE_AUTO_LUMINOUS_CONFIG.neutralLightBalance}
              min={0}
              max={1.5}
              step={0.05}
              unit="x"
              locked={locked}
              onChange={(v) => updateAutoLuminous('neutralLightBalance', v)}
            />
            <SliderRow
              label="DirectX (.x) Emissive Fidelity"
              description="Balances baked .x emissive glow against AutoLuminous bloom so glowing walls stay vibrant without blowing out."
              value={stageAutoLuminous.xEmissiveFidelity ?? DEFAULT_STAGE_AUTO_LUMINOUS_CONFIG.xEmissiveFidelity}
              defaultValue={DEFAULT_STAGE_AUTO_LUMINOUS_CONFIG.xEmissiveFidelity}
              min={0}
              max={1.5}
              step={0.05}
              unit="x"
              rose
              locked={locked}
              onChange={(v) => updateAutoLuminous('xEmissiveFidelity', v)}
            />
            <SliderRow
              label="AutoLuminous Glow Intensity"
              description="HDR radiance strength for PC MMD glowing lamps, LEDs & neon signs (SpecPower > threshold)."
              value={stageAutoLuminous.intensity}
              defaultValue={DEFAULT_STAGE_AUTO_LUMINOUS_CONFIG.intensity}
              min={0}
              max={4.0}
              step={0.05}
              unit="x"
              rose
              locked={locked}
              onChange={(v) => updateAutoLuminous('intensity', v)}
            />
            <SliderRow
              label="Specular Power Threshold"
              description="PC MMD AutoLuminous trigger cutoff (PC MMD default = 100; lower lets softer neons glow)."
              value={stageAutoLuminous.powerThreshold}
              defaultValue={DEFAULT_STAGE_AUTO_LUMINOUS_CONFIG.powerThreshold}
              min={10}
              max={150}
              step={1}
              locked={locked}
              onChange={(v) => updateAutoLuminous('powerThreshold', v)}
            />
            <SliderRow
              label="Glow Power Curve"
              description="Shapes how fast brightness climbs above threshold (smooth gradient vs crisp neon punch)."
              value={stageAutoLuminous.powerCurve}
              defaultValue={DEFAULT_STAGE_AUTO_LUMINOUS_CONFIG.powerCurve}
              min={0.4}
              max={2.5}
              step={0.05}
              unit="x"
              locked={locked}
              onChange={(v) => updateAutoLuminous('powerCurve', v)}
            />
            <SliderRow
              label="Neon Saturation"
              description="Boosts color richness of emitting neon signs & stage light bars."
              value={stageAutoLuminous.saturation}
              defaultValue={DEFAULT_STAGE_AUTO_LUMINOUS_CONFIG.saturation}
              min={0.5}
              max={2.0}
              step={0.05}
              unit="x"
              rose
              locked={locked}
              onChange={(v) => updateAutoLuminous('saturation', v)}
            />
            <SliderRow
              label="PMX Ambient RGB Boost"
              description="Multiplies authored PMX ambient material color so stage walls aren't pitch black."
              value={stageAutoLuminous.ambientBoost}
              defaultValue={DEFAULT_STAGE_AUTO_LUMINOUS_CONFIG.ambientBoost}
              min={0}
              max={2.5}
              step={0.05}
              unit="x"
              locked={locked}
              onChange={(v) => updateAutoLuminous('ambientBoost', v)}
            />
            <SliderRow
              label="Diffuse Tint Mix"
              description="Blends PMX/DirectX material diffuse tint onto stage textures."
              value={stageAutoLuminous.diffuseTintMix}
              defaultValue={DEFAULT_STAGE_AUTO_LUMINOUS_CONFIG.diffuseTintMix}
              min={0}
              max={1.5}
              step={0.05}
              unit="x"
              locked={locked}
              onChange={(v) => updateAutoLuminous('diffuseTintMix', v)}
            />
            <SliderRow
              label="Sphere Map (.spa/.sph)"
              description="Controls metallic/glossy additive (.spa) and multiply (.sph) stage reflections."
              value={stageAutoLuminous.sphereMapStrength}
              defaultValue={DEFAULT_STAGE_AUTO_LUMINOUS_CONFIG.sphereMapStrength}
              min={0}
              max={2.0}
              step={0.05}
              unit="x"
              locked={locked}
              onChange={(v) => updateAutoLuminous('sphereMapStrength', v)}
            />
            <SliderRow
              label="Stage Shadow / Toon Lift"
              description="Raises brightness inside shadowed stage corners so textures remain clearly visible."
              value={stageAutoLuminous.toonShadowLift}
              defaultValue={DEFAULT_STAGE_AUTO_LUMINOUS_CONFIG.toonShadowLift}
              min={0}
              max={1.0}
              step={0.05}
              locked={locked}
              onChange={(v) => updateAutoLuminous('toonShadowLift', v)}
            />
            <SliderRow
              label="Stage Exposure"
              description="Overall luminance multiplier across the entire imported 3D stage."
              value={stageAutoLuminous.stageExposure}
              defaultValue={DEFAULT_STAGE_AUTO_LUMINOUS_CONFIG.stageExposure}
              min={0.3}
              max={2.5}
              step={0.05}
              unit="x"
              locked={locked}
              onChange={(v) => updateAutoLuminous('stageExposure', v)}
            />
            <SliderRow
              label="VMD Light Track Mix"
              description="Blends dynamic spotlight color & angle keyframes from VMD Light tracks onto dancer & stage."
              value={stageAutoLuminous.vmdLightStrength}
              defaultValue={DEFAULT_STAGE_AUTO_LUMINOUS_CONFIG.vmdLightStrength}
              min={0}
              max={2.0}
              step={0.05}
              unit="x"
              rose
              locked={locked}
              onChange={(v) => updateAutoLuminous('vmdLightStrength', v)}
            />
            <SliderRow
              label="Stage Morph Speed"
              description="Playback multiplier for Stage VMD Bone, Material & AutoLuminous slider morphs."
              value={stageAutoLuminous.stageMorphSpeed}
              defaultValue={DEFAULT_STAGE_AUTO_LUMINOUS_CONFIG.stageMorphSpeed}
              min={0.25}
              max={3.0}
              step={0.05}
              unit="x"
              locked={locked}
              onChange={(v) => updateAutoLuminous('stageMorphSpeed', v)}
            />
            <SliderRow
              label="Imported Stage Scale"
              description="Resizes the imported stage world uniformly around stage center (1.0x = exact MMD scale)."
              value={stageAutoLuminous.stageScale}
              defaultValue={DEFAULT_STAGE_AUTO_LUMINOUS_CONFIG.stageScale}
              min={0.25}
              max={2.5}
              step={0.05}
              unit="x"
              locked={locked}
              onChange={(v) => updateAutoLuminous('stageScale', v)}
            />
            <SliderRow
              label="Stage Floor Height Offset"
              description="Raises or lowers the imported stage relative to the dancer's feet (meters)."
              value={stageAutoLuminous.stageOffsetY}
              defaultValue={DEFAULT_STAGE_AUTO_LUMINOUS_CONFIG.stageOffsetY}
              min={-3.0}
              max={3.0}
              step={0.05}
              unit="m"
              locked={locked}
              onChange={(v) => updateAutoLuminous('stageOffsetY', v)}
            />
            <SliderRow
              label="Stage Color Saturation"
              description="Lifts dull or washed-out stage textures with richer color saturation."
              value={stageAutoLuminous.stageColorSaturation ?? DEFAULT_STAGE_AUTO_LUMINOUS_CONFIG.stageColorSaturation}
              defaultValue={DEFAULT_STAGE_AUTO_LUMINOUS_CONFIG.stageColorSaturation}
              min={0.5}
              max={2.2}
              step={0.04}
              unit="x"
              rose
              locked={locked}
              onChange={(v) => updateAutoLuminous('stageColorSaturation', v)}
            />
            <SliderRow
              label="Stage Contrast"
              description="Deepens shadows and brightens stage architectural detail against flat gray lighting."
              value={stageAutoLuminous.stageContrast ?? DEFAULT_STAGE_AUTO_LUMINOUS_CONFIG.stageContrast}
              defaultValue={DEFAULT_STAGE_AUTO_LUMINOUS_CONFIG.stageContrast}
              min={0.75}
              max={1.65}
              step={0.02}
              unit="x"
              locked={locked}
              onChange={(v) => updateAutoLuminous('stageContrast', v)}
            />
            <SliderRow
              label="Neon Light Amplifier"
              description="Boosts vivid glowing color radiance of stage lights and emissive strips without white washout."
              value={stageAutoLuminous.neonAmplifier ?? DEFAULT_STAGE_AUTO_LUMINOUS_CONFIG.neonAmplifier}
              defaultValue={DEFAULT_STAGE_AUTO_LUMINOUS_CONFIG.neonAmplifier}
              min={0.5}
              max={3.0}
              step={0.05}
              unit="x"
              rose
              locked={locked}
              onChange={(v) => updateAutoLuminous('neonAmplifier', v)}
            />
            <SliderRow
              label="Anti-White Hue Preserve"
              description="Locks bright AutoLuminous & ACES bloom hues so high neon intensity stays colorful instead of turning pure white."
              value={stageAutoLuminous.antiWhitePreserve ?? DEFAULT_STAGE_AUTO_LUMINOUS_CONFIG.antiWhitePreserve}
              defaultValue={DEFAULT_STAGE_AUTO_LUMINOUS_CONFIG.antiWhitePreserve}
              min={0}
              max={1.0}
              step={0.02}
              rose
              locked={locked}
              onChange={(v) => updateAutoLuminous('antiWhitePreserve', v)}
            />
            <SliderRow
              label="Stage Bloom Boost"
              description="Amplifies glowing AutoLuminous halo strength around stage lamps and neon strips."
              value={stageAutoLuminous.stageBloomBoost ?? DEFAULT_STAGE_AUTO_LUMINOUS_CONFIG.stageBloomBoost}
              defaultValue={DEFAULT_STAGE_AUTO_LUMINOUS_CONFIG.stageBloomBoost}
              min={0.2}
              max={3.0}
              step={0.05}
              unit="x"
              locked={locked}
              onChange={(v) => updateAutoLuminous('stageBloomBoost', v)}
            />
            <SliderRow
              label="Stage Bloom Spread"
              description="Controls halo radius width around glowing neon signs and stage tubes."
              value={stageAutoLuminous.stageBloomSpread ?? DEFAULT_STAGE_AUTO_LUMINOUS_CONFIG.stageBloomSpread}
              defaultValue={DEFAULT_STAGE_AUTO_LUMINOUS_CONFIG.stageBloomSpread}
              min={0.1}
              max={1.35}
              step={0.03}
              locked={locked}
              onChange={(v) => updateAutoLuminous('stageBloomSpread', v)}
            />
            <SliderRow
              label="Stair Max Climb Height"
              description="Maximum step/platform height above floor that characters automatically climb onto instead of spawning inside stairs."
              value={stageAutoLuminous.stairMaxClimb ?? DEFAULT_STAGE_AUTO_LUMINOUS_CONFIG.stairMaxClimb}
              defaultValue={DEFAULT_STAGE_AUTO_LUMINOUS_CONFIG.stairMaxClimb}
              min={0.3}
              max={4.0}
              step={0.05}
              unit="m"
              locked={locked}
              onChange={(v) => updateAutoLuminous('stairMaxClimb', v)}
            />
            <SliderRow
              label="Stair Step Smoothness"
              description="Controls how smoothly dancers glide up and down multi-step staircases."
              value={stageAutoLuminous.stairStepSmoothness ?? DEFAULT_STAGE_AUTO_LUMINOUS_CONFIG.stairStepSmoothness}
              defaultValue={DEFAULT_STAGE_AUTO_LUMINOUS_CONFIG.stairStepSmoothness}
              min={2}
              max={35}
              step={1}
              locked={locked}
              onChange={(v) => updateAutoLuminous('stairStepSmoothness', v)}
            />
          </div>
        </div>

        {/* PC MMD WorkingFloor Planar Reflection & Proxy Suppression (15 Properties) */}
        <div className="space-y-2 bg-[#090b0f]/80 p-2 rounded-lg border border-white/25">
          <div className="flex items-center justify-between gap-1">
            <span className="metallic-title-plate text-[10px] font-bold">
              <Sparkles className="w-3 h-3" /> PC MMD Stage Floor Reflection (15)
            </span>
            <button
              onClick={handleResetFloorReflection}
              className="min-h-[20px] px-1.5 rounded border border-white/35 bg-[#0d1016] neon-ui text-[9px] flex items-center gap-0.5 shrink-0"
              title="Reset all 15 stage floor reflection properties"
            >
              <RotateCcw className="w-2.5 h-2.5" /> Reset Mirror
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1">
            <button
              onClick={() => updateFloorReflection('enabled', !floorReflection.enabled)}
              className={`min-h-[24px] px-1.5 rounded text-[9.5px] font-semibold border ${
                floorReflection.enabled
                  ? 'border-white bg-zinc-800/85 neon-cyan'
                  : 'border-white/20 bg-[#0d1016] neon-ui opacity-65'
              }`}
            >
              Floor Reflection: {floorReflection.enabled ? 'ON' : 'OFF'}
            </button>
            <button
              onClick={() => updateFloorReflection('autoMatchStageFloor', !floorReflection.autoMatchStageFloor)}
              className={`min-h-[24px] px-1.5 rounded text-[9.5px] font-semibold border ${
                floorReflection.autoMatchStageFloor
                  ? 'border-white bg-zinc-800/85 neon-cyan'
                  : 'border-white/20 bg-[#0d1016] neon-ui opacity-65'
              }`}
            >
              Auto Fit Floor: {floorReflection.autoMatchStageFloor ? 'ON' : 'OFF'}
            </button>
            <button
              onClick={() => updateFloorReflection('halfRateMobile', !floorReflection.halfRateMobile)}
              className={`min-h-[24px] px-1.5 rounded text-[9.5px] font-semibold border ${
                floorReflection.halfRateMobile
                  ? 'border-white bg-zinc-800/85 neon-cyan'
                  : 'border-white/20 bg-[#0d1016] neon-ui opacity-65'
              }`}
            >
              Mobile 1/2 Rate: {floorReflection.halfRateMobile ? 'ON' : 'OFF'}
            </button>
            <button
              onClick={() => updateFloorReflection('hideMirrorProxyQuads', !floorReflection.hideMirrorProxyQuads)}
              className={`min-h-[24px] px-1.5 rounded text-[9.5px] font-semibold border ${
                floorReflection.hideMirrorProxyQuads
                  ? 'border-white bg-zinc-800/85 neon-cyan'
                  : 'border-white/20 bg-[#0d1016] neon-ui opacity-65'
              }`}
            >
              Hide Proxy Quads: {floorReflection.hideMirrorProxyQuads ? 'ON' : 'OFF'}
            </button>
          </div>

          <label className="flex items-center justify-between gap-2 px-2 py-1 rounded border border-white/25 bg-[#0d1016] cursor-pointer">
            <span className="text-[10px] neon-ui font-semibold">Reflection Tint Color</span>
            <div className="flex items-center gap-1.5">
              <span className="text-[9.5px] neon-cyan font-mono">{floorReflection.tintColor}</span>
              <input
                type="color"
                value={floorReflection.tintColor}
                onChange={(e) => updateFloorReflection('tintColor', e.target.value)}
                className="w-5 h-4 p-0 border-0 bg-transparent cursor-pointer"
              />
            </div>
          </label>

          <div
            className={`flex flex-col gap-1.5 ${
              locked || !floorReflection.enabled ? 'pointer-events-none opacity-65' : ''
            }`}
          >
            <SliderRow
              label="Mirror Opacity"
              description="Transparency blend of real-time WorkingFloor reflection over stage floor textures."
              value={floorReflection.opacity}
              defaultValue={DEFAULT_STAGE_FLOOR_REFLECTION_CONFIG.opacity}
              min={0.05}
              max={0.95}
              step={0.02}
              rose
              locked={locked || !floorReflection.enabled}
              onChange={(v) => updateFloorReflection('opacity', v)}
            />
            <SliderRow
              label="Fresnel Angle Falloff"
              description="Boosts reflection strength at low grazing camera angles like polished stage marble."
              value={floorReflection.fresnelPower}
              defaultValue={DEFAULT_STAGE_FLOOR_REFLECTION_CONFIG.fresnelPower}
              min={0}
              max={4.0}
              step={0.05}
              locked={locked || !floorReflection.enabled}
              onChange={(v) => updateFloorReflection('fresnelPower', v)}
            />
            <SliderRow
              label="Distance / Height Fade"
              description="Keeps shoes crisp near the dancer while softly fading distant stage reflections."
              value={floorReflection.heightFade}
              defaultValue={DEFAULT_STAGE_FLOOR_REFLECTION_CONFIG.heightFade}
              min={0.3}
              max={6.0}
              step={0.05}
              unit="x"
              locked={locked || !floorReflection.enabled}
              onChange={(v) => updateFloorReflection('heightFade', v)}
            />
            <SliderRow
              label="WorkingFloor Soft Blur"
              description="4-tap satin floor blur softening sharp mirror pixels on glossy stages."
              value={floorReflection.blurRadius}
              defaultValue={DEFAULT_STAGE_FLOOR_REFLECTION_CONFIG.blurRadius}
              min={0}
              max={2.5}
              step={0.05}
              unit="px"
              locked={locked || !floorReflection.enabled}
              onChange={(v) => updateFloorReflection('blurRadius', v)}
            />
            <SliderRow
              label="Reflection Brightness"
              description="Adjusts reflected dancer & stage light luminance on the floor."
              value={floorReflection.brightness}
              defaultValue={DEFAULT_STAGE_FLOOR_REFLECTION_CONFIG.brightness}
              min={0.3}
              max={2.0}
              step={0.05}
              unit="x"
              rose
              locked={locked || !floorReflection.enabled}
              onChange={(v) => updateFloorReflection('brightness', v)}
            />
            <SliderRow
              label="Reflection Saturation"
              description="Controls color richness of reflected outfits and stage neon lights."
              value={floorReflection.saturation}
              defaultValue={DEFAULT_STAGE_FLOOR_REFLECTION_CONFIG.saturation}
              min={0}
              max={2.0}
              step={0.05}
              unit="x"
              locked={locked || !floorReflection.enabled}
              onChange={(v) => updateFloorReflection('saturation', v)}
            />
            <SliderRow
              label="Reflector Height Offset"
              description="Fine-tunes reflection plane height above custom stage floorboards (meters)."
              value={floorReflection.floorOffsetY}
              defaultValue={DEFAULT_STAGE_FLOOR_REFLECTION_CONFIG.floorOffsetY}
              min={-0.25}
              max={0.25}
              step={0.002}
              unit="m"
              locked={locked || !floorReflection.enabled}
              onChange={(v) => updateFloorReflection('floorOffsetY', v)}
            />
            <SliderRow
              label="Reflection Radius"
              description="Manual coverage radius (meters) when Auto Fit Floor is OFF."
              value={floorReflection.reflectionRadius}
              defaultValue={DEFAULT_STAGE_FLOOR_REFLECTION_CONFIG.reflectionRadius}
              min={3.0}
              max={28.0}
              step={0.5}
              unit="m"
              locked={locked || !floorReflection.enabled || floorReflection.autoMatchStageFloor}
              onChange={(v) => updateFloorReflection('reflectionRadius', v)}
            />
            <SliderRow
              label="Radial Edge Feather"
              description="Feathers outer boundary smoothly so no hard square or circular border ever shows."
              value={floorReflection.edgeFeather}
              defaultValue={DEFAULT_STAGE_FLOOR_REFLECTION_CONFIG.edgeFeather}
              min={0.02}
              max={0.85}
              step={0.02}
              locked={locked || !floorReflection.enabled}
              onChange={(v) => updateFloorReflection('edgeFeather', v)}
            />
            <SliderRow
              label="Mobile RT Resolution"
              description="Scales off-screen mirror buffer resolution (0.45x keeps Helio G96 / mobile GPUs fast)."
              value={floorReflection.resolutionScale}
              defaultValue={DEFAULT_STAGE_FLOOR_REFLECTION_CONFIG.resolutionScale}
              min={0.2}
              max={1.0}
              step={0.05}
              unit="x"
              locked={locked || !floorReflection.enabled}
              onChange={(v) => updateFloorReflection('resolutionScale', v)}
            />
          </div>
        </div>

        {/* Imported Stage Morph Sliders (Material / Bone / Vertex / Group / UV) */}
        {importedStageName && importedStageMorphs.length > 0 && (
          <div className="space-y-2 bg-[#090b0f]/80 p-2 rounded-lg border border-white/25">
            <div className="flex items-center justify-between gap-1">
              <span className="metallic-title-plate text-[10px] font-bold">
                Stage Morphs ({importedStageMorphs.length})
              </span>
              <button
                onClick={onResetStageMorphs}
                className="min-h-[20px] px-1.5 rounded border border-white/35 bg-[#0d1016] neon-ui text-[9px] flex items-center gap-0.5 shrink-0"
              >
                <RotateCcw className="w-2.5 h-2.5" /> Reset Morphs
              </button>
            </div>

            {importedStageMorphs.length > 6 && (
              <div className="relative">
                <Search className="w-3 h-3 neon-ui absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none opacity-75" />
                <input
                  type="text"
                  value={morphSearch}
                  onChange={(e) => setMorphSearch(e.target.value)}
                  placeholder="Filter stage morphs (AL, Light, Color, UV)..."
                  className="w-full pl-6 pr-2 py-1 rounded bg-[#090b0f] border border-white/30 text-[10px] neon-ui placeholder-zinc-400/70 focus:outline-none focus:border-white"
                />
              </div>
            )}

            <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
              {filteredStageMorphs.map((m) => (
                <div key={m.name} className="space-y-0.5 bg-[#0d1016]/80 p-1.5 rounded border border-white/15">
                  <div className="flex items-center justify-between gap-1 text-[10px]">
                    <span className="font-semibold neon-cyan truncate">{m.name}</span>
                    <span className="flex items-center gap-1 shrink-0">
                      <span className="text-[8.5px] px-1 rounded border border-white/25 neon-ui/80">
                        {m.typeLabel}
                      </span>
                      <span className="font-mono-tabular neon-pink w-9 text-right">
                        {Math.round(m.weight * 100)}%
                      </span>
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={Math.min(1, Math.max(0, m.weight))}
                    onChange={(e) => onStageMorphChange(m.name, parseFloat(e.target.value))}
                    className="w-full accent-cyan-400 h-1.5 cursor-pointer"
                  />
                </div>
              ))}
            </div>
          </div>
        )}
          </>
        )}
      </div>
    );
  }
);
