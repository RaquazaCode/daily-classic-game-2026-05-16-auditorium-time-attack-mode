export const WORLD = {
  width: 1280,
  height: 720,
};

export const FIXED_STEP_MS = 1000 / 60;
export const TIME_LIMIT_MS = 72000;
export const PULSE_CYCLE_MS = 2400;
export const PULSE_ACTIVE_MS = 760;

const STAGE_DEFS = [
  {
    id: 'foyer-spiral',
    name: 'Foyer Spiral',
    palette: {
      bgTop: '#071d31',
      bgBottom: '#091016',
      accent: '#6ce5ff',
      accentSoft: '#97f8ff',
      chamber: '#ebf7ff',
      obstacle: '#112d45',
      trail: '#3cb8ff',
    },
    emitter: {
      x: 132,
      y: 554,
      dir: { x: 1, y: -0.12 },
      speed: 228,
      sweepRadians: 0.34,
      sweepPeriodMs: 2600,
      spawnIntervalMs: 420,
      maxLifeMs: 8000,
    },
    sink: {
      x: 1044,
      y: 206,
      radius: 74,
    },
    obstacles: [
      { x: 474, y: 516, radius: 74, bounce: 0.82 },
      { x: 706, y: 356, radius: 62, bounce: 0.86 },
      { x: 884, y: 292, radius: 54, bounce: 0.88 },
    ],
    stageTarget: 10,
    fieldRadius: 166,
    captureRadius: 114,
    pointerPull: 410,
    guidedSpeed: 258,
    guidedTurn: 710,
    ambientDrag: 0.08,
    missMargin: 36,
    openingPointer: { x: 404, y: 482 },
  },
  {
    id: 'velvet-run',
    name: 'Velvet Run',
    palette: {
      bgTop: '#271019',
      bgBottom: '#13090f',
      accent: '#ff8e8a',
      accentSoft: '#ffc4b8',
      chamber: '#fff6ef',
      obstacle: '#411724',
      trail: '#ff7459',
    },
    emitter: {
      x: 178,
      y: 164,
      dir: { x: 1, y: 0.2 },
      speed: 236,
      sweepRadians: 0.28,
      sweepPeriodMs: 2300,
      spawnIntervalMs: 390,
      maxLifeMs: 7600,
    },
    sink: {
      x: 1072,
      y: 532,
      radius: 80,
    },
    obstacles: [
      { x: 398, y: 248, radius: 72, bounce: 0.82 },
      { x: 624, y: 302, radius: 54, bounce: 0.88 },
      { x: 782, y: 472, radius: 76, bounce: 0.84 },
      { x: 938, y: 364, radius: 58, bounce: 0.87 },
    ],
    stageTarget: 7,
    fieldRadius: 170,
    captureRadius: 118,
    pointerPull: 430,
    guidedSpeed: 272,
    guidedTurn: 730,
    ambientDrag: 0.084,
    missMargin: 44,
    openingPointer: { x: 356, y: 228 },
  },
  {
    id: 'spotlight-vault',
    name: 'Spotlight Vault',
    palette: {
      bgTop: '#26182f',
      bgBottom: '#0d0916',
      accent: '#caa4ff',
      accentSoft: '#f1ddff',
      chamber: '#fff5ff',
      obstacle: '#342045',
      trail: '#a47dff',
    },
    emitter: {
      x: 640,
      y: 622,
      dir: { x: 0.12, y: -1 },
      speed: 244,
      sweepRadians: 0.32,
      sweepPeriodMs: 2100,
      spawnIntervalMs: 360,
      maxLifeMs: 7600,
    },
    sink: {
      x: 924,
      y: 158,
      radius: 78,
    },
    obstacles: [
      { x: 560, y: 470, radius: 70, bounce: 0.84 },
      { x: 728, y: 404, radius: 64, bounce: 0.86 },
      { x: 886, y: 280, radius: 54, bounce: 0.9 },
      { x: 498, y: 262, radius: 78, bounce: 0.82 },
    ],
    stageTarget: 9,
    fieldRadius: 176,
    captureRadius: 122,
    pointerPull: 452,
    guidedSpeed: 286,
    guidedTurn: 760,
    ambientDrag: 0.088,
    missMargin: 48,
    openingPointer: { x: 646, y: 470 },
  },
];

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function lerp(a, b, amount) {
  return a + (b - a) * amount;
}

