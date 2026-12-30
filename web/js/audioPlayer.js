import { dataPreLoader } from './dataPreLoader.js';

/**
 * Plays WAV sound effects via Web Audio API and looping MP3 music tracks
 * rendered from the original MIDI files.
 * Ported from game.audio.AudioPlayer.
 */
export class AudioPlayer {
  constructor() {
    this.ctx = null;
    this.decodedBuffers = new Map();
    this.decodingPromises = new Map();
    this.activeSources = new Map();
    this.currentMusicKey = '';
    this.currentMusicEl = null;
    this.muted = false;
    this.unlocked = false;
    this.onStateChange = null;
  }

  ensureContext() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    return this.ctx;
  }

  async unlock() {
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        // Ignore if not triggered by user gesture yet
      }
    }
    if (!this.unlocked) {
      this.unlocked = true;
      this.notifyState();
    }
    // Start pending music if any
    if (!this.muted && this.currentMusicEl && this.currentMusicEl.paused) {
      try {
        await this.currentMusicEl.play();
      } catch {
        // Will retry on next interaction
      }
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.currentMusicEl) {
      if (this.muted) {
        this.currentMusicEl.pause();
      } else {
        this.currentMusicEl.play().catch(() => {});
      }
    }
    if (this.muted) {
      for (const source of this.activeSources.values()) {
        try {
          source.stop();
        } catch {
          // Already stopped
        }
      }
      this.activeSources.clear();
    }
    this.notifyState();
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  notifyState() {
    if (this.onStateChange) {
      this.onStateChange({ muted: this.muted, unlocked: this.unlocked });
    }
  }

  async getDecodedBuffer(key) {
    if (this.decodedBuffers.has(key)) {
      return this.decodedBuffers.get(key);
    }
    if (this.decodingPromises.has(key)) {
      return this.decodingPromises.get(key);
    }
    const raw = dataPreLoader.getSoundData(key);
    const ctx = this.ensureContext();
    if (!raw || !ctx) return null;

    const promise = ctx
      .decodeAudioData(raw.slice(0))
      .then((buffer) => {
        this.decodedBuffers.set(key, buffer);
        this.decodingPromises.delete(key);
        return buffer;
      })
      .catch((err) => {
        console.warn(`Could not decode sound "${key}":`, err);
        this.decodingPromises.delete(key);
        return null;
      });

    this.decodingPromises.set(key, promise);
    return promise;
  }

  /**
   * Play sound effect matching AudioPlayer.playEffect(key, interruptable).
   */
  async playEffect(key, interruptable = false) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        return;
      }
    }

    const existing = this.activeSources.get(key);
    if (existing) {
      if (!interruptable) {
        return;
      }
      try {
        existing.stop();
      } catch {
        // Ignore
      }
      this.activeSources.delete(key);
    }

    const buffer = await this.getDecodedBuffer(key);
    if (!buffer || this.muted) return;

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    this.activeSources.set(key, source);
    source.onended = () => {
      if (this.activeSources.get(key) === source) {
        this.activeSources.delete(key);
      }
    };
    source.start(0);
  }

  /**
   * Play looping music track matching AudioPlayer.playMusic(key).
   */
  playMusic(key) {
    if (this.currentMusicKey === key && this.currentMusicEl) {
      if (!this.muted && this.currentMusicEl.paused) {
        this.currentMusicEl.play().catch(() => {});
      }
      return;
    }

    this.stopMusic();

    const el = dataPreLoader.getMusic(key);
    if (!el) return;

    this.currentMusicKey = key;
    this.currentMusicEl = el;
    el.currentTime = 0;

    if (!this.muted) {
      el.play().catch(() => {
        // Autoplay blocked until first user gesture; unlock() will resume
      });
    }
  }

  stopMusic() {
    if (this.currentMusicEl) {
      this.currentMusicEl.pause();
      this.currentMusicEl.currentTime = 0;
    }
    this.currentMusicKey = '';
    this.currentMusicEl = null;
  }
}

export const audioPlayer = new AudioPlayer();
