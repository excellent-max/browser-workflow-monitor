import { OBSERVER_VERSION } from './observer.mjs';

export function inspectPlayback({ catalog, confirmedIds, current, previous }) {
  const confirmed = new Set(confirmedIds);
  const plannedIndex = catalog.findIndex((id) => !confirmed.has(id));
  const plannedId = catalog[plannedIndex] ?? null;
  const activeIndex = catalog.indexOf(current.mediaId);
  const documentChanged = Boolean(previous && previous.documentId !== current.documentId);
  const sameMedia = previous && previous.mediaId === current.mediaId;
  // Sampled position changes can come from a manual seek or a reload.
  const rollbackSeconds = sameMedia && previous.position - current.position >= 5
    ? Math.round(previous.position - current.position)
    : 0;

  return {
    plannedId,
    playbackAhead: plannedIndex >= 0 && activeIndex > plannedIndex
      && current.position > 0 && !current.paused && !current.ended,
    documentChanged,
    rollbackSeconds,
    needsObserver: current.observerVersion !== OBSERVER_VERSION,
  };
}
