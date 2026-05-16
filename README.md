# daily-classic-game-2026-05-16-auditorium-time-attack-mode

<p align="center"><strong>A deterministic Auditorium-inspired routing puzzle where you steer harmonic particle streams into matching chambers before the clock expires.</strong></p>

<p align="center">
  <img src="artifacts/playwright/shot-1-stage-one-route.png" width="48%" alt="Opening stage route with particles bending toward the first chamber" />
  <img src="artifacts/playwright/shot-4-final-clear.png" width="48%" alt="Final stage clear with the time-attack results banner" />
</p>

## Quick Start

```bash
pnpm install
pnpm test
pnpm build
pnpm capture
pnpm dev
```

## How To Play

- Press `Enter` or click `Start Run` to begin the time-attack.
- Move the mouse to position the resonance field.
- Hold the left mouse button to intensify the field and bend particle streams.
- Press `P` to pause, `R` to reset, and `F` to toggle fullscreen.

## Rules

- Fill each chamber by routing matching particles into it.
- Clear all stages before the global timer expires.
- Particles that drift off-screen count as misses and break the current scoring streak.
- The beat pulse repeats on a fixed cadence, so timing strong field holds matters.

## Scoring

- Placeholder until the final scoring rules land.

## Twist

`time-attack mode`

Every stage shares one global countdown, so route quality matters as much as accuracy.

## Verification

- `pnpm test`
- `pnpm build`
- `pnpm capture`
- Browser hooks:
  `window.advanceTime(ms)` and `window.render_game_to_text()`

### GIF Captures

- `Stage one route`: `assets/gifs/clip-01-stage-one-route.gif`
- `Beat pulse bend`: `assets/gifs/clip-02-beat-pulse-bend.gif`
- `Final clear`: `assets/gifs/clip-03-final-clear.gif`

## Project Layout

```text
src/                 game logic, renderer, and automation helpers
scripts/             self-check and Playwright capture scripts
tests/               deterministic simulation tests
artifacts/playwright/ screenshots, state dumps, action payload, and logs
assets/gifs/         exported GIF clips for the README
docs/plans/          per-run implementation plan
```

