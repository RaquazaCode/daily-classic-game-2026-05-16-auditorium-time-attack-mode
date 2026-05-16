import {
  FIXED_STEP_MS,
  PULSE_ACTIVE_MS,
  PULSE_CYCLE_MS,
  STAGES,
  WORLD,
  createGame,
  renderGameToText,
} from './game-core.js';

const app = document.querySelector('#app');

app.innerHTML = `
  <main class="shell">
    <section class="hero-copy">
      <p class="eyebrow">Daily Classic Game</p>
      <h1>Auditorium Time-Attack Mode</h1>
      <p class="lede">
        Bend luminous particle streams through three concert-hall chambers before the shared clock runs out.
      </p>
    </section>
    <section class="playframe">
      <div class="canvas-wrap">
        <canvas id="game-canvas" width="${WORLD.width}" height="${WORLD.height}" aria-label="Auditorium Time-Attack Mode"></canvas>
      </div>
      <div class="controls">
        <button type="button" data-action="start">Start Run</button>
        <button type="button" data-action="pause">Pause</button>
        <button type="button" data-action="reset">Reset</button>
      </div>
      <section class="legend">
        <div>
          <strong>Controls</strong>
          <span>Move the mouse to place the resonance field.</span>
        </div>
        <div>
          <strong>Hold</strong>
          <span>Hold the left mouse button to capture particles into the chamber path.</span>
        </div>
        <div>
          <strong>Pulse</strong>
          <span>The harmony pulse repeats every ${(PULSE_CYCLE_MS / 1000).toFixed(1)}s and stays hot for ${(PULSE_ACTIVE_MS / 1000).toFixed(2)}s.</span>
        </div>
      </section>
    </section>
  </main>
`;

const canvas = document.querySelector('#game-canvas');
const context = canvas.getContext('2d');
const startButton = document.querySelector('[data-action="start"]');
const pauseButton = document.querySelector('[data-action="pause"]');
const resetButton = document.querySelector('[data-action="reset"]');
const game = createGame({ seed: 20260516 });
const manualClock = new URLSearchParams(window.location.search).get('manual_clock') === '1';
const pointer = { x: STAGES[0].openingPointer.x, y: STAGES[0].openingPointer.y, down: false };

let animationFrame = 0;
let lastFrameAt = performance.now();

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function syncButtonLabels(state) {
  startButton.textContent =
    state.mode === 'running'
      ? 'Run Live'
      : state.mode === 'finished'
        ? 'Restart Run'
        : state.mode === 'failed'
          ? 'Retry Run'
          : 'Start Run';
  pauseButton.textContent = state.mode === 'paused' ? 'Resume' : 'Pause';
  pauseButton.disabled = !['running', 'paused'].includes(state.mode);
}

function canvasPointToWorld(event) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = WORLD.width / rect.width;
  const scaleY = WORLD.height / rect.height;

  return {
    x: clamp((event.clientX - rect.left) * scaleX, 0, WORLD.width),
    y: clamp((event.clientY - rect.top) * scaleY, 0, WORLD.height),
  };
}

function updatePointerFromEvent(event, down = pointer.down) {
  const worldPoint = canvasPointToWorld(event);
  pointer.x = worldPoint.x;
  pointer.y = worldPoint.y;
  pointer.down = down;
  game.setPointer(pointer.x, pointer.y, pointer.down);
}

function applyAutomationPointer(x, y, down = pointer.down) {
  pointer.x = clamp(x, 0, WORLD.width);
  pointer.y = clamp(y, 0, WORLD.height);
  pointer.down = Boolean(down);
  game.setPointer(pointer.x, pointer.y, pointer.down, 'automation');
}

function beginRun() {
  game.start();
  const state = game.getState();
  pointer.x = state.pointer.x;
  pointer.y = state.pointer.y;
  pointer.down = false;
  syncButtonLabels(state);
  render(state);
}

function togglePause() {
  const state = game.togglePause();
  syncButtonLabels(state);
  render(state);
}

function resetGame() {
  const state = game.resetToTitle();
  pointer.x = state.pointer.x;
  pointer.y = state.pointer.y;
  pointer.down = false;
  syncButtonLabels(state);
  render(state);
}

