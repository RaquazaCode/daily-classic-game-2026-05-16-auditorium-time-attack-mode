import test from 'node:test';
import assert from 'node:assert/strict';

import { placeholderGameState } from '../src/game-core.js';

test('placeholder scaffold exposes title mode', () => {
  assert.equal(placeholderGameState().mode, 'title');
});

