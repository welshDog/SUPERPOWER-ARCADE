// HYPERFOCUS ARCADE just-play mode: play the chambers, collect nothing, send nothing.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const ArcadeMode = require('../js/core/arcadeMode.js');

test('isJustPlay is only true when the arcade bridge says so', () => {
  assert.equal(ArcadeMode.isJustPlay({}), false);
  assert.equal(ArcadeMode.isJustPlay({ HFZArcade: {} }), false);
  assert.equal(ArcadeMode.isJustPlay({ HFZArcade: { isArcade: 'yes' } }), false);
  assert.equal(ArcadeMode.isJustPlay({ HFZArcade: { isArcade: true } }), true);
  assert.equal(ArcadeMode.isJustPlay(null), false);
});

test('memoryStorage round-trips and never touches real localStorage', () => {
  const touched = [];
  global.localStorage = { getItem: () => touched.push('get'), setItem: () => touched.push('set'), removeItem: () => touched.push('rm') };
  const s = ArcadeMode.memoryStorage();
  assert.equal(s.getItem('spa_run'), null);
  s.setItem('spa_run', { a: 1 });
  assert.equal(s.getItem('spa_run'), '[object Object]', 'stores strings like real Storage');
  s.setItem('k', '1'); s.removeItem('k');
  assert.equal(s.getItem('k'), null);
  assert.deepEqual(touched, []);
  delete global.localStorage;
});

const app = readFileSync(join(__dirname, '..', 'app.js'), 'utf8');
const body = (name) => {
  const start = app.indexOf(`function ${name}(`);
  assert.ok(start >= 0, `${name} exists`);
  const end = app.slice(start).search(/\r?\n  \}\r?\n/);
  assert.ok(end > 0, `${name} has a closing brace`);
  return app.slice(start, start + end);
};

test('network and profile paths bail out first in just-play mode', () => {
  for (const fn of ['sendRun', 'tryQuestCode', 'showShare', 'reveal', 'showLostScore', 'showFork', 'persistRun']) {
    const firstLine = body(fn).split('\n').slice(1).find((l) => l.trim());
    assert.match(firstLine, /^\s*if \(JUST_PLAY\) return/, `${fn} must start with the JUST_PLAY guard`);
  }
});

test('just-play tracker and run store use memory storage, not localStorage', () => {
  const nrs = body('newRunState');
  assert.match(nrs, /new SignalTracker\(\{ storage: runStorage\(\) \}\)/);
  assert.match(nrs, /new RunStateStore\(\{ storage: runStorage\(\) \}\)/);
  assert.match(app, /const runStorage = \(\) => \(JUST_PLAY \? ArcadeMode\.memoryStorage\(\) : SAFE_LS\)/);
});

test('arcade-done screen exists and arcadeMode loads before app.js', () => {
  const html = readFileSync(join(__dirname, '..', 'index.html'), 'utf8');
  assert.match(html, /id="screen-arcade-done"/);
  assert.match(html, /id="arcade-done-coins"/);
  assert.ok(html.indexOf('js/core/arcadeMode.js') > 0 && html.indexOf('js/core/arcadeMode.js') < html.indexOf('src="app.js"'));
});

test('safeStorage falls back to memory when localStorage throws or is missing', () => {
  const throwing = {};
  Object.defineProperty(throwing, 'localStorage', { get() { throw new Error('SecurityError'); } });
  for (const win of [throwing, { localStorage: null }, {}]) {
    const s = ArcadeMode.safeStorage(win);
    s.setItem('k', 'v');
    assert.equal(s.getItem('k'), 'v');
  }
  const real = { localStorage: { getItem: () => 'real', setItem() {}, removeItem() {} } };
  assert.equal(ArcadeMode.safeStorage(real).getItem('x'), 'real');
});

test('the arcade build flag forces just-play even if the bridge failed to load', () => {
  assert.equal(ArcadeMode.isJustPlay({ SPA_ARCADE_BUILD: true }), true);
  assert.equal(ArcadeMode.isJustPlay({ SPA_ARCADE_BUILD: 'yes' }), false);
});

test('reduced motion follows the arcade setting, else the OS', () => {
  const os = (reduce) => () => ({ matches: reduce });
  assert.equal(ArcadeMode.prefersReducedMotion({ HFZArcade: { prefersReducedMotion: () => true }, matchMedia: os(false) }), true);
  assert.equal(ArcadeMode.prefersReducedMotion({ HFZArcade: { prefersReducedMotion: () => false }, matchMedia: os(true) }), false);
  assert.equal(ArcadeMode.prefersReducedMotion({ matchMedia: os(true) }), true);
  assert.equal(ArcadeMode.prefersReducedMotion({}), false);
});

test('arcadeSoundOff is true only when the arcade says sound is off', () => {
  assert.equal(ArcadeMode.arcadeSoundOff({ HFZArcade: { getSettings: () => ({ sound: false }) } }), true);
  assert.equal(ArcadeMode.arcadeSoundOff({ HFZArcade: { getSettings: () => ({ sound: true }) } }), false);
  assert.equal(ArcadeMode.arcadeSoundOff({}), false);
});

test('app.js boots on safe storage and arcade-aware motion', () => {
  assert.match(app, /const SAFE_LS = ArcadeMode\.safeStorage\(window\)/);
  assert.doesNotMatch(app, /storage: window\.localStorage/, 'no direct localStorage handed to constructors');
  assert.doesNotMatch(app, /matchMedia\('\(prefers-reduced-motion/, 'motion goes through ArcadeMode.prefersReducedMotion');
});
