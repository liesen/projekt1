import { audioPlayer } from './audioPlayer.js';
import { dataPreLoader } from './dataPreLoader.js';
import { GameController } from './gameController.js';

async function boot() {
  const canvas = document.getElementById('game-canvas');
  const stage = document.getElementById('game-stage');
  const muteBtn = document.getElementById('btn-mute');
  const fullscreenBtn = document.getElementById('btn-fullscreen');
  const audioHint = document.getElementById('audio-hint');
  const hudBar = document.getElementById('hud-bar');
  const p1Stats = document.getElementById('p1-stats');
  const p2Stats = document.getElementById('p2-stats');

  const updateAudioUI = ({ muted, unlocked }) => {
    muteBtn.textContent = muted ? 'Sound: Off (M)' : 'Sound: On (M)';
    muteBtn.setAttribute('aria-pressed', String(muted));
    if (unlocked || muted) {
      audioHint.hidden = true;
    }
  };

  audioPlayer.onStateChange = updateAudioUI;

  muteBtn.addEventListener('click', () => {
    audioPlayer.unlock();
    audioPlayer.toggleMute();
    canvas.focus();
  });

  fullscreenBtn.addEventListener('click', async () => {
    audioPlayer.unlock();
    try {
      if (!document.fullscreenElement) {
        await stage.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (err) {
      console.warn('Fullscreen error:', err);
    }
    canvas.focus();
  });

  document.addEventListener('fullscreenchange', () => {
    fullscreenBtn.textContent = document.fullscreenElement
      ? 'Exit Fullscreen'
      : 'Fullscreen';
  });

  const controller = new GameController(canvas, {
    onScreenChange(screenName) {
      hudBar.hidden = screenName !== 'play';
    },
    onStatsUpdate([p1, p2]) {
      p1Stats.textContent = `P1  Trips: ${p1.score}  •  Credits: ${p1.credits}  •  Fuel: ${p1.energy}${p1.hasPassenger ? '  •  🚕 Passenger' : ''}`;
      p2Stats.textContent = `P2  Trips: ${p2.score}  •  Credits: ${p2.credits}  •  Fuel: ${p2.energy}${p2.hasPassenger ? '  •  🚕 Passenger' : ''}`;
    },
  });

  // Expose controller for debugging / automated verification
  window.__itaxi = { controller, audioPlayer, dataPreLoader };

  const splash = controller.splashScreen;
  splash.setMessage('Initiating Data Cache');
  controller.renderCurrentScreen();

  await dataPreLoader.initiateLoad(({ loaded, total, type, name }) => {
    splash.setProgress(loaded, total);
    splash.setMessage(`Loading ${type}: ${name}`);
    controller.renderCurrentScreen();
  });

  controller.initializeAfterLoad();
  canvas.focus();
}

boot();
