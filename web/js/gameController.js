import { audioPlayer } from './audioPlayer.js';
import {
  Engine,
  FIXED_STEP_MS,
  SCREEN_HEIGHT,
  SCREEN_WIDTH,
} from './engine.js';
import {
  CreditsScreen,
  ExitScreen,
  InstructionScreen,
  MenuScreen,
  PlayScreen,
  SplashScreen,
} from './screens.js';

const PREVENT_DEFAULT_KEYS = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Space',
]);

/**
 * Main controller handling screen transitions, input, and the render/simulation loop.
 * Ported from game.GameController & game.graphics.screens.ScreenManager.
 */
export class GameController {
  constructor(canvas, hudCallbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.size = { width: SCREEN_WIDTH, height: SCREEN_HEIGHT };
    this.hudCallbacks = hudCallbacks;

    this.engine = new Engine();
    this.screens = {};
    this.currentScreenName = 'splash';
    this.splashScreen = new SplashScreen(this.size);
    this.screens.splash = this.splashScreen;

    this.rafId = null;
    this.lastFrameTime = 0;
    this.accumulator = 0;
    this.hudTickCounter = 0;

    this.bindEvents();
    this.renderCurrentScreen();
  }

  initializeAfterLoad() {
    this.screens.menu = new MenuScreen(this.size);
    this.screens.instruction = new InstructionScreen(this.size);
    this.screens.credits = new CreditsScreen(this.size);
    this.screens.play = new PlayScreen(this.size, this.engine);
    this.screens.exit = new ExitScreen(this.size);

    this.showScreen('menu');
    audioPlayer.playMusic('music_menu');
    this.startLoop();
  }

  showScreen(name) {
    if (!this.screens[name]) return;
    this.currentScreenName = name;
    this.updateCanvasCursor();
    this.renderCurrentScreen();
    if (this.hudCallbacks.onScreenChange) {
      this.hudCallbacks.onScreenChange(name);
    }
  }

  updateCanvasCursor() {
    if (this.currentScreenName === 'play') {
      this.canvas.classList.add('hide-cursor');
    } else {
      this.canvas.classList.remove('hide-cursor');
    }
  }

  renderCurrentScreen() {
    const screen = this.screens[this.currentScreenName];
    if (screen) {
      screen.render(this.ctx);
    }
  }

  startLoop() {
    if (this.rafId !== null) return;
    this.lastFrameTime = performance.now();
    const frame = (now) => {
      const dt = Math.min(now - this.lastFrameTime, 100);
      this.lastFrameTime = now;

      if (this.currentScreenName === 'play') {
        this.accumulator += dt;
        while (this.accumulator >= FIXED_STEP_MS) {
          this.engine.step();
          this.accumulator -= FIXED_STEP_MS;
        }
        this.renderCurrentScreen();

        this.hudTickCounter += 1;
        if (this.hudTickCounter >= 4) {
          this.hudTickCounter = 0;
          this.emitHudStats();
        }
      }

      this.rafId = requestAnimationFrame(frame);
    };
    this.rafId = requestAnimationFrame(frame);
  }

  emitHudStats() {
    if (!this.hudCallbacks.onStatsUpdate) return;
    const players = this.engine.getPlayers();
    if (players.length < 2) return;
    this.hudCallbacks.onStatsUpdate(
      players.map((p) => ({
        name: p.getName(),
        score: p.getScore(),
        credits: p.getCredits(),
        energy: p.getShip().getEnergy(),
        hasPassenger: p.getShip().hasPassenger(),
      }))
    );
  }

  activateMenuSelection() {
    const menu = this.screens.menu;
    audioPlayer.playEffect('menuAccept', false);

    switch (menu.getSelectedButtonID()) {
      case 0: // Play
        this.engine.init();
        this.accumulator = 0;
        this.showScreen('play');
        this.engine.start();
        audioPlayer.playMusic('music_game1');
        this.emitHudStats();
        break;

      case 1: // Instructions
        this.showScreen('instruction');
        break;

      case 2: // Credits
        this.showScreen('credits');
        break;

      case 3: // Exit
        audioPlayer.stopMusic();
        this.showScreen('exit');
        break;
    }
  }

