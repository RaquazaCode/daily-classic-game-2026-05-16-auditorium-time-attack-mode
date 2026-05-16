import assert from 'node:assert/strict';
import test from 'node:test';

import { advanceWithPilot, createPilot } from '../src/autopilot.js';
import { createGame } from '../src/game-core.js';

test('title state is exposed before the run starts', () => {
  const game = createGame({ seed: 20260516 });
  const snapshot = game.getState();

  assert.equal(snapshot.mode, 'title');
  assert.equal(snapshot.stage.index, 1);
  assert.equal(snapshot.score, 0);
});

test('pilot route clears the full run and pause freezes state', () => {
  const game = createGame({ seed: 20260516 });
  const pilot = createPilot();

  game.start();
  let snapshot = game.getState();
  let pauseProved = false;

  for (let step = 0; step < 420; step += 1) {
    ({ snapshot } = advanceWithPilot(game, pilot, 120));

    if (!pauseProved && snapshot.mode === 'running' && snapshot.stage.index >= 2 && snapshot.stage.delivered >= 3) {
      game.togglePause();
      const before = game.getState();
      game.advance(1000);
      const after = game.getState();
      assert.equal(before.elapsedMs, after.elapsedMs);
      assert.equal(before.score, after.score);
      assert.equal(before.pointer.x, after.pointer.x);
      assert.equal(before.pointer.y, after.pointer.y);
      game.togglePause();
      pauseProved = true;
    }

    if (snapshot.mode === 'finished') {
      break;
    }
  }

  assert.equal(snapshot.mode, 'finished');
  assert.equal(snapshot.stage.index, 3);
  assert.equal(snapshot.stage.delivered, snapshot.stage.target);
  assert(snapshot.score >= 3600, `expected score >= 3600, got ${snapshot.score}`);
  assert(snapshot.timeLeftMs >= 9000, `expected time left >= 9000ms, got ${snapshot.timeLeftMs}`);
  assert(snapshot.pulse.bonusHits >= 6, `expected at least 6 pulse bonuses, got ${snapshot.pulse.bonusHits}`);
  assert(snapshot.bestStreak >= 10, `expected streak >= 10, got ${snapshot.bestStreak}`);
  assert(pauseProved, 'expected pause proof to run');
});
