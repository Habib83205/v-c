import type { ExpressionId } from '../../../shared/types';

const SFX_STORAGE_KEY = 'vnc_sfx_on_v3';
const BGM_STORAGE_KEY = 'vnc_bgm_on_v3';
const VOLUME_STORAGE_KEY = 'vnc_audio_volumes_v1';

const SFX_VERSION = 'v3';

export type SfxName =
  | 'haha'
  | 'giggle'
  | 'evil_laugh'
  | 'vine_boom'
  | 'oh_no_sting'
  | 'comic_yelp'
  | 'aye_shout'
  | 'ga_pa_da'
  | 'sad_drama'
  | 'sad_fail'
  | 'crickets'
  | 'tiptoe_rush'
  | 'boing'
  | 'quack_huh'
  | 'slap'
  | 'yay_cheer'
  | 'ding'
  | 'pop_click'
  | 'bubble_pop'
  | 'whistle_zing';

export const SFX_FILE_NAMES: readonly SfxName[] = [
  'haha',
  'giggle',
  'evil_laugh',
  'vine_boom',
  'oh_no_sting',
  'comic_yelp',
  'aye_shout',
  'ga_pa_da',
  'sad_drama',
  'sad_fail',
  'crickets',
  'tiptoe_rush',
  'boing',
  'quack_huh',
  'slap',
  'yay_cheer',
  'ding',
  'pop_click',
  'bubble_pop',
  'whistle_zing',
] as const;

export interface AudioSettings {
  soundEnabled: boolean;
  bgmEnabled: boolean;
  masterVolume: number; // 0..100
  sfxVolume: number; // 0..100
  bgmVolume: number; // 0..100 (default subtle 25%)
}

const DEFAULT_VOLUMES = {
  masterVolume: 85,
  sfxVolume: 85,
  bgmVolume: 25,
};

const SFX_URLS: Record<SfxName, string> = {
  haha: `/assets/sfx/haha.mp3?${SFX_VERSION}`,
  giggle: `/assets/sfx/giggle.mp3?${SFX_VERSION}`,
  evil_laugh: `/assets/sfx/evil_laugh.mp3?${SFX_VERSION}`,
  vine_boom: `/assets/sfx/vine_boom.mp3?${SFX_VERSION}`,
  oh_no_sting: `/assets/sfx/oh_no_sting.mp3?${SFX_VERSION}`,
  comic_yelp: `/assets/sfx/comic_yelp.mp3?${SFX_VERSION}`,
  aye_shout: `/assets/sfx/aye_shout.mp3?${SFX_VERSION}`,
  ga_pa_da: `/assets/sfx/ga_pa_da.mp3?${SFX_VERSION}`,
  sad_drama: `/assets/sfx/sad_drama.mp3?${SFX_VERSION}`,
  sad_fail: `/assets/sfx/sad_fail.mp3?${SFX_VERSION}`,
  crickets: `/assets/sfx/crickets.mp3?${SFX_VERSION}`,
  tiptoe_rush: `/assets/sfx/tiptoe_rush.mp3?${SFX_VERSION}`,
  boing: `/assets/sfx/boing.mp3?${SFX_VERSION}`,
  quack_huh: `/assets/sfx/quack_huh.mp3?${SFX_VERSION}`,
  slap: `/assets/sfx/slap.mp3?${SFX_VERSION}`,
  yay_cheer: `/assets/sfx/yay_cheer.mp3?${SFX_VERSION}`,
  ding: `/assets/sfx/ding.mp3?${SFX_VERSION}`,
  pop_click: `/assets/sfx/pop_click.mp3?${SFX_VERSION}`,
  bubble_pop: `/assets/sfx/bubble_pop.mp3?${SFX_VERSION}`,
  whistle_zing: `/assets/sfx/whistle_zing.mp3?${SFX_VERSION}`,
};

function clampPct(v: unknown, fallback: number): number {
  if (typeof v !== 'number' || Number.isNaN(v)) return fallback;
  return Math.max(0, Math.min(100, Math.round(v)));
}

