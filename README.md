# Interstellar Taxi (Browser Port)

HTML5 Canvas + Web Audio browser port of **Interstellar Taxi**, originally built in Java (AWT/Java2D) for Project IT1 at Chalmers University of Technology (2004).

## Play Locally

Serve the repository root with any static HTTP server (required for ES modules and audio fetching):

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000> in your browser.

## Controls

| Action | Key |
| --- | --- |
| Menu navigation | `↑` / `↓` (or mouse), `Enter` to select |
| Player 1 (Blue) | Arrow keys (`↑` `↓` `←` `→`) |
| Player 2 (Red) | `W` `A` `S` `D` |
| Pause / Resume | `P` |
| Mute / Unmute audio | `M` |
| Return to menu | `ESC` |

## What Was Ported

- **Core engine & physics** (`web/js/engine.js`, `web/js/entities.js`, `web/js/vector2d.js`): 60 Hz fixed-timestep simulation matching the original gravity, thrust, speed cap, wrap-around space, elastic ship-to-ship collisions, platform circle-vs-edge collisions, gentle landing, passenger spawning/walking, destination indicator arrows, scoring, and credit-based refueling.
- **Screens & UI** (`web/js/screens.js`, `web/js/ui.js`): Splash loading screen with progress bar, Main Menu, Instructions, Credits, Play screen with status bar, and browser-friendly Exit screen.
- **Assets & Audio** (`web/js/dataPreLoader.js`, `web/js/audioPlayer.js`): Reuses the original sprites, backgrounds, and WAV sound effects directly from `final/resources/`, with `menu.mid` and `in-game.mid` rendered to MP3 (`web/audio/`) via Java's `SoftSynthesizer` + General MIDI SoundFont (`TimGM6mb.sf2`).
