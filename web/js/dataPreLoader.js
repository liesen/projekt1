/**
 * Preloads and caches images, sound effects, and music tracks.
 * Ported from utilities.DataPreLoader.
 */

const IMAGE_ASSETS = [
  ['splash_background', 'final/resources/images/splash_background.jpg'],
  ['manWalk1', 'final/resources/images/passenger_walk_1.gif'],
  ['manWalk2', 'final/resources/images/passenger_walk_2.gif'],
  ['manWalk3', 'final/resources/images/passenger_walk_3.gif'],
  ['manWalk4', 'final/resources/images/passenger_walk_4.gif'],
  ['manWalk5', 'final/resources/images/passenger_walk_5.gif'],
  ['manWalk6', 'final/resources/images/passenger_walk_6.gif'],
  ['menu_background', 'final/resources/images/menu_background.jpg'],
  ['ship', 'final/resources/images/ship.gif'],
  ['ship_thrust', 'final/resources/images/ship_thrust.gif'],
  ['platform', 'final/resources/images/platform.gif'],
  ['platform_base', 'final/resources/images/platform_base.gif'],
  ['shipPlayer1', 'final/resources/images/ship_player_one.gif'],
  ['ship_thrustPlayer1', 'final/resources/images/ship_thrust_player_one.gif'],
  ['shipPlayer2', 'final/resources/images/ship_player_two.gif'],
  ['ship_thrustPlayer2', 'final/resources/images/ship_thrust_player_two.gif'],
  ['topborder', 'final/resources/images/topborder.gif'],
  ['refuel_platform', 'final/resources/images/refuel_platform.gif'],
  ['refuel_base', 'final/resources/images/refuel_base.gif'],
  ['menu_play_off', 'final/resources/images/menu_play_off.jpg'],
  ['menu_play_on', 'final/resources/images/menu_play_on.jpg'],
  ['menu_instructions_off', 'final/resources/images/menu_instructions_off.jpg'],
  ['menu_instructions_on', 'final/resources/images/menu_instructions_on.jpg'],
  ['menu_credits_off', 'final/resources/images/menu_credits_off.jpg'],
  ['menu_credits_on', 'final/resources/images/menu_credits_on.jpg'],
  ['menu_exit_on', 'final/resources/images/menu_exit_on.jpg'],
  ['menu_exit_off', 'final/resources/images/menu_exit_off.jpg'],
  ['play_background', 'final/resources/images/play_background.jpg'],
  ['shipIcon', 'final/resources/images/shipicon.gif'],
];

const SOUND_ASSETS = [
  ['menuAccept', 'final/resources/sound/menuaccept.wav'],
  ['menuButton', 'final/resources/sound/menubutton.wav'],
  ['shieldBump', 'final/resources/sound/shieldbump.wav'],
  ['Taxi1', 'final/resources/sound/taxi1.wav'],
  ['Taxi2', 'final/resources/sound/taxi2.wav'],
  ['Taxi3', 'final/resources/sound/taxi3.wav'],
];

const MUSIC_ASSETS = [
  ['music_menu', 'web/audio/menu.mp3'],
  ['music_game1', 'web/audio/in-game.mp3'],
];

export class DataPreLoader {
  constructor() {
    this.imageCache = new Map();
    this.soundDataCache = new Map(); // ArrayBuffer for Web Audio decoding
    this.musicCache = new Map();     // HTMLAudioElement
  }

  getImage(name) {
    return this.imageCache.get(name) ?? null;
  }

  getSoundData(name) {
    return this.soundDataCache.get(name) ?? null;
  }

  getMusic(name) {
    return this.musicCache.get(name) ?? null;
  }

  async loadImage(name, path) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        this.imageCache.set(name, img);
        resolve(img);
      };
      img.onerror = () => reject(new Error(`Failed to load image: ${path}`));
      img.src = path;
    });
  }

  async loadSound(name, path) {
    const resp = await fetch(path);
    if (!resp.ok) {
      throw new Error(`Failed to load sound: ${path} (${resp.status})`);
    }
    const arrayBuffer = await resp.arrayBuffer();
    this.soundDataCache.set(name, arrayBuffer);
    return arrayBuffer;
  }

  async loadMusic(name, path) {
    return new Promise((resolve) => {
      const audio = new Audio();
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = 0.55;

      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        this.musicCache.set(name, audio);
        resolve(audio);
      };

      audio.addEventListener('loadedmetadata', done, { once: true });
      audio.addEventListener('canplay', done, { once: true });
      audio.addEventListener('error', done, { once: true });
      // Fallback so slow/headless environments never stall loading
      setTimeout(done, 800);

      audio.src = path;
      audio.load();
    });
  }

  async initiateLoad(onProgress) {
    const total = IMAGE_ASSETS.length + SOUND_ASSETS.length + MUSIC_ASSETS.length;
    let loaded = 0;

    if (onProgress) {
      onProgress({ total, loaded, type: 'Init', name: 'Starting' });
    }

    // Load splash background first so it renders immediately
    const [splashName, splashPath] = IMAGE_ASSETS[0];
    try {
      await this.loadImage(splashName, splashPath);
    } catch (err) {
      console.error(err);
    }
    loaded += 1;
    if (onProgress) {
      onProgress({ total, loaded, type: 'Image', name: splashName });
    }

    const report = (type, name) => {
      loaded += 1;
      if (onProgress) {
        onProgress({ total, loaded, type, name });
      }
    };

    const tasks = [
      ...IMAGE_ASSETS.slice(1).map(([name, path]) =>
        this.loadImage(name, path)
          .catch((err) => console.error(err))
          .then(() => report('Image', name))
      ),
      ...SOUND_ASSETS.map(([name, path]) =>
        this.loadSound(name, path)
          .catch((err) => console.error(err))
          .then(() => report('Sound', name))
      ),
      ...MUSIC_ASSETS.map(([name, path]) =>
        this.loadMusic(name, path)
          .catch((err) => console.error(err))
          .then(() => report('Music', name))
      ),
    ];

    await Promise.all(tasks);
  }
}

export const dataPreLoader = new DataPreLoader();
