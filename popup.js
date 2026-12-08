const enabledEl = document.getElementById('enabled');
const countEl = document.getElementById('count');

chrome.storage.local.get({ enabled: true, blocked: 0 }, (s) => {
  enabledEl.checked = s.enabled;
  countEl.textContent = s.blocked;
});

enabledEl.addEventListener('change', () => {
  chrome.storage.local.set({ enabled: enabledEl.checked });
});

document.getElementById('reset').addEventListener('click', () => {
  chrome.storage.local.set({ blocked: 0 });
  countEl.textContent = 0;
});

chrome.storage.onChanged.addListener((c) => {
  if (c.blocked) countEl.textContent = c.blocked.newValue;
});