function drawBackground(state) {
  const gradient = context.createLinearGradient(0, 0, 0, WORLD.height);
  gradient.addColorStop(0, state.palette.bgTop);
  gradient.addColorStop(1, state.palette.bgBottom);
  context.fillStyle = gradient;
  context.fillRect(0, 0, WORLD.width, WORLD.height);

  const stageGlow = context.createRadialGradient(
    state.sink.x,
    state.sink.y,
    40,
    state.sink.x,
    state.sink.y,
    580
  );
  stageGlow.addColorStop(0, `${state.palette.accent}55`);
  stageGlow.addColorStop(0.45, `${state.palette.accent}18`);
  stageGlow.addColorStop(1, `${state.palette.accent}00`);
  context.fillStyle = stageGlow;
  context.fillRect(0, 0, WORLD.width, WORLD.height);

  context.save();
  context.translate(WORLD.width * 0.72, WORLD.height * 0.18);
  context.strokeStyle = `${state.palette.accent}18`;
  context.lineWidth = 18;
  for (let index = 0; index < 14; index += 1) {
    context.beginPath();
    context.moveTo(0, 0);
    context.lineTo(-620 + index * 58, 620);
    context.stroke();
  }
  context.restore();
}

function drawEmitter(state) {
  context.save();
  context.translate(state.emitter.x, state.emitter.y);
  context.fillStyle = '#f5e7d5';
  context.strokeStyle = state.palette.trail;
  context.lineWidth = 6;
  context.beginPath();
  context.moveTo(-30, -28);
  context.lineTo(34, 0);
  context.lineTo(-30, 28);
  context.closePath();
  context.fill();
  context.stroke();

  context.beginPath();
  context.arc(-10, 0, 20, 0, Math.PI * 2);
  context.fillStyle = '#0d1521';
  context.fill();
  context.lineWidth = 3;
  context.strokeStyle = '#f5e7d5';
  context.stroke();

  context.restore();
}

function drawSink(state) {
  const outerRadius = state.sink.radius + 18;
  const fillAngle = state.stage.fillRatio * Math.PI * 2;

  context.save();
  context.translate(state.sink.x, state.sink.y);

  context.beginPath();
  context.arc(0, 0, outerRadius, 0, Math.PI * 2);
  context.fillStyle = `${state.palette.chamber}18`;
  context.fill();

  context.beginPath();
  context.arc(0, 0, state.sink.radius, -Math.PI / 2, -Math.PI / 2 + fillAngle);
  context.lineTo(0, 0);
  context.closePath();
  context.fillStyle = `${state.palette.accent}66`;
  context.fill();

  context.beginPath();
  context.arc(0, 0, state.sink.radius, 0, Math.PI * 2);
  context.fillStyle = state.palette.chamber;
  context.globalAlpha = 0.16;
  context.fill();
  context.globalAlpha = 1;
  context.lineWidth = 8;
  context.strokeStyle = state.palette.accentSoft;
  context.stroke();

  context.beginPath();
  context.arc(0, 0, state.sink.radius - 20, 0, Math.PI * 2);
  context.strokeStyle = `${state.palette.accent}88`;
  context.lineWidth = 3;
  context.stroke();

  context.fillStyle = '#081018';
  context.font = '700 18px "Avenir Next", "Trebuchet MS", sans-serif';
  context.textAlign = 'center';
  context.fillText(`${state.stage.delivered}/${state.stage.target}`, 0, 6);
  context.restore();
}

