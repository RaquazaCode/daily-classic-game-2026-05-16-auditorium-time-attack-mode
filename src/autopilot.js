export function createPilot() {
  return {
    nextAction(snapshot) {
      if (snapshot.mode === 'title' || snapshot.mode === 'finished' || snapshot.mode === 'failed') {
        return {
          buttons: ['enter'],
          pointer: { x: 416, y: 500 },
          down: false,
        };
      }

      if (snapshot.mode === 'paused') {
        return {
          buttons: ['p'],
          pointer: snapshot.pointer,
          down: false,
        };
      }

      const pointer = pointerForStage(snapshot.stage.id, snapshot.stage.elapsedMs, snapshot.timeLeftMs);

      return {
        buttons: ['left_mouse_button'],
        pointer,
        down: true,
      };
    },
  };
}

function pointerForStage(stageId, elapsedMs, timeLeftMs) {
  const t = elapsedMs;

  if (stageId === 'foyer-spiral') {
    if (t < 3500) return { x: 404, y: 484 };
    if (t < 6900) return { x: 524, y: 414 };
    return { x: 676, y: 326 + Math.sin(timeLeftMs / 900) * 10 };
  }

  if (stageId === 'velvet-run') {
    if (t < 2800) return { x: 356, y: 230 };
    if (t < 6300) return { x: 612, y: 306 };
    return { x: 808, y: 444 + Math.cos(timeLeftMs / 780) * 12 };
  }

  if (t < 2800) return { x: 642, y: 468 };
  if (t < 6200) return { x: 758, y: 346 };
  return { x: 888, y: 246 + Math.sin(timeLeftMs / 820) * 8 };
}

export function advanceWithPilot(game, pilot, ms) {
  const before = game.getState();
  const action = pilot.nextAction(before);

  if (action.buttons.includes('enter')) {
    game.start();
  }

  if (action.buttons.includes('p')) {
    game.togglePause();
  }

  if (action.pointer) {
    game.setPointer(action.pointer.x, action.pointer.y, action.down, 'pilot');
  } else {
    game.setPointerDown(action.down);
  }

  const snapshot = game.advance(ms);
  return { action, snapshot };
}
