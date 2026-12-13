export type SfxKey =
  | 'bow_normal_shot'
  | 'bow_normal_hit'
  | 'bow_crit_shot'
  | 'bow_crit_hit'
  | 'bow_heavy_crit'
  | 'dual_sword_crit_slash'
  | 'dual_sword_crit_strike'
  | 'dual_sword_slash_fast'
  | 'lightning_strike_bolt'
  | 'lightning_storm_heavy'
  | 'boss_slam_impact'
  | 'boss_hit_heavy'
  | 'skill_shout_fierce'
  | 'monster_skill_roar'
  | 'monster_roar_deep'
  | 'run_stone_floor'
  | 'run_grass_soft'
  | 'level_up_fanfare';

export interface SfxSlice {
  offset: number;
  duration: number;
}

export interface SfxDefinition {
  url: string;
  fallbackUrl: string;
  defaultVolume: number;
  pitchRange: readonly [number, number];
  minIntervalMs?: number;
  offset?: number;
  duration?: number;
  fadeInSec?: number;
  fadeOutSec?: number;
  slices?: readonly SfxSlice[];
}

export interface PlaySfxOptions {
  volume?: number;
  playbackRate?: number;
  pan?: number;
  cooldownMs?: number;
  offset?: number;
  duration?: number;
}

const RAW_BASE = 'https://raw.githubusercontent.com/RealMhero/atk-th-s1/main';
const JSDELIVR_BASE = 'https://cdn.jsdelivr.net/gh/RealMhero/atk-th-s1@main';

function defineSfx(
  fileName: string,
  defaultVolume: number,
  pitchRange: readonly [number, number],
  config?: {
    minIntervalMs?: number;
    offset?: number;
    duration?: number;
    fadeInSec?: number;
    fadeOutSec?: number;
    slices?: readonly SfxSlice[];
  },
): SfxDefinition {
  return {
    url: `${RAW_BASE}/${fileName}`,
    fallbackUrl: `${JSDELIVR_BASE}/${fileName}`,
    defaultVolume,
    pitchRange,
    minIntervalMs: config?.minIntervalMs,
    offset: config?.offset,
    duration: config?.duration,
    fadeInSec: config?.fadeInSec,
    fadeOutSec: config?.fadeOutSec,
    slices: config?.slices,
  };
}

