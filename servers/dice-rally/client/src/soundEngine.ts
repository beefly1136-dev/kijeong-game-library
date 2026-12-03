// Dedicated Sound & BGM Engine using our custom-synthesized WAV files

const SFX_NAMES = [
  'dice-roll',
  'step',
  'lap-bonus',
  'popup',
  'correct',
  'wrong',
  'buzzer',
  'countdown',
  'rps-reveal',
  'steal',
  'shield',
  'bonus',
  'roulette-tick',
  'roulette-win',
  'island',
  'fever',
  'emoji',
  'fanfare',
] as const;

export type SfxName = (typeof SFX_NAMES)[number];

class SoundEngine {
  private muted = false;
  private bgmEnabled = true;
  private sfxVolume = 0.78;
  private bgmVolume = 0.26;
  private currentBgmMode: 'none' | 'normal' | 'fever' = 'none';
  private bgmNormal: HTMLAudioElement | null = null;
  private bgmFever: HTMLAudioElement | null = null;
  private sfxPool = new Map<string, HTMLAudioElement>();
  private unlocked = false;

  public init(): void {
    if (typeof window === 'undefined' || this.sfxPool.size > 0) return;

    SFX_NAMES.forEach((name) => {
      const audio = new Audio(`/sounds/${name}.wav`);
      audio.preload = 'auto';
      audio.volume = this.sfxVolume;
      this.sfxPool.set(name, audio);
    });

    this.bgmNormal = new Audio('/sounds/bgm-normal.wav');
    this.bgmNormal.loop = true;
    this.bgmNormal.volume = this.bgmVolume;

    this.bgmFever = new Audio('/sounds/bgm-fever.wav');
    this.bgmFever.loop = true;
    this.bgmFever.volume = this.bgmVolume;
  }

  public unlock(): void {
    this.init();
    if (this.unlocked) return;
    this.unlocked = true;
    // Resume desired BGM if pending
    this.applyBgmState();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public isBgmEnabled(): boolean {
    return this.bgmEnabled;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    this.applyBgmState();
    return this.muted;
  }

  public toggleBgm(): boolean {
    this.bgmEnabled = !this.bgmEnabled;
    this.applyBgmState();
    return this.bgmEnabled;
  }

  public play(name: string): void {
    this.init();
    if (this.muted) return;
    const base = this.sfxPool.get(name);
    if (!base) return;
    try {
      const clone = base.cloneNode() as HTMLAudioElement;
      clone.volume = this.sfxVolume;
      void clone.play().catch(() => {});
    } catch {
      // Ignore autoplay errors prior to interaction
    }
  }

  public setBgm(mode: 'none' | 'normal' | 'fever'): void {
    this.init();
    if (this.currentBgmMode === mode) {
      this.applyBgmState();
      return;
    }
    this.currentBgmMode = mode;
    this.applyBgmState();
  }

  private applyBgmState(): void {
    if (!this.bgmNormal || !this.bgmFever) return;
    const shouldPlay = !this.muted && this.bgmEnabled;

    if (!shouldPlay || this.currentBgmMode === 'none') {
      this.bgmNormal.pause();
      this.bgmFever.pause();
      return;
    }

    if (this.currentBgmMode === 'normal') {
      this.bgmFever.pause();
      this.bgmFever.currentTime = 0;
      this.bgmNormal.volume = this.bgmVolume;
      void this.bgmNormal.play().catch(() => {});
    } else if (this.currentBgmMode === 'fever') {
      this.bgmNormal.pause();
      this.bgmNormal.currentTime = 0;
      this.bgmFever.volume = this.bgmVolume + 0.04;
      void this.bgmFever.play().catch(() => {});
    }
  }
}

export const soundEngine = new SoundEngine();