  handleKeyboardInput(code, key, keyDown, isRepeat) {
    if (keyDown) {
      audioPlayer.unlock();
    }

    // Global mute shortcut (ignore repeats)
    if (keyDown && !isRepeat && code === 'KeyM') {
      audioPlayer.toggleMute();
      return;
    }

    if (this.currentScreenName === 'menu' && keyDown) {
      const menu = this.screens.menu;
      if (code === 'ArrowDown' || code === 'KeyS') {
        menu.selectNext();
        this.renderCurrentScreen();
        audioPlayer.playEffect('menuButton', true);
      } else if (code === 'ArrowUp' || code === 'KeyW') {
        menu.selectPrevious();
        this.renderCurrentScreen();
        audioPlayer.playEffect('menuButton', true);
      } else if (code === 'Enter' || code === 'Space') {
        this.activateMenuSelection();
      }
      return;
    }

    if (
      (this.currentScreenName === 'instruction' ||
        this.currentScreenName === 'credits') &&
      keyDown
    ) {
      if (code === 'Enter' || code === 'Escape') {
        this.showScreen('menu');
      }
      return;
    }

    if (this.currentScreenName === 'exit' && keyDown) {
      if (code === 'Enter' || code === 'Escape' || code === 'Space') {
        this.showScreen('menu');
        audioPlayer.playMusic('music_menu');
      }
      return;
    }

    if (this.currentScreenName === 'play') {
      if (keyDown && !isRepeat && code === 'KeyP') {
        this.engine.togglePause();
        this.renderCurrentScreen();
        return;
      }

      switch (code) {
        // Player 1: Arrows
        case 'ArrowLeft':
          this.engine.p1Left(keyDown);
          break;
        case 'ArrowRight':
          this.engine.p1Right(keyDown);
          break;
        case 'ArrowUp':
          this.engine.p1Up(keyDown);
          break;
        case 'ArrowDown':
          this.engine.p1Down(keyDown);
          break;

        // Player 2: WASD
        case 'KeyA':
          this.engine.p2Left(keyDown);
          break;
        case 'KeyD':
          this.engine.p2Right(keyDown);
          break;
        case 'KeyW':
          this.engine.p2Up(keyDown);
          break;
        case 'KeyS':
          this.engine.p2Down(keyDown);
          break;

        case 'Escape':
          if (keyDown) {
            this.engine.stop();
            this.showScreen('menu');
            audioPlayer.playMusic('music_menu');
          }
          break;
      }
    }
  }

  getCanvasCoords(event) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.size.width / rect.width;
    const scaleY = this.size.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  bindEvents() {
    window.addEventListener('keydown', (e) => {
      if (PREVENT_DEFAULT_KEYS.has(e.code)) {
        e.preventDefault();
      }
      this.handleKeyboardInput(e.code, e.key, true, e.repeat);
    });

    window.addEventListener('keyup', (e) => {
      if (PREVENT_DEFAULT_KEYS.has(e.code)) {
        e.preventDefault();
      }
      this.handleKeyboardInput(e.code, e.key, false, e.repeat);
    });

    window.addEventListener('blur', () => {
      this.engine.releaseAllInputs();
    });

    this.canvas.addEventListener('mousemove', (e) => {
      if (this.currentScreenName !== 'menu') return;
      const pt = this.getCanvasCoords(e);
      const hit = this.screens.menu.hitTestButton(pt.x, pt.y);
      if (hit !== -1 && this.screens.menu.selectByIndex(hit)) {
        this.renderCurrentScreen();
        audioPlayer.playEffect('menuButton', true);
      }
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      audioPlayer.unlock();

      if (this.currentScreenName === 'menu') {
        const pt = this.getCanvasCoords(e);
        const hit = this.screens.menu.hitTestButton(pt.x, pt.y);
        if (hit !== -1) {
          this.screens.menu.selectByIndex(hit);
          this.renderCurrentScreen();
          this.activateMenuSelection();
        }
      } else if (
        this.currentScreenName === 'instruction' ||
        this.currentScreenName === 'credits'
      ) {
        this.showScreen('menu');
      } else if (this.currentScreenName === 'exit') {
        this.showScreen('menu');
        audioPlayer.playMusic('music_menu');
      }
    });
  }
}