/**
 * Dual-Bus Web Audio API Sound Engine:
 * - Dedicated Master, SFX, and Subtle Ambient BGM GainNodes (real-time slider control!).
 * - 20 pre-decoded loud comedy MP3 SFX clips with 0ms latency & automatic first-gesture unlock.
 * - Continuous, warm, low-pass-filtered Lo-Fi studio ambient chord pad that runs subtly in the background.
 */
class SoundEngine {
  private sfxEnabled = true;
  private bgmEnabled = true;
  private masterVolume = DEFAULT_VOLUMES.masterVolume;
  private sfxVolume = DEFAULT_VOLUMES.sfxVolume;
  private bgmVolume = DEFAULT_VOLUMES.bgmVolume;

  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxBusGain: GainNode | null = null;
  private bgmBusGain: GainNode | null = null;
  private bgmLowpass: BiquadFilterNode | null = null;

  private decodedBuffers = new Map<SfxName, AudioBuffer>();
  private loadingPromises = new Map<SfxName, Promise<AudioBuffer | null>>();

  private activeExpressionSource: AudioBufferSourceNode | null = null;
  private activeExpressionHtmlAudio: HTMLAudioElement | null = null;
  private activeSfxNodes = new Set<{ source: AudioBufferSourceNode; gain: GainNode }>();
  private activeHtmlAudios = new Set<HTMLAudioElement>();
  private pendingSfxTimers = new Set<number>();
  private sfxEpoch = 0;
  private preloaded = false;
  private unlockBound = false;
  private expressionStep = 0;

  private bgmTimer: number | null = null;
  private bgmChordStep = 0;
  private bgmRunning = false;
  private listeners = new Set<(settings: AudioSettings) => void>();

  constructor() {
    if (typeof window !== 'undefined') {
      const savedSfx = window.localStorage.getItem(SFX_STORAGE_KEY);
      if (savedSfx !== null) this.sfxEnabled = savedSfx === 'true';

      const savedBgm = window.localStorage.getItem(BGM_STORAGE_KEY);
      if (savedBgm !== null) this.bgmEnabled = savedBgm === 'true';

      try {
        const rawVol = window.localStorage.getItem(VOLUME_STORAGE_KEY);
        if (rawVol) {
          const parsed = JSON.parse(rawVol) as Partial<AudioSettings>;
          this.masterVolume = clampPct(parsed.masterVolume, DEFAULT_VOLUMES.masterVolume);
          this.sfxVolume = clampPct(parsed.sfxVolume, DEFAULT_VOLUMES.sfxVolume);
          this.bgmVolume = clampPct(parsed.bgmVolume, DEFAULT_VOLUMES.bgmVolume);
        }
      } catch {
        // Use defaults
      }

      this.bindGestureUnlock();
    }
  }

