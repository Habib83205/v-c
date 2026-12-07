import type { ExpressionId } from '../../../shared/types';

// Versioned keys reset any stale muted state from earlier builds so audio starts ON cleanly
const SFX_STORAGE_KEY = 'vnc_sfx_on_v3';
const BGM_STORAGE_KEY = 'vnc_bgm_on_v3';

// Cache-bust query so browsers immediately fetch the newly loud-mastered, zero-silence MP3 clips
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

/**
 * Bulletproof Web Audio API Comedy Sound Engine:
 * - Pre-fetches and decodes all 20 loud-mastered MP3 comedy SFX into memory AudioBuffers.
 * - Unlocks AudioContext automatically on the very first pointer/key gesture anywhere in the app.
 * - Schedules SFX with sample-accurate Web Audio timing (zero setTimeout autoplay rejection,
 *   zero cloneNode(true) stalls, instant overlapping playback!).
 * - Falls back cleanly to direct HTMLAudioElement playback if Web Audio is unavailable.
 */
class SoundEngine {
  private sfxEnabled = true;
  private bgmEnabled = true;

  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private decodedBuffers = new Map<SfxName, AudioBuffer>();
  private loadingPromises = new Map<SfxName, Promise<AudioBuffer | null>>();

  private activeExpressionSource: AudioBufferSourceNode | null = null;
  private activeExpressionHtmlAudio: HTMLAudioElement | null = null;
  private preloaded = false;
  private unlockBound = false;
  private expressionStep = 0;

  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private bgmRunning = false;

  constructor() {
    if (typeof window !== 'undefined') {
      const savedSfx = window.localStorage.getItem(SFX_STORAGE_KEY);
      if (savedSfx !== null) this.sfxEnabled = savedSfx === 'true';

      const savedBgm = window.localStorage.getItem(BGM_STORAGE_KEY);
      if (savedBgm !== null) this.bgmEnabled = savedBgm === 'true';

      this.bindGestureUnlock();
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
      this.masterGain.gain.value = 1.0;
      this.masterGain.connect(this.ctx.destination);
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

    // Decode all 20 comedy MP3 clips eagerly into memory so first click is instant
    SFX_FILE_NAMES.forEach((name) => {
      void this.loadBuffer(name);
    });
  }

  public isEnabled(): boolean {
    return this.sfxEnabled;
  }

  public isBgmEnabled(): boolean {
    return this.bgmEnabled;
  }

  public setEnabled(value: boolean): void {
    this.sfxEnabled = value;
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(SFX_STORAGE_KEY, String(value));
    }
    if (!value) {
      this.stopExpressionSfx();
      this.stopBgmLoop();
    } else {
      this.ensureContext();
      this.preloadAll();
      this.playClip('ding', 0.85);
      if (this.bgmEnabled && this.bgmRunning) {
        this.startBgmLoop();
      }
    }
  }