export const SFX_MANIFEST: Record<SfxKey, SfxDefinition> = {
  bow_normal_shot: defineSfx(
    'audio-Crisp-wooden-bowstring-snap-and-fast-clean-arrow-w.mp3',
    0.72,
    [0.94, 1.06],
    {
      minIntervalMs: 45,
      offset: 0.2,
      duration: 0.24,
      fadeInSec: 0.004,
      fadeOutSec: 0.05,
    },
  ),
  bow_normal_hit: defineSfx(
    'audio-Sharp-arrow-thud-hitting-target-with-crisp-wood-an.mp3',
    0.74,
    [0.94, 1.06],
    {
      minIntervalMs: 35,
      offset: 0.0,
      duration: 0.28,
      fadeOutSec: 0.06,
    },
  ),
  bow_crit_shot: defineSfx(
    'audio-High-velocity-bowstring-twang-with-razor-sharp-whi.mp3',
    0.78,
    [0.94, 1.06],
    {
      minIntervalMs: 45,
      offset: 0.34,
      duration: 0.34,
      fadeInSec: 0.004,
      fadeOutSec: 0.06,
    },
  ),
  bow_crit_hit: defineSfx(
    'audio-Piercing-critical-arrow-impact-with-sharp-metallic.mp3',
    0.82,
    [0.94, 1.06],
    {
      minIntervalMs: 35,
      offset: 0.26,
      duration: 0.34,
      fadeInSec: 0.004,
      fadeOutSec: 0.06,
    },
  ),
  bow_heavy_crit: defineSfx(
    'audio-Devastating-heavy-bow-release-with-sonic-air-burst.mp3',
    0.86,
    [0.95, 1.05],
    {
      minIntervalMs: 60,
      offset: 0.57,
      duration: 0.42,
      fadeInSec: 0.005,
      fadeOutSec: 0.1,
    },
  ),
  dual_sword_crit_slash: defineSfx(
    'audio-Devastating-critical-sword-slash-with-razor-sharp-.mp3',
    0.82,
    [0.94, 1.06],
    {
      minIntervalMs: 55,
      offset: 0.32,
      duration: 0.38,
      fadeInSec: 0.004,
      fadeOutSec: 0.09,
    },
  ),
  dual_sword_crit_strike: defineSfx(
    'audio-Brutal-critical-blade-strike-with-piercing-steel-f.mp3',
    0.84,
    [0.94, 1.06],
    {
      minIntervalMs: 45,
      offset: 0.2,
      duration: 0.28,
      fadeInSec: 0.004,
      fadeOutSec: 0.07,
    },
  ),
  dual_sword_slash_fast: defineSfx(
    'audio-Fast-dual-steel-sword-cross-slash-sharp-metallic-w.mp3',
    0.72,
    [0.94, 1.06],
    {
      minIntervalMs: 55,
      offset: 0.125,
      duration: 0.28,
      fadeInSec: 0.004,
      fadeOutSec: 0.07,
    },
  ),
  lightning_strike_bolt: defineSfx(
    'audio-High-voltage-electric-aura-charge-rising-into-shar.mp3',
    0.78,
    [0.94, 1.06],
    {
      minIntervalMs: 55,
      offset: 0.72,
      duration: 0.85,
      fadeInSec: 0.006,
      fadeOutSec: 0.16,
    },
  ),
  lightning_storm_heavy: defineSfx(
    'audio-Fierce-lightning-storm-barrage-with-crackling-elec.mp3',
    0.86,
    [0.98, 1.02],
    {
      minIntervalMs: 120,
      offset: 0.0,
      duration: 1.35,
      fadeOutSec: 0.22,
    },
  ),
  boss_slam_impact: defineSfx(
    'audio-Sharp-lightning-bolt-strike-with-high-voltage-crac.mp3',
    0.9,
    [0.98, 1.02],
    {
      minIntervalMs: 120,
      offset: 0.12,
      duration: 0.75,
      fadeInSec: 0.004,
      fadeOutSec: 0.14,
    },
  ),
  boss_hit_heavy: defineSfx(
    'audio-Taut-bowstring-release-with-fast-arrow-whistle-and.mp3',
    0.84,
    [0.95, 1.05],
    {
      minIntervalMs: 50,
      offset: 1.32,
      duration: 0.52,
      fadeInSec: 0.004,
      fadeOutSec: 0.12,
    },
  ),
  skill_shout_fierce: defineSfx(
    'audio-Fierce-aggressive-male-warrior-battle-shout-when-u.mp3',
    0.78,
    [0.98, 1.02],
    {
      minIntervalMs: 220,
      offset: 0.0,
      duration: 1.1,
      fadeOutSec: 0.2,
    },
  ),
  monster_skill_roar: defineSfx(
    'audio-Intense-guttural-combat-yell-and-fierce-war-cry-du.mp3',
    0.76,
    [0.98, 1.02],
    {
      minIntervalMs: 260,
      offset: 0.35,
      duration: 1.35,
      fadeInSec: 0.006,
      fadeOutSec: 0.22,
    },
  ),
  monster_roar_deep: defineSfx(
    'audio-Pained-monster-dying-groan-fading-into-heavy-body-.mp3',
    0.8,
    [0.98, 1.02],
    {
      minIntervalMs: 140,
      offset: 0.72,
      duration: 1.75,
      fadeInSec: 0.008,
      fadeOutSec: 0.25,
    },
  ),
  run_stone_floor: defineSfx(
    'audio-Fast-running-footsteps-on-hard-stone-dungeon-floor.mp3',
    0.46,
    [0.94, 1.06],
    {
      minIntervalMs: 145,
      fadeInSec: 0.004,
      fadeOutSec: 0.045,
      slices: [
        { offset: 0.485, duration: 0.16 },
        { offset: 1.11, duration: 0.15 },
        { offset: 1.71, duration: 0.16 },
        { offset: 2.335, duration: 0.16 },
      ],
    },
  ),
  run_grass_soft: defineSfx(
    'audio-Fast-running-footsteps-on-lush-grass-and-soft-soil.mp3',
    0.44,
    [0.94, 1.06],
    {
      minIntervalMs: 145,
      fadeInSec: 0.004,
      fadeOutSec: 0.045,
      slices: [
        { offset: 1.475, duration: 0.17 },
        { offset: 2.55, duration: 0.16 },
        { offset: 2.9, duration: 0.17 },
        { offset: 3.255, duration: 0.16 },
      ],
    },
  ),
  level_up_fanfare: defineSfx(
    'audio-Heroic-brass-and-shimmering-bell-chime-with-warm-e.mp3',
    0.92,
    [1.0, 1.0],
    {
      minIntervalMs: 350,
      offset: 0.0,
      duration: 1.65,
      fadeOutSec: 0.25,
    },
  ),
};

export const ALL_SFX_KEYS = Object.keys(SFX_MANIFEST) as SfxKey[];

export class SoundManager {
  private ctx: AudioContext | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private masterGain: GainNode | null = null;
  private buffers = new Map<SfxKey, AudioBuffer>();
  private loadingPromises = new Map<SfxKey, Promise<AudioBuffer | null>>();
  private failedKeys = new Set<SfxKey>();
  private lastPlayedAt = new Map<SfxKey, number>();
  private lastSliceIndex = new Map<SfxKey, number>();

