# Magnet Fighter

A dependency-free 2D arena combat game built with HTML5 Canvas and vanilla JavaScript. The game runs at a logical resolution of 960 x 540 and scales to fit the browser window.

## Run

Open `index.html` in a modern browser, or serve this folder with any static file server. No build step or package installation is required. Audio starts after the first click or key interaction, as required by browser autoplay policies.

## Controls

| Input | Action |
| --- | --- |
| WASD / Arrow keys | Move |
| Mouse | Aim |
| Hold left mouse | Pull metal and magnetic enemies into orbit |
| Release left mouse | Launch captured objects |
| Right mouse | Launch captured objects |
| E / Shift | Omnidirectional polarity pulse |
| Space | Shock-palm melee attack |
| Esc | Pause / resume |
| L (from menu or results) | Open operation select |

Hold the mouse field on a heavy anchor to grapple toward it. Destroy enemies to build combos and collect upgrade drops. Metal slugs can be caught by aiming the pull field at them.

## Campaign

The campaign includes ten JSON-style level definitions in `script.js`: Scrapyard Foundry, The Smelting Floor, Security Checkpoint, High-Voltage Substation, Scrap Colossus, Mag-Lev Freight Train, Stone Quarry Outpost, Jammer Relay Tower, Reactor Core Gauntlet, and The Polarity Sovereign. Each level defines its waves, magnetic objects, and hazards. Completing an operation unlocks the next one.

Unlocked operations, high scores, combo records, and upgrade selections are saved in browser `localStorage` under `magnet-fighter-progress`.

## Project files

- `index.html` — Canvas shell and script/style references.
- `style.css` — Responsive industrial-cyber arena presentation.
- `script.js` — Game loop, physics, enemies, hazards, campaign data, UI, and synthesized audio.
- `tests/smoke-test.js` — Dependency-free Node.js smoke test for startup, level selection, rendering, and controls.

Run the smoke test with:

```sh
node tests/smoke-test.js
```

The Git history contains one `Phase NN` commit for each of the 50 requested development phases.