  public setBgmEnabled(value: boolean): void {
    this.bgmEnabled = value;
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(BGM_STORAGE_KEY, String(value));
    }
    if (value && this.sfxEnabled) {
      this.ensureContext();
      this.bgmRunning = true;
      this.startBgmLoop();
    } else {
      this.stopBgmLoop();
    }
  }

  public startBgmIfAllowed(): void {
    this.ensureContext();
    this.preloadAll();
    this.bgmRunning = true;
    if (this.sfxEnabled && this.bgmEnabled) {
      this.startBgmLoop();
    }
  }

  public stopBgm(): void {
    this.bgmRunning = false;
    this.stopBgmLoop();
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
    exclusive: boolean
  ): void {
    if (!this.sfxEnabled) return;
    if (exclusive) {
      this.stopExpressionSfx();
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const gain = ctx.createGain();
    gain.gain.value = Math.max(0, Math.min(1.5, volume));

    source.connect(gain);
    gain.connect(this.masterGain ?? ctx.destination);

    if (exclusive) {
      this.activeExpressionSource = source;
      source.onended = () => {
        if (this.activeExpressionSource === source) {
          this.activeExpressionSource = null;
        }
      };
    }

    const startAt = ctx.currentTime + Math.max(0, delayMs) / 1000;
    source.start(startAt);
  }

  private playHtmlFallback(name: SfxName, volume: number, delayMs: number, exclusive: boolean): void {
    if (!this.sfxEnabled || typeof window === 'undefined') return;

    const run = () => {
      if (!this.sfxEnabled) return;
      try {
        if (exclusive) {
          this.stopExpressionSfx();
        }
        const audio = new Audio(SFX_URLS[name]);
        audio.volume = Math.max(0, Math.min(1, volume));
        if (exclusive) {
          this.activeExpressionHtmlAudio = audio;
        }
        void audio.play().catch(() => {});
      } catch {
        // ignore
      }
    };

    if (delayMs > 0) {
      window.setTimeout(run, delayMs);
    } else {
      run();
    }
  }

  /**
   * Plays a loud, mastered comedy MP3 clip via Web Audio API AudioBufferSourceNode
   * (zero delay, zero autoplay drops) with automatic HTMLAudio fallback.
   */
  public playClip(name: SfxName, volume = 0.95, delayMs = 0, exclusive = false): void {
    if (!this.sfxEnabled || typeof window === 'undefined') return;
    this.preloadAll();

    const ctx = this.ensureContext();
    if (!ctx) {
      this.playHtmlFallback(name, volume, delayMs, exclusive);
      return;
    }

    const playWithBuffer = (buffer: AudioBuffer) => {
      if (!this.sfxEnabled) return;
      if (ctx.state === 'suspended') {
        void ctx
          .resume()
          .then(() => this.playBufferNow(ctx, buffer, volume, delayMs, exclusive))
          .catch(() => this.playHtmlFallback(name, volume, delayMs, exclusive));
      } else {
        this.playBufferNow(ctx, buffer, volume, delayMs, exclusive);
      }
    };

    const cached = this.decodedBuffers.get(name);
    if (cached) {
      playWithBuffer(cached);
      return;
    }

    // Buffer still downloading on very first click — decode & play immediately (or fallback to HTMLAudio)
    void this.loadBuffer(name).then((buf) => {
      if (buf) {
        playWithBuffer(buf);
      } else {
        this.playHtmlFallback(name, volume, delayMs, exclusive);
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
    this.playClip('pop_click', 0.78);
  }

  public playHoverPop(): void {
    this.playClip('bubble_pop', 0.5);
  }

  public playOptionLock(): void {
    this.playClip('pop_click', 0.82);
  }

  public playCharacterPop(): void {
    // Crisp cartoon slap hits right on entrance; signature expression SFX follows cleanly
    this.playClip('slap', 0.78, 10);
  }

  public playCorporateApproved(): void {
    this.playClip('ding', 0.98, 0);
    this.playClip('yay_cheer', 0.96, 150, true);
  }

  public playLogicalWrong(): void {
    this.playClip('slap', 0.82, 0);
  }

  public playTransition(): void {
    this.playClip('whistle_zing', 0.65);
  }

  public playAchievement(): void {
    this.playClip('ding', 0.92, 0);
    this.playClip('yay_cheer', 0.98, 160, true);
  }

  /**
   * Plays the loud, unmistakable comedy MP3 SFX for each of the 12 expressions & poses!
   */
  public playExpressionCue(expression: ExpressionId): void {
    switch (expression) {
      case 'laughing':
        this.playClip('haha', 1.15, 110, true);
        break;
      case 'sarcastic_smirk':
        this.playClip(this.pickVariant(['quack_huh', 'vine_boom', 'boing']), 0.96, 120, true);
        break;
      case 'shocked':
        this.playClip(this.pickVariant(['oh_no_sting', 'comic_yelp']), 0.98, 100, true);
        break;
      case 'funny_angry':
        this.playClip(this.pickVariant(['aye_shout', 'comic_yelp']), 0.96, 110, true);
        break;
      case 'facepalm':
        this.playClip(this.pickVariant(['sad_drama', 'sad_fail']), 0.96, 120, true);
        break;
      case 'thinking':
        this.playClip('crickets', 0.95, 130, true);
        break;
      case 'sipping_tea':
        this.playClip('ga_pa_da', 0.98, 110, true);
        break;
      case 'clapping_sarcastic':
        this.playClip(this.pickVariant(['boing', 'giggle']), 0.96, 120, true);
        break;
      case 'mic_drop_cool':
        this.playClip('vine_boom', 1.0, 90, true);
        break;
      case 'evil_plotting':
        this.playClip('evil_laugh', 0.98, 110, true);
        break;
      case 'checking_watch':
        this.playClip('tiptoe_rush', 0.95, 110, true);
        break;
      case 'celebrating_hype':
        this.playClip('yay_cheer', 0.98, 100, true);
        break;
    }
  }

  // ==================== OPTIONAL QUIRKY AGENCY BACKGROUND GROOVE ====================

  private startBgmLoop(): void {
    if (this.bgmTimer !== null || typeof window === 'undefined') return;
    this.ensureContext();

    const bassPattern = [
      130.81, 0, 164.81, 0, 196.0, 0, 164.81, 0,
      146.83, 0, 174.61, 0, 196.0, 0, 146.83, 0,
    ];
    const pluckPattern = [
      523.25, 0, 0, 659.25, 0, 587.33, 523.25, 0,
      587.33, 0, 659.25, 0, 783.99, 0, 659.25, 0,
    ];

    this.bgmTimer = window.setInterval(() => {
      if (!this.sfxEnabled || !this.bgmEnabled) return;
      const ctx = this.ensureContext();
      if (!ctx || ctx.state !== 'running') return;

      const idx = this.bgmStep % bassPattern.length;
      const bass = bassPattern[idx];
      const pluck = pluckPattern[idx];

      if (bass > 0) this.playSoftBgmNote(ctx, bass, 0.16, 'triangle', 0.032);
      if (pluck > 0) this.playSoftBgmNote(ctx, pluck, 0.11, 'sine', 0.022);
      this.bgmStep++;
    }, 275);
  }

  private playSoftBgmNote(
    ctx: AudioContext,
    freq: number,
    dur: number,
    type: OscillatorType,
    vol: number
  ): void {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(this.masterGain ?? ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  private stopBgmLoop(): void {
    if (this.bgmTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

export const soundEngine = new SoundEngine();
