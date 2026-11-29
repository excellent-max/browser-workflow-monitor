import { inspectPlayback } from '../src/monitor.mjs';
import { installObserver, readSnapshot } from '../src/observer.mjs';

const storageKey = 'browser-workflow-monitor-demo';
const catalog = ['A', 'B'];
const { confirmedIds = [], previous = null } = JSON.parse(localStorage.getItem(storageKey) ?? '{}');
const state = { confirmedIds, previous };

const player = document.querySelector('#player');
const picker = document.querySelector('#media');
const report = document.querySelector('#report');
const confirm = document.querySelector('#confirm');

function check() {
  const video = player.contentDocument?.querySelector('video');
  if (!video) return;
  const mediaId = new URL(player.contentDocument.URL).searchParams.get('media');
  const current = readSnapshot(video, mediaId);
  const findings = inspectPlayback({ catalog, ...state, current });
  if (findings.needsObserver) installObserver(video, mediaId);
  state.previous = readSnapshot(video, mediaId);
  localStorage.setItem(storageKey, JSON.stringify(state));

  const lines = [
    `目录待确认 ${findings.plannedId ?? '无'} · 当前片段 ${mediaId}`,
    `已录入回执 ${state.confirmedIds.join('、') || '无'}`,
    `播放位置 ${current.position.toFixed(1)} 秒 · 最近媒体事件 ${current.lastEvent ?? '无'}`,
  ];
  if (findings.playbackAhead) lines.push('播放器已前进，保持当前片段。');
  if (findings.documentChanged) lines.push('播放器文档已更换。');
  if (findings.rollbackSeconds) lines.push(`同一片段的位置比上次低约 ${findings.rollbackSeconds} 秒。`);
  if (findings.needsObserver) lines.push('已安装当前文档的观察器。');
  confirm.disabled = state.confirmedIds.includes(mediaId);
  report.textContent = lines.join('\n');
}

function selectMedia() {
  confirm.disabled = true;
  player.src = `./player.html?media=${picker.value}`;
}

player.addEventListener('load', check);
picker.addEventListener('change', selectMedia);
document.querySelector('#check').addEventListener('click', check);
document.querySelector('#reload').addEventListener('click', () => player.contentWindow.location.reload());
confirm.addEventListener('click', () => {
  if (!state.previous) return;
  const { mediaId } = state.previous;
  if (!state.confirmedIds.includes(mediaId)) state.confirmedIds.push(mediaId);
  check();
});
document.querySelector('#reset').addEventListener('click', () => {
  localStorage.removeItem(storageKey);
  location.reload();
});
selectMedia();
