# Auditorium Time-Attack Mode

## Pillars

- Readable particle-routing puzzle with a bold concert-hall presentation.
- Deterministic three-stage run that automation can prove end-to-end.
- Mouse-first control: move to place the resonance field, hold to intensify.

## MVP

- Three fixed stages with one emitter and one chamber each.
- Global countdown timer shared across stages.
- Deterministic beat pulses that amplify successful deliveries.
- Pause, reset, restart, fullscreen, and automation hooks.

## Verification Goals

- Node self-check proves a clean run can finish all stages.
- Playwright capture proves start, active routing, pause, finish, and reset.
- `render_game_to_text` mirrors the visible stage state closely enough for headless triage.

