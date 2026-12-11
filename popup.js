const enabledEl = document.getElementById('enabled');
const countEl = document.getElementById('count');
const shortsEl = document.getElementById('blockShorts');

chrome.storage.local.get({ enabled: true, blocked: 0, blockShorts: true }, (s) => {
  enabledEl.checked = s.enabled;
  shortsEl.checked = s.blockShorts;
  countEl.textContent = s.blocked;
});

enabledEl.addEventListener('change', () => {
  chrome.storage.local.set({ enabled: enabledEl.checked });
});

shortsEl.addEventListener('change', () => {
  chrome.storage.local.set({ blockShorts: shortsEl.checked });
});

document.getElementById('reset').addEventListener('click', () => {
  chrome.storage.local.set({ blocked: 0 });
  countEl.textContent = 0;
});

chrome.storage.onChanged.addListener((c) => {
  if (c.blocked) countEl.textContent = c.blocked.newValue;
});