  private unlocked = false;
  private preloadStarted = false;
  private _muted = false;
  private listenersBound = false;

  constructor() {
    this.bindFirstGestureUnlock();
  }

  public get muted(): boolean {
    return this._muted;
  }

  public set muted(value: boolean) {
    this._muted = Boolean(value);
    if (this.masterGain && this.ctx) {
      try {
        this.masterGain.gain.setTargetAtTime(this._muted ? 0 : 0.94, this.ctx.currentTime, 0.02);
      } catch {
        // Ignore AudioContext state error
      }
    }
  }

  public isUnlocked(): boolean {
    return this.unlocked;
  }

  public isLoaded(key: SfxKey): boolean {
    return this.buffers.has(key);
  }

  private getOrCreateContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
        const compressor = this.ctx.createDynamicsCompressor();
        compressor.threshold.value = -12;
        compressor.knee.value = 16;
        compressor.ratio.value = 4.5;
        compressor.attack.value = 0.003;
        compressor.release.value = 0.14;

        const masterGain = this.ctx.createGain();
        masterGain.gain.value = this._muted ? 0 : 0.94;
        masterGain.connect(compressor);
        compressor.connect(this.ctx.destination);

        this.compressor = compressor;
        this.masterGain = masterGain;
      } catch {
        this.ctx = null;
        return null;
      }
    }
    return this.ctx;
  }

  private bindFirstGestureUnlock(): void {
    if (this.listenersBound || typeof window === 'undefined') return;
    this.listenersBound = true;

    const events = ['pointerdown', 'touchstart', 'mousedown', 'click', 'keydown'] as const;
    const onFirstGesture = () => {
      void this.unlock().then((ok) => {
        if (ok) {
          for (const ev of events) {
            window.removeEventListener(ev, onFirstGesture, true);
          }
        }
      });
    };

    for (const ev of events) {
      window.addEventListener(ev, onFirstGesture, { capture: true, passive: true });
    }
  }

  /**
   * Unlocks Web Audio on the first user click/tap and kicks off non-blocking preload of all 18 SFX.
   */
  public async unlock(): Promise<boolean> {
    const ctx = this.getOrCreateContext();
    if (!ctx) return false;

    try {
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      if (!this.unlocked && ctx.state === 'running') {
        const silent = ctx.createBuffer(1, 1, ctx.sampleRate);
        const src = ctx.createBufferSource();
        src.buffer = silent;
        src.connect(ctx.destination);
        src.start(0);
        this.unlocked = true;
      }
    } catch {
      // Browser blocked autoplay before user gesture; keep listeners active and retry next tap
      return false;
    }

    if (ctx.state === 'running') {
      this.unlocked = true;
      if (!this.preloadStarted) {
        this.preloadStarted = true;
        void this.preloadAll();
      }
      return true;
    }
    return false;
  }

  public async preloadAll(): Promise<void> {
    if (typeof window === 'undefined' || typeof fetch === 'undefined') return;
    this.preloadStarted = true;
    await Promise.allSettled(ALL_SFX_KEYS.map((key) => this.loadSound(key)));
  }

  public async loadSound(key: SfxKey): Promise<AudioBuffer | null> {
    const cached = this.buffers.get(key);
    if (cached) return cached;

    const inFlight = this.loadingPromises.get(key);
    if (inFlight) return inFlight;

    const promise = (async (): Promise<AudioBuffer | null> => {
      const ctx = this.getOrCreateContext();
      if (!ctx || typeof fetch === 'undefined') return null;

      const def = SFX_MANIFEST[key];
      const candidates =
        def.url === def.fallbackUrl ? [def.url] : [def.url, def.fallbackUrl];

      for (const candidateUrl of candidates) {
        const controller =
          typeof AbortController !== 'undefined' ? new AbortController() : null;
        const timer =
          controller !== null
            ? window.setTimeout(() => controller.abort(), 12000)
            : null;
        try {
          const res = await fetch(candidateUrl, {
            mode: 'cors',
            cache: 'default',
            signal: controller?.signal,
          });
          if (!res.ok) continue;
          const arrayBuf = await res.arrayBuffer();
          const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
          this.buffers.set(key, decoded);
          this.failedKeys.delete(key);
          return decoded;
        } catch {
          // Try next candidate URL or degrade gracefully without stalling gameplay
        } finally {
          if (timer !== null) {
            window.clearTimeout(timer);
          }
        }
      }

      this.failedKeys.add(key);
      return null;
    })();

    this.loadingPromises.set(key, promise);
    try {
      return await promise;
    } finally {
      this.loadingPromises.delete(key);
    }
  }

  private pickSlice(key: SfxKey, def: SfxDefinition): SfxSlice | null {
    const slices = def.slices;
    if (!slices || slices.length === 0) return null;
    const prev = this.lastSliceIndex.get(key) ?? -1;
    let nextIdx = (prev + 1) % slices.length;
    if (slices.length > 2) {
      const candidates: number[] = [];
      for (let i = 0; i < slices.length; i++) {
        if (i !== prev) candidates.push(i);
      }
      nextIdx = candidates[Math.floor(Math.random() * candidates.length)] ?? 0;
    }
    this.lastSliceIndex.set(key, nextIdx);
    return slices[nextIdx];
  }

  /**
   * Plays an SFX overlapping concurrently with subtle playbackRate variation (0.94–1.06),
   * calibrated buffer trimming, and smooth fade-in/fade-out envelopes.
   */
  public playSfx(key: SfxKey, options?: PlaySfxOptions): boolean {
    if (this._muted) return false;
    const def = SFX_MANIFEST[key];
    if (!def) return false;

    const ctx = this.getOrCreateContext();
    if (!ctx) return false;

    if (ctx.state === 'suspended') {
      void this.unlock();
    }

    const buffer = this.buffers.get(key);
    if (!buffer) {
      if (!this.failedKeys.has(key)) {
        void this.loadSound(key);
      }
      return false;
    }

    const minInterval = options?.cooldownMs ?? def.minIntervalMs ?? 0;
    if (minInterval > 0) {
      const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const prev = this.lastPlayedAt.get(key) ?? 0;
      if (nowMs - prev < minInterval) return false;
      this.lastPlayedAt.set(key, nowMs);
    }

    try {
      const src = ctx.createBufferSource();
      src.buffer = buffer;

      let rate = options?.playbackRate;
      if (typeof rate !== 'number' || !Number.isFinite(rate)) {
        const [minRate, maxRate] = def.pitchRange;
        rate =
          minRate === maxRate
            ? minRate
            : minRate + Math.random() * (maxRate - minRate);
      }
      const clampedRate = Math.max(0.5, Math.min(2.0, rate));
      src.playbackRate.value = clampedRate;

      const slice =
        options?.offset === undefined && options?.duration === undefined
          ? this.pickSlice(key, def)
          : null;
      const rawOffset = options?.offset ?? slice?.offset ?? def.offset ?? 0;
      const safeOffset = Math.max(0, Math.min(Math.max(0, buffer.duration - 0.04), rawOffset));
      const remainingBuf = Math.max(0.02, buffer.duration - safeOffset);
      const targetBufDuration = options?.duration ?? slice?.duration ?? def.duration ?? remainingBuf;
      const playBufDuration = Math.max(0.02, Math.min(remainingBuf, targetBufDuration));
      const wallDuration = playBufDuration / clampedRate;

      const targetVol = Math.max(0, Math.min(1.5, options?.volume ?? def.defaultVolume));
      const gain = ctx.createGain();
      const startTime = ctx.currentTime;
      const fadeIn =
        safeOffset > 0.005 ? Math.min(def.fadeInSec ?? 0.004, wallDuration * 0.25) : 0;
      const fadeOut = Math.min(def.fadeOutSec ?? 0.035, wallDuration * 0.45);

      if (fadeIn > 0.0005) {
        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.linearRampToValueAtTime(targetVol, startTime + fadeIn);
      } else {
        gain.gain.setValueAtTime(targetVol, startTime);
      }

      if (fadeOut > 0.001 && wallDuration > fadeIn + fadeOut) {
        gain.gain.setValueAtTime(targetVol, startTime + wallDuration - fadeOut);
        gain.gain.linearRampToValueAtTime(0.0001, startTime + wallDuration);
      }

      src.connect(gain);

      const pan = options?.pan ?? 0;
      let tail: AudioNode = gain;
      if (Math.abs(pan) > 0.02 && typeof ctx.createStereoPanner === 'function') {
        const panner = ctx.createStereoPanner();
        panner.pan.value = Math.max(-1, Math.min(1, pan));
        tail.connect(panner);
        tail = panner;
      }

      tail.connect(this.masterGain ?? ctx.destination);
      src.onended = () => {
        try {
          src.disconnect();
          gain.disconnect();
          if (tail !== gain) tail.disconnect();
        } catch {
          // Ignore cleanup errors
        }
      };

      src.start(startTime, safeOffset, playBufDuration);
      return true;
    } catch {
      return false;
    }
  }
}

export const soundManager = new SoundManager();

export function playSfx(key: SfxKey, options?: PlaySfxOptions): boolean {
  return soundManager.playSfx(key, options);
}