function drawObstacles(state) {
  for (const obstacle of state.obstacles) {
    const obstacleGradient = context.createRadialGradient(
      obstacle.x - 12,
      obstacle.y - 18,
      8,
      obstacle.x,
      obstacle.y,
      obstacle.radius
    );
    obstacleGradient.addColorStop(0, `${state.palette.accent}22`);
    obstacleGradient.addColorStop(1, state.palette.obstacle);
    context.fillStyle = obstacleGradient;
    context.beginPath();
    context.arc(obstacle.x, obstacle.y, obstacle.radius, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = `${state.palette.accentSoft}66`;
    context.lineWidth = 2;
    context.stroke();
  }
}

function drawPulseGrid(state) {
  const intensity = state.pulse.active ? 0.16 + state.pulse.intensity * 0.22 : 0.08;
  context.save();
  context.strokeStyle = `${state.palette.accent}${Math.round(intensity * 255)
    .toString(16)
    .padStart(2, '0')}`;
  context.lineWidth = 1;
  for (let x = 80; x < WORLD.width; x += 84) {
    context.beginPath();
    context.moveTo(x, 0);
    context.lineTo(x, WORLD.height);
    context.stroke();
  }
  for (let y = 96; y < WORLD.height; y += 84) {
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(WORLD.width, y);
    context.stroke();
  }
  context.restore();
}

function drawParticles(state) {
  for (const particle of state.particles) {
    const glow = particle.guidedMs > 0 ? 18 : 10;
    context.save();
    context.shadowBlur = glow + particle.sparkle * 0.04;
    context.shadowColor = state.palette.accentSoft;
    context.fillStyle = particle.guidedMs > 0 ? state.palette.accentSoft : state.palette.accent;
    context.beginPath();
    context.arc(particle.x, particle.y, 7, 0, Math.PI * 2);
    context.fill();
    context.restore();

    if (particle.guidedMs > 0) {
      context.save();
      context.strokeStyle = `${state.palette.accentSoft}55`;
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(particle.x, particle.y);
      context.lineTo(
        particle.x - particle.vx * 0.08,
        particle.y - particle.vy * 0.08
      );
      context.stroke();
      context.restore();
    }
  }
}

function drawPointer(state) {
  const radius = state.pointer.radius;
  context.save();
  context.translate(state.pointer.x, state.pointer.y);
  context.strokeStyle = state.pointer.down ? state.palette.accentSoft : `${state.palette.accent}aa`;
  context.lineWidth = state.pointer.down ? 4 : 2;
  context.beginPath();
  context.arc(0, 0, radius, 0, Math.PI * 2);
  context.stroke();

  context.beginPath();
  context.arc(0, 0, state.pointer.captureRadius, 0, Math.PI * 2);
  context.setLineDash([8, 10]);
  context.strokeStyle = `${state.palette.chamber}88`;
  context.stroke();
  context.setLineDash([]);

  context.fillStyle = `${state.palette.accentSoft}33`;
  context.beginPath();
  context.arc(0, 0, state.pointer.down ? 12 : 8, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function drawHud(state) {
  context.save();
  context.fillStyle = 'rgba(4, 7, 12, 0.62)';
  context.fillRect(36, 28, WORLD.width - 72, 82);

  context.fillStyle = '#f8f4ea';
  context.font = '700 24px "Avenir Next", "Trebuchet MS", sans-serif';
  context.textAlign = 'left';
  context.fillText(`${state.stage.index}/${state.stage.total}  ${state.stage.name}`, 64, 64);

  context.font = '600 18px "Avenir Next", "Trebuchet MS", sans-serif';
  context.fillStyle = '#e4d0b2';
  context.fillText(state.stage.statusText, 64, 90);

  context.textAlign = 'right';
  context.fillStyle = '#f8f4ea';
  context.fillText(`Score ${state.score}`, WORLD.width - 66, 64);
  context.fillStyle = '#e4d0b2';
  context.fillText(`Time ${state.timeLeftLabel}  ·  Streak ${state.streak}`, WORLD.width - 66, 90);

  const pulseWidth = 212;
  const pulseX = WORLD.width - 66 - pulseWidth;
  context.fillStyle = 'rgba(255,255,255,0.12)';
  context.fillRect(pulseX, 36, pulseWidth, 10);
  context.fillStyle = state.pulse.active ? state.palette.accentSoft : `${state.palette.accent}88`;
  context.fillRect(pulseX, 36, pulseWidth * (state.pulse.phaseMs / PULSE_CYCLE_MS), 10);
  context.restore();
}

function drawOverlayCard(title, lines, hint) {
  context.save();
  context.fillStyle = 'rgba(8, 10, 18, 0.72)';
  context.fillRect(0, 0, WORLD.width, WORLD.height);

  context.fillStyle = 'rgba(15, 22, 38, 0.95)';
  context.strokeStyle = '#f2c479';
  context.lineWidth = 2;
  roundedRect(context, 232, 134, 816, 452, 32);
  context.fill();
  context.stroke();

  context.textAlign = 'center';
  context.fillStyle = '#f8f4ea';
  context.font = '700 54px "Avenir Next", "Trebuchet MS", sans-serif';
  context.fillText(title, WORLD.width / 2, 228);

  context.font = '600 22px "Avenir Next", "Trebuchet MS", sans-serif';
  context.fillStyle = '#f2c479';
  lines.forEach((line, index) => {
    context.fillText(line, WORLD.width / 2, 300 + index * 40);
  });

  context.font = '500 18px "Avenir Next", "Trebuchet MS", sans-serif';
  context.fillStyle = '#d7d1c1';
  context.fillText(hint, WORLD.width / 2, 510);
  context.restore();
}

function roundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function render(state = game.getState()) {
  syncButtonLabels(state);
  drawBackground(state);
  drawPulseGrid(state);
  drawObstacles(state);
  drawSink(state);
  drawEmitter(state);
  drawParticles(state);
  drawPointer(state);
  drawHud(state);

  if (state.stage.bannerMs > 0 && state.mode === 'running') {
    context.save();
    context.fillStyle = 'rgba(0, 0, 0, 0.58)';
    context.fillRect(372, 130, 536, 88);
    context.strokeStyle = `${state.palette.accentSoft}88`;
    context.lineWidth = 2;
    context.strokeRect(372, 130, 536, 88);
    context.textAlign = 'center';
    context.fillStyle = '#f8f4ea';
    context.font = '700 34px "Avenir Next", "Trebuchet MS", sans-serif';
    context.fillText(state.stage.name, WORLD.width / 2, 178);
    context.restore();
  }

  if (state.mode === 'title') {
    drawOverlayCard(
      'Bend the Hall',
      [
        'Move the resonance field across the stream.',
        'Hold the mouse button to capture particles.',
        'Clear all 3 chambers before the shared timer ends.',
      ],
      'Press Enter or click Start Run. Press F for fullscreen.'
    );
  } else if (state.mode === 'paused') {
    drawOverlayCard(
      'Paused',
      [
        `Score ${state.score} · Time left ${state.timeLeftLabel}`,
        `Stage ${state.stage.index}/${state.stage.total} · ${state.stage.name}`,
      ],
      'Press P or click Pause to resume.'
    );
  } else if (state.mode === 'finished') {
    drawOverlayCard(
      'Hall Cleared',
      [
        `Final score ${state.score}`,
        `Best streak ${state.bestStreak} · Pulse bonuses ${state.pulse.bonusHits}`,
        `Misses ${state.misses} · Final bonus ${state.finalBonus}`,
      ],
      'Press Enter or click Start Run to replay the route.'
    );
  } else if (state.mode === 'failed') {
    drawOverlayCard(
      'Time Up',
      [
        `Reached stage ${state.stage.index}/${state.stage.total}`,
        `Score ${state.score} · Misses ${state.misses}`,
      ],
      'Press Enter or click Start Run to try again.'
    );
  }
}

function handleFrame(now) {
  const delta = Math.min(32, now - lastFrameAt || FIXED_STEP_MS);
  lastFrameAt = now;
  const state = game.advance(delta);
  render(state);
  animationFrame = window.requestAnimationFrame(handleFrame);
}

canvas.addEventListener('mousemove', (event) => {
  updatePointerFromEvent(event);
});

canvas.addEventListener('mousedown', (event) => {
  updatePointerFromEvent(event, true);
});

window.addEventListener('mouseup', () => {
  pointer.down = false;
  game.setPointer(pointer.x, pointer.y, false);
});

canvas.addEventListener('mouseleave', () => {
  pointer.down = false;
  game.setPointer(pointer.x, pointer.y, false);
});

startButton.addEventListener('click', beginRun);
pauseButton.addEventListener('click', togglePause);
resetButton.addEventListener('click', resetGame);

window.addEventListener('keydown', (event) => {
  if (event.repeat) {
    return;
  }

  const key = event.key.toLowerCase();
  if (key === 'enter') {
    beginRun();
  } else if (key === 'p') {
    togglePause();
  } else if (key === 'r') {
    resetGame();
  } else if (key === 'f') {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  } else if (key === ' ') {
    pointer.down = true;
    game.setPointer(pointer.x, pointer.y, true, 'keyboard');
  }
});

window.addEventListener('keyup', (event) => {
  if (event.key === ' ') {
    pointer.down = false;
    game.setPointer(pointer.x, pointer.y, false, 'keyboard');
  }
});

window.advanceTime = (ms) => {
  const state = game.advance(ms);
  render(state);
  return state;
};

window.render_game_to_text = () => renderGameToText(game.getState());
window.getAutomationState = () => game.getState();
window.setAutomationPointer = (x, y, down = true) => {
  applyAutomationPointer(x, y, down);
  const state = game.getState();
  render(state);
  return state;
};

if (!manualClock) {
  animationFrame = window.requestAnimationFrame(handleFrame);
}

window.addEventListener('beforeunload', () => {
  if (animationFrame) {
    window.cancelAnimationFrame(animationFrame);
  }
});

render(game.getState());
