import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

import { chromium } from 'playwright';
import { PNG } from 'pngjs';
import gifenc from 'gifenc';

import { createPilot } from '../src/autopilot.js';
import { FIXED_STEP_MS, WORLD } from '../src/game-core.js';

const root = process.cwd();
const outDir = path.join(root, 'artifacts', 'playwright');
const gifDir = path.join(root, 'assets', 'gifs');
const serverUrl = 'http://127.0.0.1:4173/?manual_clock=1';
const { GIFEncoder, applyPalette, quantize } = gifenc;

rmSync(outDir, { recursive: true, force: true });
rmSync(gifDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
mkdirSync(gifDir, { recursive: true });

const server = spawn('pnpm', ['dev', '--host', '127.0.0.1', '--port', '4173'], {
  cwd: root,
  stdio: ['ignore', 'pipe', 'pipe'],
});

let ready = false;
const serverLogs = [];

function collectServerLogs(chunk) {
  const text = chunk.toString();
  serverLogs.push(text);
  if (text.includes('http://127.0.0.1:4173')) {
    ready = true;
  }
}

server.stdout.on('data', collectServerLogs);
server.stderr.on('data', collectServerLogs);

async function waitReady(timeoutMs = 30000) {
  const startedAt = Date.now();
  while (!ready) {
    if (Date.now() - startedAt > timeoutMs) {
      throw new Error('dev server did not become ready in time');
    }
    await new Promise((resolve) => setTimeout(resolve, 120));
  }
}

function writeJson(fileName, payload) {
  writeFileSync(path.join(outDir, fileName), `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
}

async function createFramesDir(name) {
  const dir = path.join(outDir, `frames-${name}`);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  return dir;
}

async function captureFrame(page, dir, index) {
  await page.screenshot({
    path: path.join(dir, `frame-${String(index).padStart(2, '0')}.png`),
    fullPage: true,
  });
}

function createGif(framesDir, outputFile) {
  const files = readdirSync(framesDir)
    .filter((name) => name.endsWith('.png'))
    .sort();

  if (!files.length) {
    throw new Error(`no frames found for ${outputFile}`);
  }

  const frames = files.map((fileName) =>
    PNG.sync.read(readFileSync(path.join(framesDir, fileName)))
  );
  const totalLength = frames.reduce((sum, frame) => sum + frame.data.length, 0);
  const combined = new Uint8Array(totalLength);
  let offset = 0;
  for (const frame of frames) {
    combined.set(frame.data, offset);
    offset += frame.data.length;
  }

  const palette = quantize(combined, 256);
  const gif = GIFEncoder();

  for (const frame of frames) {
    const indexed = applyPalette(frame.data, palette);
    gif.writeFrame(indexed, frame.width, frame.height, {
      palette,
      delay: 16,
    });
  }

  writeFileSync(outputFile, gif.bytes());
}

function toPagePoint(box, point) {
  return {
    x: Math.round(box.x + (point.x / WORLD.width) * box.width),
    y: Math.round(box.y + (point.y / WORLD.height) * box.height),
  };
}

async function getState(page) {
  return page.evaluate(() => window.getAutomationState());
}

(async () => {
  let browser;
  const browserLogs = [];

  try {
    await waitReady();

    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({
      viewport: {
        width: 1600,
        height: 1500,
      },
    });

    page.on('console', (message) => {
      browserLogs.push(`[${message.type()}] ${message.text()}`);
    });
    page.on('pageerror', (error) => {
      browserLogs.push(`[pageerror] ${error.message}`);
    });

    await page.goto(serverUrl, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => typeof window.advanceTime === 'function');
    await page.waitForFunction(() => typeof window.render_game_to_text === 'function');
    await page.waitForFunction(() => typeof window.getAutomationState === 'function');
    await page.waitForFunction(() => typeof window.setAutomationPointer === 'function');

    const pilot = createPilot();
    const canvas = page.locator('#game-canvas');
    const box = await canvas.boundingBox();
    if (!box) {
      throw new Error('game canvas not found');
    }

    const titleState = await getState(page);
    await page.screenshot({ path: path.join(outDir, 'shot-0-title-start.png'), fullPage: true });
    writeJson('state-0-title-start.json', titleState);

    const routeFrames = await createFramesDir('stage-one-route');
    const pulseFrames = await createFramesDir('beat-pulse-bend');
    const finishFrames = await createFramesDir('final-clear');
    await captureFrame(page, routeFrames, 0);

    const startButton = page.locator('[data-action="start"]').first();
    const startBox = await startButton.boundingBox();
    if (!startBox) {
      throw new Error('start button not found');
    }
    await startButton.click();

    const actionSteps = [
      {
        buttons: ['left_mouse_button'],
        mouse_x: Math.round(startBox.x + startBox.width / 2),
        mouse_y: Math.round(startBox.y + startBox.height / 2),
        frames: 1,
      },
    ];
    const trace = [];

    let snapshot = await getState(page);
    let routeIndex = 1;
    let pulseIndex = 0;
    let finishIndex = 0;
    let shotStage = false;
    let shotPulse = false;
    let shotPause = false;

    for (let step = 0; step < 420; step += 1) {
      const action = pilot.nextAction(snapshot);
      const pointer = action.pointer ?? snapshot.pointer;
      const pagePoint = toPagePoint(box, pointer);
      const frames = snapshot.mode === 'running' ? 7 : 1;

      await page.mouse.move(pagePoint.x, pagePoint.y);
      await page.evaluate(
        ({ x, y, down }) => window.setAutomationPointer(x, y, down),
        { x: pointer.x, y: pointer.y, down: action.down }
      );

      if (action.buttons.includes('enter')) {
        await page.keyboard.press('Enter');
      }

      actionSteps.push({
        buttons: action.down ? ['left_mouse_button'] : [],
        mouse_x: pagePoint.x,
        mouse_y: pagePoint.y,
        frames,
      });

      snapshot = await page.evaluate((ms) => window.advanceTime(ms), Math.round(frames * FIXED_STEP_MS));
      trace.push({
        step,
        mode: snapshot.mode,
        score: snapshot.score,
        stage: snapshot.stage,
        pulse: snapshot.pulse,
        pointer,
      });

      if (snapshot.mode === 'running' && snapshot.stage.index === 1 && routeIndex < 7) {
        await captureFrame(page, routeFrames, routeIndex);
        routeIndex += 1;
      }

      if (snapshot.mode === 'running' && snapshot.pulse.active && snapshot.stage.index >= 2 && pulseIndex < 7) {
        await captureFrame(page, pulseFrames, pulseIndex);
        pulseIndex += 1;
      }

      if (snapshot.mode === 'finished' && finishIndex < 6) {
        await captureFrame(page, finishFrames, finishIndex);
        finishIndex += 1;
      }

      if (!shotStage && snapshot.mode === 'running' && snapshot.stage.index === 1 && snapshot.stage.delivered >= 4) {
        await page.screenshot({ path: path.join(outDir, 'shot-1-stage-one-route.png'), fullPage: true });
        writeJson('state-1-stage-one-route.json', snapshot);
        shotStage = true;
      }

      if (!shotPulse && snapshot.mode === 'running' && snapshot.stage.index >= 2 && snapshot.pulse.active) {
        await page.screenshot({ path: path.join(outDir, 'shot-2-beat-pulse-bend.png'), fullPage: true });
        writeJson('state-2-beat-pulse-bend.json', snapshot);
        shotPulse = true;
      }

      if (!shotPause && snapshot.mode === 'running' && snapshot.stage.index >= 2 && snapshot.stage.delivered >= 3) {
        const beforePause = snapshot;
        await page.keyboard.press('KeyP');
        actionSteps.push({
          buttons: ['p'],
          mouse_x: pagePoint.x,
          mouse_y: pagePoint.y,
          frames: 10,
        });
        snapshot = await page.evaluate((ms) => window.advanceTime(ms), Math.round(10 * FIXED_STEP_MS));
        const afterPause = await getState(page);
        await page.screenshot({ path: path.join(outDir, 'shot-3-paused.png'), fullPage: true });
        writeJson('state-3-paused.json', {
          before: beforePause,
          after: afterPause,
        });
        await page.keyboard.press('KeyP');
        shotPause = true;
      }

      if (snapshot.mode === 'finished') {
        break;
      }
    }

    if (snapshot.mode !== 'finished') {
      throw new Error(`expected finished run, got ${snapshot.mode}`);
    }

    await page.screenshot({ path: path.join(outDir, 'shot-4-final-clear.png'), fullPage: true });
    writeJson('state-4-final-clear.json', snapshot);
    writeFileSync(path.join(outDir, 'render_game_to_text.txt'), `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8');

    const resetButton = page.locator('[data-action="reset"]').first();
    const resetBox = await resetButton.boundingBox();
    if (!resetBox) {
      throw new Error('reset button not found');
    }
    await resetButton.click();
    const resetState = await getState(page);
    actionSteps.push({
      buttons: ['left_mouse_button'],
      mouse_x: Math.round(resetBox.x + resetBox.width / 2),
      mouse_y: Math.round(resetBox.y + resetBox.height / 2),
      frames: 1,
    });
    await page.screenshot({ path: path.join(outDir, 'shot-5-reset-title.png'), fullPage: true });
    writeJson('state-5-reset-title.json', resetState);

    writeJson('action_payload.json', { steps: actionSteps });
    writeJson('trace.json', trace);
    writeFileSync(path.join(outDir, 'browser.log'), browserLogs.join('\n'), 'utf8');
    writeFileSync(path.join(outDir, 'server.log'), serverLogs.join(''), 'utf8');

    createGif(routeFrames, path.join(gifDir, 'clip-01-stage-one-route.gif'));
    createGif(pulseFrames, path.join(gifDir, 'clip-02-beat-pulse-bend.gif'));
    createGif(finishFrames, path.join(gifDir, 'clip-03-final-clear.gif'));

    console.log(JSON.stringify({
      status: 'ok',
      score: snapshot.score,
      timeLeftMs: snapshot.timeLeftMs,
      pulseBonusHits: snapshot.pulse.bonusHits,
      finalBonus: snapshot.finalBonus,
    }, null, 2));
  } finally {
    if (browser) {
      await browser.close();
    }
    server.kill('SIGTERM');
  }
})().catch((error) => {
  console.error(error);
  server.kill('SIGTERM');
  process.exitCode = 1;
});