  public subscribe(fn: (settings: AudioSettings) => void): () => void {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private emitChange(): void {
    const snap = this.getSettings();
    this.listeners.forEach((fn) => fn(snap));
  }

  private saveVolumes(): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(
        VOLUME_STORAGE_KEY,
        JSON.stringify({
          masterVolume: this.masterVolume,
          sfxVolume: this.sfxVolume,
          bgmVolume: this.bgmVolume,
        })
      );
    } catch {
      // ignore
    }
  }

  private syncGainNodes(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.masterGain) {
      const m = this.masterVolume / 100;
      this.masterGain.gain.setTargetAtTime(m, now, 0.02);
    }
    if (this.sfxBusGain) {
      const s = this.sfxEnabled ? this.sfxVolume / 100 : 0;
      this.sfxBusGain.gain.setTargetAtTime(s, now, 0.02);
    }
    if (this.bgmBusGain) {
      // Keep BGM naturally subtle: 100% slider = smooth ambient ceiling (0.42 internal gain)
      const b = this.bgmEnabled ? (this.bgmVolume / 100) * 0.42 : 0;
      this.bgmBusGain.gain.setTargetAtTime(b, now, 0.05);
    }
  }

  private bindGestureUnlock(): void {
    if (this.unlockBound || typeof window === 'undefined') return;
    this.unlockBound = true;

    const unlock = () => {
      const ctx = this.ensureContext();
      if (ctx && ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }
      this.preloadAll();
      // Gently start continuous subtle ambient BGM on first interaction if enabled
      if (this.bgmEnabled && this.bgmVolume > 0 && this.masterVolume > 0 && !this.bgmRunning) {
        this.bgmRunning = true;
        this.startBgmLoop();
      }
    };

    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    window.addEventListener('click', unlock, { passive: true });
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.sfxBusGain = this.ctx.createGain();
      this.bgmBusGain = this.ctx.createGain();

      // Warm low-pass filter on BGM bus so ambient chords stay velvety and subtle
      this.bgmLowpass = this.ctx.createBiquadFilter();
      this.bgmLowpass.type = 'lowpass';
      this.bgmLowpass.frequency.value = 780;
      this.bgmLowpass.Q.value = 0.7;

      this.sfxBusGain.connect(this.masterGain);
      this.bgmBusGain.connect(this.bgmLowpass);
      this.bgmLowpass.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.syncGainNodes();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private async loadBuffer(name: SfxName): Promise<AudioBuffer | null> {
    const cached = this.decodedBuffers.get(name);
    if (cached) return cached;

    const inflight = this.loadingPromises.get(name);
    if (inflight) return inflight;

    const promise = (async () => {
      try {
        const ctx = this.ensureContext();
        if (!ctx) return null;
        const res = await fetch(SFX_URLS[name]);
        if (!res.ok) return null;
        const arrayBuf = await res.arrayBuffer();
        const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
        this.decodedBuffers.set(name, decoded);
        return decoded;
      } catch {
        return null;
      } finally {
        this.loadingPromises.delete(name);
      }
    })();

    this.loadingPromises.set(name, promise);
    return promise;
  }

  public preloadAll(): void {
    if (this.preloaded || typeof window === 'undefined') return;
    this.preloaded = true;

    SFX_FILE_NAMES.forEach((name) => {
      void this.loadBuffer(name);
    });
  }

  public getSettings(): AudioSettings {
    return {
      soundEnabled: this.sfxEnabled,
      bgmEnabled: this.bgmEnabled,
      masterVolume: this.masterVolume,
      sfxVolume: this.sfxVolume,
      bgmVolume: this.bgmVolume,
    };
  }

  public isEnabled(): boolean {
    return this.sfxEnabled;
  }

  public isBgmEnabled(): boolean {
    return this.bgmEnabled;
  }

  public setMasterVolume(pct: number): void {
    this.masterVolume = clampPct(pct, this.masterVolume);
    this.saveVolumes();
    this.ensureContext();
    this.syncGainNodes();
    if (this.masterVolume > 0 && this.bgmEnabled && this.bgmVolume > 0 && !this.bgmRunning) {
      this.bgmRunning = true;
      this.startBgmLoop();
    }
    this.emitChange();
  }

  public setSfxVolume(pct: number): void {
    this.sfxVolume = clampPct(pct, this.sfxVolume);
    if (this.sfxVolume > 0 && !this.sfxEnabled) {
      this.sfxEnabled = true;
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(SFX_STORAGE_KEY, 'true');
      }
    }
    this.saveVolumes();
    this.ensureContext();
    this.syncGainNodes();
    this.emitChange();
  }

  public setBgmVolume(pct: number): void {
    this.bgmVolume = clampPct(pct, this.bgmVolume);
    if (this.bgmVolume > 0 && !this.bgmEnabled) {
      this.bgmEnabled = true;
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(BGM_STORAGE_KEY, 'true');
      }
    }
    this.saveVolumes();
    this.ensureContext();
    this.syncGainNodes();
    if (this.bgmEnabled && this.bgmVolume > 0 && this.masterVolume > 0) {
      this.bgmRunning = true;
      this.startBgmLoop();
    } else {
      this.stopBgmLoop();
    }
    this.emitChange();
  }

  public setEnabled(value: boolean): void {
    this.sfxEnabled = value;
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(SFX_STORAGE_KEY, String(value));
    }
    this.ensureContext();
    this.syncGainNodes();
    if (!value) {
      this.stopAllSfx();
    } else {
      this.preloadAll();
      this.playClip('ding', 0.8);
    }
    this.emitChange();
  }

  public setBgmEnabled(value: boolean): void {
    this.bgmEnabled = value;
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(BGM_STORAGE_KEY, String(value));
    }
    this.ensureContext();
    this.syncGainNodes();
    if (value && this.bgmVolume > 0 && this.masterVolume > 0) {
      this.bgmRunning = true;
      this.startBgmLoop();
    } else {
      this.stopBgmLoop();
    }
    this.emitChange();
  }

  public startBgmIfAllowed(): void {
    this.ensureContext();
    this.preloadAll();
    this.bgmRunning = true;
    if (this.bgmEnabled && this.bgmVolume > 0 && this.masterVolume > 0) {
      this.startBgmLoop();
    }
  }

  public stopBgm(): void {
    this.bgmRunning = false;
    this.stopBgmLoop();
  }

  /**
   * Immediately silences all active and queued SFX (without touching subtle ambient BGM).
   * Call on question/screen transitions so reaction clips never bleed into the next question.
   */
  public stopAllSfx(): void {
    this.sfxEpoch++;

    // Cancel any delayed SFX timers not yet fired
    if (typeof window !== 'undefined') {
      this.pendingSfxTimers.forEach((id) => window.clearTimeout(id));
    }
    this.pendingSfxTimers.clear();

    // Smoothly mute & stop every active Web Audio SFX buffer source (prevents speaker pop)
    const now = this.ctx?.currentTime ?? 0;
    this.activeSfxNodes.forEach((entry) => {
      try {
        if (this.ctx) {
          entry.gain.gain.cancelScheduledValues(now);
          entry.gain.gain.setValueAtTime(entry.gain.gain.value, now);
          entry.gain.gain.linearRampToValueAtTime(0.0001, now + 0.018);
          entry.source.stop(now + 0.02);
        } else {
          entry.source.stop();
        }
      } catch {
        // ignore if already ended
      }
    });
    this.activeSfxNodes.clear();

    // Stop any active HTMLAudioElement fallbacks
    this.activeHtmlAudios.forEach((audio) => {
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch {
        // ignore
      }
    });
    this.activeHtmlAudios.clear();

    this.activeExpressionSource = null;
    this.activeExpressionHtmlAudio = null;
  }

  private stopExpressionSfx(): void {
    if (this.activeExpressionSource) {
      try {
        this.activeExpressionSource.stop();
        this.activeExpressionSource.disconnect();
      } catch {
        // ignore if already ended
      }
      this.activeExpressionSource = null;
    }
    if (this.activeExpressionHtmlAudio) {
      try {
        this.activeExpressionHtmlAudio.pause();
        this.activeExpressionHtmlAudio.currentTime = 0;
      } catch {
        // ignore
      }
      this.activeExpressionHtmlAudio = null;
    }
  }

  private playBufferNow(
    ctx: AudioContext,
    buffer: AudioBuffer,
    volume: number,
    delayMs: number,
    exclusive: boolean,
    epoch: number
  ): void {
    if (epoch !== this.sfxEpoch) return;
    if (!this.sfxEnabled || this.masterVolume <= 0 || this.sfxVolume <= 0) return;
    if (exclusive) {
      this.stopExpressionSfx();
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const gain = ctx.createGain();
    gain.gain.value = Math.max(0, Math.min(1.4, volume));

    source.connect(gain);
    gain.connect(this.sfxBusGain ?? this.masterGain ?? ctx.destination);

    const entry = { source, gain };
    this.activeSfxNodes.add(entry);

    if (exclusive) {
      this.activeExpressionSource = source;
    }

    source.onended = () => {
      this.activeSfxNodes.delete(entry);
      if (this.activeExpressionSource === source) {
        this.activeExpressionSource = null;
      }
      try {
        source.disconnect();
        gain.disconnect();
      } catch {
        // ignore
      }
    };

    const startAt = ctx.currentTime + Math.max(0, delayMs) / 1000;
    source.start(startAt);
  }

  private playHtmlFallback(
    name: SfxName,
    volume: number,
    delayMs: number,
    exclusive: boolean,
    epoch: number
  ): void {
    if (epoch !== this.sfxEpoch) return;
    if (!this.sfxEnabled || this.masterVolume <= 0 || this.sfxVolume <= 0 || typeof window === 'undefined') {
      return;
    }

    const effectiveVol = Math.max(
      0,
      Math.min(1, volume * (this.masterVolume / 100) * (this.sfxVolume / 100))
    );

    const run = () => {
      if (epoch !== this.sfxEpoch || !this.sfxEnabled) return;
      try {
        if (exclusive) {
          this.stopExpressionSfx();
        }
        const audio = new Audio(SFX_URLS[name]);
        audio.volume = effectiveVol;
        this.activeHtmlAudios.add(audio);
        audio.addEventListener(
          'ended',
          () => {
            this.activeHtmlAudios.delete(audio);
            if (this.activeExpressionHtmlAudio === audio) {
              this.activeExpressionHtmlAudio = null;
            }
          },
          { once: true }
        );
        if (exclusive) {
          this.activeExpressionHtmlAudio = audio;
        }
        void audio.play().catch(() => {
          this.activeHtmlAudios.delete(audio);
        });
      } catch {
        // ignore
      }
    };

    if (delayMs > 0) {
      const tid = window.setTimeout(() => {
        this.pendingSfxTimers.delete(tid);
        run();
      }, delayMs);
      this.pendingSfxTimers.add(tid);
    } else {
      run();
    }
  }

  public playClip(name: SfxName, volume = 0.9, delayMs = 0, exclusive = false): void {
    if (!this.sfxEnabled || this.masterVolume <= 0 || this.sfxVolume <= 0 || typeof window === 'undefined') {
      return;
    }
    this.preloadAll();
    const epoch = this.sfxEpoch;

    const ctx = this.ensureContext();
    if (!ctx) {
      this.playHtmlFallback(name, volume, delayMs, exclusive, epoch);
      return;
    }

    const playWithBuffer = (buffer: AudioBuffer) => {
      if (epoch !== this.sfxEpoch || !this.sfxEnabled) return;
      if (ctx.state === 'suspended') {
        void ctx
          .resume()
          .then(() => this.playBufferNow(ctx, buffer, volume, delayMs, exclusive, epoch))
          .catch(() => this.playHtmlFallback(name, volume, delayMs, exclusive, epoch));
      } else {
        this.playBufferNow(ctx, buffer, volume, delayMs, exclusive, epoch);
      }
    };

    const cached = this.decodedBuffers.get(name);
    if (cached) {
      playWithBuffer(cached);
      return;
    }

    void this.loadBuffer(name).then((buf) => {
      if (epoch !== this.sfxEpoch) return;
      if (buf) {
        playWithBuffer(buf);
      } else {
        this.playHtmlFallback(name, volume, delayMs, exclusive, epoch);
      }
    });
  }

  private pickVariant(choices: SfxName[]): SfxName {
    const idx = this.expressionStep % choices.length;
    this.expressionStep++;
    return choices[idx];
  }

  // ==================== UI & GAME EVENT SFX ====================

  public playClick(): void {
    this.playClip('pop_click', 0.72);
  }

  public playHoverPop(): void {
    this.playClip('bubble_pop', 0.45);
  }

  public playOptionLock(): void {
    this.playClip('pop_click', 0.78);
  }

  public playCharacterPop(): void {
    this.playClip('slap', 0.75, 10);
  }

  public playCorporateApproved(): void {
    this.playClip('ding', 0.92, 0);
    this.playClip('yay_cheer', 0.92, 150, true);
  }

  public playLogicalWrong(): void {
    this.playClip('slap', 0.78, 0);
  }

  public playTransition(): void {
    this.playClip('whistle_zing', 0.6);
  }

  public playAchievement(): void {
    this.playClip('ding', 0.88, 0);
    this.playClip('yay_cheer', 0.94, 160, true);
  }

  public playExpressionCue(expression: ExpressionId): void {
    switch (expression) {
      case 'laughing':
        this.playClip('haha', 1.05, 110, true);
        break;
      case 'sarcastic_smirk':
        this.playClip(this.pickVariant(['quack_huh', 'vine_boom', 'boing']), 0.92, 120, true);
        break;
      case 'shocked':
        this.playClip(this.pickVariant(['oh_no_sting', 'comic_yelp']), 0.94, 100, true);
        break;
      case 'funny_angry':
        this.playClip(this.pickVariant(['aye_shout', 'comic_yelp']), 0.92, 110, true);
        break;
      case 'facepalm':
        this.playClip(this.pickVariant(['sad_drama', 'sad_fail']), 0.92, 120, true);
        break;
      case 'thinking':
        this.playClip('crickets', 0.9, 130, true);
        break;
      case 'sipping_tea':
        this.playClip('ga_pa_da', 0.94, 110, true);
        break;
      case 'clapping_sarcastic':
        this.playClip(this.pickVariant(['boing', 'giggle']), 0.92, 120, true);
        break;
      case 'mic_drop_cool':
        this.playClip('vine_boom', 0.96, 90, true);
        break;
      case 'evil_plotting':
        this.playClip('evil_laugh', 0.94, 110, true);
        break;
      case 'checking_watch':
        this.playClip('tiptoe_rush', 0.9, 110, true);
        break;
      case 'celebrating_hype':
        this.playClip('yay_cheer', 0.94, 100, true);
        break;
    }
  }

  // ==================== CONTINUOUS SUBTLE LO-FI STUDIO AMBIENT BGM ====================

  private startBgmLoop(): void {
    if (this.bgmTimer !== null || typeof window === 'undefined') return;
    this.ensureContext();
    this.syncGainNodes();

    // Soft, chill lo-fi studio Rhodes chord progression (Fmaj7 -> Em7 -> Dm7 -> Cmaj7)
    const chords: number[][] = [
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [164.81, 196.0, 246.94, 293.66], // Em7
      [146.83, 174.61, 220.0, 261.63], // Dm7
      [130.81, 196.0, 246.94, 329.63], // Cmaj7
    ];

    const triggerPadChord = () => {
      if (!this.bgmEnabled || this.bgmVolume <= 0 || this.masterVolume <= 0) return;
      const ctx = this.ensureContext();
      if (!ctx || ctx.state !== 'running') return;

      const chord = chords[this.bgmChordStep % chords.length];
      this.bgmChordStep++;

      chord.forEach((freq, idx) => {
        // Gentle strum stagger + velvety 2.4s overlapping sine/triangle pad
        this.playSubtlePadTone(
          ctx,
          freq,
          2.6,
          idx === 0 ? 'triangle' : 'sine',
          idx === 0 ? 0.042 : 0.022,
          idx * 0.045
        );
      });
    };

    // Start gently immediately, then softly crossfade chords every 2.2 seconds continuously
    triggerPadChord();
    this.bgmTimer = window.setInterval(triggerPadChord, 2200);
  }

  private playSubtlePadTone(
    ctx: AudioContext,
    freq: number,
    dur: number,
    type: OscillatorType,
    peakGain: number,
    delaySec: number
  ): void {
    const start = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);

    // Ultra-smooth ambient envelope (slow 0.45s fade-in, silky release — zero clicks or harshness)
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peakGain, start + 0.45);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    osc.connect(gain);
    gain.connect(this.bgmBusGain ?? this.masterGain ?? ctx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.05);
  }

  private stopBgmLoop(): void {
    if (this.bgmTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

export const soundEngine = new SoundEngine();
