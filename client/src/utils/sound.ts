import type { ExpressionId } from '../../../shared/types';

const SFX_STORAGE_KEY = 'vnc_sound_enabled';
const BGM_STORAGE_KEY = 'vnc_bgm_enabled';

const SFX_VERSION = 'v2';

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
 * Dual-Engine Comedy Audio Manager:
 * - Plays 20 real, trimmed & loudness-normalized comedy MP3 clips (including haha.mp3
 *   and 19 iconic meme SFX) via preloaded HTMLAudioElement pools.
 * - Runs an optional light quirky agency background groove (BGM) via Web Audio API.
 */
class SoundEngine {
  private sfxEnabled = true;
  private bgmEnabled = true;

  private audioTemplates = new Map<SfxName, HTMLAudioElement>();
  private activeExpressionAudio: HTMLAudioElement | null = null;
  private preloaded = false;
  private expressionStep = 0;

  // Lightweight Web Audio context for optional gentle BGM groove
  private ctx: AudioContext | null = null;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private bgmRunning = false;

  constructor() {
    if (typeof window !== 'undefined') {
      const savedSfx = window.localStorage.getItem(SFX_STORAGE_KEY);
      if (savedSfx !== null) this.sfxEnabled = savedSfx === 'true';

      const savedBgm = window.localStorage.getItem(BGM_STORAGE_KEY);
      if (savedBgm !== null) this.bgmEnabled = savedBgm === 'true';
    }
  }

  public preloadAll(): void {
    if (this.preloaded || typeof window === 'undefined') return;
    this.preloaded = true;

    SFX_FILE_NAMES.forEach((name) => {
      try {
        const el = new Audio(SFX_URLS[name]);
        el.preload = 'auto';
        this.audioTemplates.set(name, el);
      } catch {
        // Ignore in non-audio environments
      }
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
      this.preloadAll();
      this.playClick();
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
      this.bgmRunning = true;
      this.startBgmLoop();
    } else {
      this.stopBgmLoop();
    }
  }

  public startBgmIfAllowed(): void {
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
    if (this.activeExpressionAudio) {
      try {
        this.activeExpressionAudio.pause();
        this.activeExpressionAudio.currentTime = 0;
      } catch {
        // ignore
      }
      this.activeExpressionAudio = null;
    }
  }

  /**
   * Plays a real comedy MP3 clip cleanly at audible volume.
   * Setting `exclusive=true` stops any previous reaction clip before playing the new one.
   */
  public playClip(name: SfxName, volume = 0.92, delayMs = 0, exclusive = false): void {
    if (!this.sfxEnabled || typeof window === 'undefined') return;
    this.preloadAll();

    const trigger = () => {
      if (!this.sfxEnabled) return;
      try {
        if (exclusive) {
          this.stopExpressionSfx();
        }
        const tpl = this.audioTemplates.get(name);
        const audio = tpl ? (tpl.cloneNode(true) as HTMLAudioElement) : new Audio(SFX_URLS[name]);
        audio.volume = Math.max(0, Math.min(1, volume));
        if (exclusive) {
          this.activeExpressionAudio = audio;
        }
        void audio.play().catch(() => {
          // Browser autoplay guard before first gesture — ignore cleanly
        });
      } catch {
        // Ignore audio errors cleanly
      }
    };

    if (delayMs > 0) {
      window.setTimeout(trigger, delayMs);
    } else {
      trigger();
    }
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
    // Crisp cartoon slap hits on entrance; signature expression SFX follows 140ms later cleanly
    this.playClip('slap', 0.72, 15);
  }

  public playCorporateApproved(): void {
    this.playClip('ding', 0.95, 0);
    this.playClip('yay_cheer', 0.92, 140, true);
  }

  public playLogicalWrong(): void {
    // Let the crisp slap entrance + signature expression meme clip own the spotlight
    this.playClip('slap', 0.78, 0);
  }

  public playTransition(): void {
    this.playClip('whistle_zing', 0.58);
  }

  public playAchievement(): void {
    this.playClip('ding', 0.85, 0);
    this.playClip('yay_cheer', 0.95, 160, true);
  }

  /**
   * Plays the matching real comedy MP3 SFX for each of the 12 expressions & poses!
   */
  public playExpressionCue(expression: ExpressionId): void {
    switch (expression) {
      case 'laughing':
        // Iconic user-provided haha.mp3 loud laugh!
        this.playClip('haha', 1.0, 120, true);
        break;
      case 'sarcastic_smirk':
        this.playClip(this.pickVariant(['quack_huh', 'vine_boom', 'boing']), 0.94, 130, true);
        break;
      case 'shocked':
        this.playClip(this.pickVariant(['oh_no_sting', 'comic_yelp']), 0.96, 110, true);
        break;
      case 'funny_angry':
        this.playClip(this.pickVariant(['aye_shout', 'comic_yelp']), 0.95, 120, true);
        break;
      case 'facepalm':
        this.playClip(this.pickVariant(['sad_drama', 'sad_fail']), 0.94, 130, true);
        break;
      case 'thinking':
        this.playClip('crickets', 0.9, 140, true);
        break;
      case 'sipping_tea':
        this.playClip('ga_pa_da', 0.95, 120, true);
        break;
      case 'clapping_sarcastic':
        this.playClip(this.pickVariant(['boing', 'giggle']), 0.94, 130, true);
        break;
      case 'mic_drop_cool':
        this.playClip('vine_boom', 1.0, 100, true);
        break;
      case 'evil_plotting':
        this.playClip('evil_laugh', 0.96, 120, true);
        break;
      case 'checking_watch':
        this.playClip('tiptoe_rush', 0.92, 120, true);
        break;
      case 'celebrating_hype':
        this.playClip('yay_cheer', 0.96, 110, true);
        break;
    }
  }

  // ==================== OPTIONAL QUIRKY AGENCY BACKGROUND GROOVE ====================

  private getBgmContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private startBgmLoop(): void {
    if (this.bgmTimer !== null || typeof window === 'undefined') return;
    this.getBgmContext();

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
      const ctx = this.getBgmContext();
      if (!ctx || ctx.state !== 'running') return;

      const idx = this.bgmStep % bassPattern.length;
      const bass = bassPattern[idx];
      const pluck = pluckPattern[idx];

      if (bass > 0) this.playSoftBgmNote(ctx, bass, 0.16, 'triangle', 0.03);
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
    gain.connect(ctx.destination);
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
