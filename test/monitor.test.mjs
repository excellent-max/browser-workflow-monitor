import assert from 'node:assert/strict';
import test from 'node:test';
import { inspectPlayback } from '../src/monitor.mjs';
import { installObserver, OBSERVER_VERSION, readSnapshot } from '../src/observer.mjs';

const snapshot = (overrides = {}) => ({
  mediaId: 'A', documentId: 100, position: 9, paused: false, ended: false,
  observerVersion: OBSERVER_VERSION, ...overrides,
});
const inspect = (current, previous, confirmedIds = []) => inspectPlayback({
  catalog: ['A', 'B'], confirmedIds, current, previous,
});

test('a stale confirmation leaves a later playing item alone', () => {
  const later = snapshot({ mediaId: 'B', position: 1 });
  const result = inspect(later, snapshot());
  assert.equal(result.plannedId, 'A');
  assert.equal(result.playbackAhead, true);
  assert.equal(result.rollbackSeconds, 0);
  assert.equal(inspect({ ...later, paused: true }).playbackAhead, false);
  assert.equal(inspect({ ...later, mediaId: 'unknown' }).playbackAhead, false);
  assert.equal(inspect(later, null, ['A']).plannedId, 'B');
  assert.equal(inspect(later, null, ['A', 'B']).plannedId, null);
});

test('a fresh document can lose the observer and roll back the same item', () => {
  const current = snapshot({ documentId: 200, position: 1, observerVersion: null });
  assert.deepEqual(inspect(current, snapshot()), {
    plannedId: 'A', playbackAhead: false, documentChanged: true,
    rollbackSeconds: 8, needsObserver: true,
  });
  assert.equal(inspect(snapshot({ position: 5 }), snapshot()).rollbackSeconds, 0);
  assert.equal(inspect(snapshot({ position: 4 }), snapshot()).rollbackSeconds, 5);
  const upgraded = inspect(snapshot({ observerVersion: 0 }), snapshot());
  assert.equal(upgraded.documentChanged, false);
  assert.equal(upgraded.needsObserver, true);
});

test('installation preserves current events and rebinds when identity changes', () => {
  const video = Object.assign(new EventTarget(), {
    ownerDocument: { defaultView: { performance: { timeOrigin: 100 } } },
    currentTime: 1, paused: false, ended: false,
  });
  assert.equal(readSnapshot(video, 'A').observerVersion, null);
  installObserver(video, 'A');
  video.dispatchEvent(new Event('play'));
  installObserver(video, 'A');
  assert.equal(readSnapshot(video, 'A').lastEvent, 'play');
  installObserver(video, 'B');
  assert.equal(readSnapshot(video, 'A').observerVersion, null);
  assert.equal(readSnapshot(video, 'B').lastEvent, null);
  video.currentTime = 6;
  video.dispatchEvent(new Event('seeked'));
  assert.equal(readSnapshot(video, 'B').position, 6);
  assert.equal(readSnapshot(video, 'B').lastEvent, 'seeked');
});