function magnitude(x, y) {
  return Math.hypot(x, y);
}

function normalize(x, y) {
  const length = magnitude(x, y) || 1;
  return { x: x / length, y: y / length };
}

function rotate(x, y, radians) {
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  return {
    x: x * cos - y * sin,
    y: x * sin + y * cos,
  };
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function createStageInstance(stageIndex) {
  const def = STAGE_DEFS[stageIndex];
  return {
    ...def,
    palette: { ...def.palette },
    emitter: { ...def.emitter, dir: { ...def.emitter.dir } },
    sink: { ...def.sink },
    obstacles: def.obstacles.map((obstacle) => ({ ...obstacle })),
    field: {
      radius: def.fieldRadius,
      captureRadius: def.captureRadius,
      pointerPull: def.pointerPull,
      guidedSpeed: def.guidedSpeed,
      guidedTurn: def.guidedTurn,
      guideDurationMs: 1480,
      holdBonusMs: 280,
    },
  };
}

function basePointerPosition(stageIndex) {
  return { ...STAGE_DEFS[stageIndex].openingPointer };
}

function createInitialState(seed = 1) {
  return {
    seed,
    displayMs: 0,
    elapsedMs: 0,
    mode: 'title',
    stageIndex: 0,
    stageStartedAtMs: 0,
    totalStages: STAGE_DEFS.length,
    stageTargetDelivered: 0,
    score: 0,
    streak: 0,
    bestStreak: 0,
    deliveredTotal: 0,
    misses: 0,
    finalBonus: 0,
    particles: [],
    particleId: 0,
    emitterCooldownMs: 0,
    pointer: {
      x: STAGE_DEFS[0].openingPointer.x,
      y: STAGE_DEFS[0].openingPointer.y,
      down: false,
      source: 'mouse',
    },
    pulseBonusHits: 0,
    stageResults: [],
    stageBannerMs: 0,
    stageStatusText: 'Route the chamber.',
    runStartedAtMs: null,
    finishedAtMs: null,
    lastDeliveryAtMs: null,
    eventLog: [],
    currentStage: createStageInstance(0),
  };
}

function pushEvent(state, text) {
  state.eventLog.push({
    atMs: state.elapsedMs,
    text,
  });
  if (state.eventLog.length > 12) {
    state.eventLog.shift();
  }
}

function stageTimeMs(state) {
  return state.elapsedMs - state.stageStartedAtMs;
}

function getPulseState(state) {
  const phaseMs = state.elapsedMs % PULSE_CYCLE_MS;
  return {
    active: phaseMs < PULSE_ACTIVE_MS,
    phaseMs,
    intensity: phaseMs < PULSE_ACTIVE_MS ? 1 - phaseMs / PULSE_ACTIVE_MS : 0,
    cycleMs: PULSE_CYCLE_MS,
    activeMs: PULSE_ACTIVE_MS,
  };
}

function currentTimeLeftMs(state) {
  return Math.max(0, TIME_LIMIT_MS - state.elapsedMs);
}

function createParticle(state, stage) {
  const emittedAtMs = state.elapsedMs;
  const sweep = Math.sin((emittedAtMs + stageIndexSeed(state)) / stage.emitter.sweepPeriodMs) * stage.emitter.sweepRadians;
  const dir = normalize(stage.emitter.dir.x, stage.emitter.dir.y);
  const rotated = rotate(dir.x, dir.y, sweep);
  const speed = stage.emitter.speed + Math.cos((emittedAtMs + state.particleId * 43) / 700) * 12;

  return {
    id: state.particleId,
    x: stage.emitter.x,
    y: stage.emitter.y,
    vx: rotated.x * speed,
    vy: rotated.y * speed,
    radius: 8,
    lifeMs: 0,
    guidedMs: 0,
    capturedDuringPulse: false,
    sparkle: 0,
  };
}

function stageIndexSeed(state) {
  return state.stageIndex * 480 + state.seed * 13;
}

function captureParticleIfNeeded(state, stage, particle, pulse) {
  const pointer = state.pointer;
  if (!pointer.down) {
    return;
  }

  const dx = pointer.x - particle.x;
  const dy = pointer.y - particle.y;
  const dist = magnitude(dx, dy);
  const effectiveRadius = stage.field.radius + (pulse.active ? 34 : 0);

  if (dist > effectiveRadius) {
    return;
  }

  const toPointer = normalize(dx, dy);
  particle.vx += toPointer.x * stage.field.pointerPull * (FIXED_STEP_MS / 1000);
  particle.vy += toPointer.y * stage.field.pointerPull * (FIXED_STEP_MS / 1000);

  if (dist < stage.field.captureRadius + (pulse.active ? 14 : 0)) {
    particle.guidedMs = Math.max(
      particle.guidedMs,
      stage.field.guideDurationMs + (pulse.active ? stage.field.holdBonusMs : 0)
    );
    if (pulse.active) {
      particle.capturedDuringPulse = true;
    }
  }
}

function bounceParticle(particle, obstacle) {
  const dx = particle.x - obstacle.x;
  const dy = particle.y - obstacle.y;
  const dist = magnitude(dx, dy) || 1;
  const overlap = obstacle.radius + particle.radius - dist;

  if (overlap <= 0) {
    return false;
  }

  const normal = { x: dx / dist, y: dy / dist };
  particle.x += normal.x * (overlap + 0.5);
  particle.y += normal.y * (overlap + 0.5);

  const velocityDot = particle.vx * normal.x + particle.vy * normal.y;
  if (velocityDot < 0) {
    particle.vx -= 2 * velocityDot * normal.x;
    particle.vy -= 2 * velocityDot * normal.y;
    particle.vx *= obstacle.bounce;
    particle.vy *= obstacle.bounce;
  }

  particle.guidedMs = Math.max(0, particle.guidedMs - 160);
  particle.sparkle = 180;
  return true;
}

function scoreDelivery(state, pulse) {
  state.streak += 1;
  state.bestStreak = Math.max(state.bestStreak, state.streak);
  const stageBonus = state.stageIndex * 14;
  const streakBonus = Math.min(8, state.streak - 1) * 8;
  const pulseBonus = pulse.active ? 46 : 0;
  state.score += 72 + stageBonus + streakBonus + pulseBonus;
  if (pulse.active) {
    state.pulseBonusHits += 1;
  }
}

function handleMiss(state) {
  state.misses += 1;
  state.streak = 0;
}

function loadStage(state, stageIndex, { banner = false } = {}) {
  state.stageIndex = stageIndex;
  state.currentStage = createStageInstance(stageIndex);
  state.stageTargetDelivered = 0;
  state.particles = [];
  state.emitterCooldownMs = 90;
  state.stageStartedAtMs = state.elapsedMs;
  state.stageBannerMs = banner ? 1100 : 0;
  state.pointer.x = state.currentStage.openingPointer.x;
  state.pointer.y = state.currentStage.openingPointer.y;
  state.stageStatusText = `Route ${state.currentStage.stageTarget} particles into ${state.currentStage.name}.`;
}

function finishRun(state) {
  const timeLeftSeconds = Math.floor(currentTimeLeftMs(state) / 1000);
  state.finalBonus = timeLeftSeconds * 18 + Math.max(0, 120 - state.misses * 6);
  state.score += state.finalBonus;
  state.mode = 'finished';
  state.finishedAtMs = state.elapsedMs;
  state.pointer.down = false;
  pushEvent(state, `Run cleared with ${timeLeftSeconds}s left.`);
}

function clearStage(state) {
  const stage = state.currentStage;
  const clearTimeMs = stageTimeMs(state);
  const timeLeftSeconds = Math.floor(currentTimeLeftMs(state) / 1000);
  const clearBonus = 240 + timeLeftSeconds * 3 + Math.max(0, 36 - clearTimeMs / 500);
  state.score += Math.round(clearBonus);
  state.stageResults.push({
    id: stage.id,
    name: stage.name,
    clearTimeMs,
    deliveries: stage.stageTarget,
    missesAtClear: state.misses,
  });
  pushEvent(state, `${stage.name} cleared in ${(clearTimeMs / 1000).toFixed(2)}s.`);

  if (state.stageIndex === STAGE_DEFS.length - 1) {
    finishRun(state);
    return;
  }

  loadStage(state, state.stageIndex + 1, { banner: true });
}

function stageParticleUpdate(state, dtMs) {
  const stage = state.currentStage;
  const pulse = getPulseState(state);
  const dtSeconds = dtMs / 1000;
  const nextParticles = [];

  state.emitterCooldownMs -= dtMs;
  while (state.emitterCooldownMs <= 0) {
    state.particleId += 1;
    nextParticles.push(createParticle(state, stage));
    state.emitterCooldownMs += stage.emitter.spawnIntervalMs;
  }

  const particles = [...state.particles, ...nextParticles];
  const survivors = [];

  for (const particle of particles) {
    particle.lifeMs += dtMs;
    if (particle.sparkle > 0) {
      particle.sparkle = Math.max(0, particle.sparkle - dtMs);
    }

    captureParticleIfNeeded(state, stage, particle, pulse);

    if (particle.guidedMs > 0) {
      particle.guidedMs = Math.max(0, particle.guidedMs - dtMs);
      const toSink = normalize(stage.sink.x - particle.x, stage.sink.y - particle.y);
      const targetVx = toSink.x * stage.field.guidedSpeed;
      const targetVy = toSink.y * stage.field.guidedSpeed;
      particle.vx = lerp(particle.vx, targetVx, clamp(stage.field.guidedTurn * dtSeconds, 0, 0.24));
      particle.vy = lerp(particle.vy, targetVy, clamp(stage.field.guidedTurn * dtSeconds, 0, 0.24));
    } else {
      const drift = normalize(stage.sink.x - particle.x, stage.sink.y - particle.y);
      particle.vx += drift.x * 8 * dtSeconds;
      particle.vy += drift.y * 8 * dtSeconds;
    }

    particle.vx *= 1 - stage.ambientDrag * dtSeconds;
    particle.vy *= 1 - stage.ambientDrag * dtSeconds;
    particle.x += particle.vx * dtSeconds;
    particle.y += particle.vy * dtSeconds;

    for (const obstacle of stage.obstacles) {
      if (particle.guidedMs <= 0) {
        bounceParticle(particle, obstacle);
      }
    }

    if (distance(particle, stage.sink) <= stage.sink.radius - 4) {
      state.stageTargetDelivered += 1;
      state.deliveredTotal += 1;
      state.lastDeliveryAtMs = state.elapsedMs;
      scoreDelivery(state, pulse);
      if (state.stageTargetDelivered >= stage.stageTarget) {
        clearStage(state);
        return;
      }
      continue;
    }

    if (
      particle.lifeMs >= stage.emitter.maxLifeMs ||
      particle.x < -stage.missMargin ||
      particle.x > WORLD.width + stage.missMargin ||
      particle.y < -stage.missMargin ||
      particle.y > WORLD.height + stage.missMargin
    ) {
      handleMiss(state);
      continue;
    }

    survivors.push(particle);
  }

  state.particles = survivors;
}

function stepRunningState(state, dtMs) {
  state.elapsedMs += dtMs;
  state.stageBannerMs = Math.max(0, state.stageBannerMs - dtMs);

  if (state.elapsedMs >= TIME_LIMIT_MS) {
    state.mode = 'failed';
    state.finishedAtMs = state.elapsedMs;
    state.pointer.down = false;
    pushEvent(state, 'Time expired before the vault opened.');
    return;
  }

  stageParticleUpdate(state, dtMs);
}

function snapshotState(state) {
  const stage = state.currentStage;
  const pulse = getPulseState(state);
  const timeLeftMs = currentTimeLeftMs(state);
  const chamberFillRatio = stage.stageTarget
    ? clamp(state.stageTargetDelivered / stage.stageTarget, 0, 1)
    : 0;

  return {
    mode: state.mode,
    world: WORLD,
    score: Math.round(state.score),
    streak: state.streak,
    bestStreak: state.bestStreak,
    misses: state.misses,
    deliveredTotal: state.deliveredTotal,
    finalBonus: Math.round(state.finalBonus),
    timeLimitMs: TIME_LIMIT_MS,
    elapsedMs: Math.round(state.elapsedMs),
    timeLeftMs: Math.round(timeLeftMs),
    timeLeftLabel: `${(timeLeftMs / 1000).toFixed(1)}s`,
    pulse: {
      ...pulse,
      bonusHits: state.pulseBonusHits,
    },
    stage: {
      index: state.stageIndex + 1,
      total: state.totalStages,
      id: stage.id,
      name: stage.name,
      elapsedMs: Math.round(stageTimeMs(state)),
      target: stage.stageTarget,
      delivered: state.stageTargetDelivered,
      fillRatio: chamberFillRatio,
      statusText: state.stageStatusText,
      bannerMs: Math.round(state.stageBannerMs),
      clearTimes: state.stageResults,
    },
    sink: {
      x: stage.sink.x,
      y: stage.sink.y,
      radius: stage.sink.radius,
    },
    pointer: {
      x: Math.round(state.pointer.x),
      y: Math.round(state.pointer.y),
      down: state.pointer.down,
      radius: stage.field.radius + (pulse.active ? 34 : 0),
      captureRadius: stage.field.captureRadius + (pulse.active ? 14 : 0),
    },
    emitter: {
      x: stage.emitter.x,
      y: stage.emitter.y,
      spawnIntervalMs: stage.emitter.spawnIntervalMs,
    },
    obstacles: stage.obstacles.map((obstacle) => ({
      x: obstacle.x,
      y: obstacle.y,
      radius: obstacle.radius,
    })),
    particles: state.particles.slice(0, 16).map((particle) => ({
      id: particle.id,
      x: Math.round(particle.x),
      y: Math.round(particle.y),
      vx: Number(particle.vx.toFixed(2)),
      vy: Number(particle.vy.toFixed(2)),
      guidedMs: Math.round(particle.guidedMs),
      sparkle: Math.round(particle.sparkle),
    })),
    particleCount: state.particles.length,
    events: state.eventLog.slice(-6),
    palette: stage.palette,
  };
}

export function renderGameToText(snapshot) {
  const state = snapshot ?? snapshotState(createInitialState());
  return JSON.stringify({
    mode: state.mode,
    coordinate_system: 'origin_top_left_x_right_y_down',
    stage: state.stage,
    timeLeftMs: state.timeLeftMs,
    score: state.score,
    streak: state.streak,
    misses: state.misses,
    pulse: state.pulse,
    pointer: state.pointer,
    sink: state.sink,
    obstacles: state.obstacles,
    particleCount: state.particleCount,
    particles: state.particles,
    events: state.events,
  });
}

export function createGame({ seed = 1 } = {}) {
  let state = createInitialState(seed);

  const api = {
    advance(ms = FIXED_STEP_MS) {
      const totalMs = Math.max(ms, FIXED_STEP_MS);
      const steps = Math.max(1, Math.round(totalMs / FIXED_STEP_MS));
      const stepMs = totalMs / steps;

      state.displayMs += totalMs;
      if (state.mode !== 'paused') {
        for (let index = 0; index < steps; index += 1) {
          if (state.mode === 'running') {
            stepRunningState(state, stepMs);
          } else if (state.mode === 'title' || state.mode === 'finished' || state.mode === 'failed') {
            state.stageBannerMs = Math.max(0, state.stageBannerMs - stepMs);
          }

          if (state.mode === 'failed' || state.mode === 'finished') {
            break;
          }
        }
      }

      return api.getState();
    },
    getState() {
      return snapshotState(state);
    },
    getMutableState() {
      return state;
    },
    setPointer(x, y, down = state.pointer.down, source = 'mouse') {
      state.pointer.x = clamp(x, 40, WORLD.width - 40);
      state.pointer.y = clamp(y, 40, WORLD.height - 40);
      state.pointer.down = Boolean(down);
      state.pointer.source = source;
      return api.getState();
    },
    setPointerDown(down) {
      state.pointer.down = Boolean(down);
      return api.getState();
    },
    start() {
      if (state.mode === 'running') {
        return api.getState();
      }

      state = createInitialState(state.seed);
      state.mode = 'running';
      state.runStartedAtMs = 0;
      pushEvent(state, 'Run started.');
      loadStage(state, 0, { banner: true });
      return api.getState();
    },
    resetToTitle() {
      state = createInitialState(state.seed);
      pushEvent(state, 'Reset to title.');
      return api.getState();
    },
    togglePause() {
      if (state.mode === 'running') {
        state.mode = 'paused';
        pushEvent(state, 'Paused.');
      } else if (state.mode === 'paused') {
        state.mode = 'running';
        pushEvent(state, 'Resumed.');
      }
      return api.getState();
    },
  };

  return api;
}

export const STAGES = STAGE_DEFS.map((stage) => ({
  id: stage.id,
  name: stage.name,
  openingPointer: stage.openingPointer,
}));
