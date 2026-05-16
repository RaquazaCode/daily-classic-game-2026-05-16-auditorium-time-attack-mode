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
- Stage targets are `10` deliveries in `Foyer Spiral`, `7` in `Velvet Run`, and `9` in `Spotlight Vault`.
- The beat pulse repeats every `2.4s`, stays hot for `0.76s`, and expands the capture field while boosting delivery points.

## Scoring

- Each delivery is worth `72` base points plus a stage bonus, a streak bonus capped at `+64`, and a `+46` harmony bonus during an active pulse.
- Clearing a chamber grants a deterministic time-attack bonus based on remaining clock and clear speed.
- The finish bonus is `18` points per remaining second plus a miss-adjusted vault bonus.

## Twist

`time-attack mode`

Every stage shares one `72s` countdown, so route quality matters as much as accuracy. Strong runs capture particles during the harmony pulse instead of simply parking the field near the stream.

## Verification

- `pnpm test`
- `pnpm build`
- `pnpm capture`
- Browser hooks:
  `window.advanceTime(ms)` and `window.render_game_to_text()`
- Node self-check proof:
  final score `5597`, time left `42.46s`, best streak `20`, pulse bonuses `9`, final bonus `756`.
- Browser capture proof:
  final score `5597`, time left `42.50s`, best streak `20`, pulse bonuses `9`, final bonus `756`.
- Chamber split:
  `Foyer Spiral` clear at `18.67s`, `Velvet Run` clear at `5.72s`, `Spotlight Vault` clear at `5.11s`.
- Pause proof:
  `artifacts/playwright/state-3-paused.json` freezes elapsed time, score, pointer position, and stage delivery count across the pause window.
- Action payload:
  `artifacts/playwright/action_payload.json` records `256` deterministic steps using the required `buttons`, `mouse_x`, `mouse_y`, and `frames` schema.
- Screenshots:
  `artifacts/playwright/shot-0-title-start.png`
  `artifacts/playwright/shot-1-stage-one-route.png`
  `artifacts/playwright/shot-2-beat-pulse-bend.png`
  `artifacts/playwright/shot-3-paused.png`
  `artifacts/playwright/shot-4-final-clear.png`
  `artifacts/playwright/shot-5-reset-title.png`

### GIF Captures

- `Stage one route`: `assets/gifs/clip-01-stage-one-route.gif`
- `Beat pulse bend`: `assets/gifs/clip-02-beat-pulse-bend.gif`
- `Final clear`: `assets/gifs/clip-03-final-clear.gif`

## Project Layout

```text
src/                 game logic, renderer, and automation helpers
scripts/             static dev/build helpers, self-check, and Playwright capture
tests/               deterministic simulation tests
artifacts/playwright/ screenshots, state dumps, action payload, and logs
assets/gifs/         exported GIF clips for the README
docs/plans/          per-run implementation plan
```
