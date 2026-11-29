export const OBSERVER_VERSION = 1;

const observers = new WeakMap();
const mediaEvents = ['loadedmetadata', 'timeupdate', 'play', 'pause', 'ended', 'seeking', 'seeked'];

export function installObserver(video, mediaId) {
  const previous = observers.get(video);
  if (previous?.mediaId === mediaId && previous.version === OBSERVER_VERSION) return;
  previous?.listeners.abort();

  const listeners = new AbortController();
  const state = { mediaId, version: OBSERVER_VERSION, listeners, lastEvent: null };
  for (const name of mediaEvents) {
    video.addEventListener(name, (event) => {
      state.lastEvent = event.type;
    }, { signal: listeners.signal });
  }
  observers.set(video, state);
}

export function readSnapshot(video, mediaId) {
  const state = observers.get(video);
  const observer = state?.mediaId === mediaId ? state : null;
  return {
    mediaId,
    documentId: video.ownerDocument.defaultView.performance.timeOrigin,
    observerVersion: observer?.version ?? null,
    lastEvent: observer?.lastEvent ?? null,
    position: video.currentTime,
    paused: video.paused,
    ended: video.ended,
  };
}
