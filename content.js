// Runs in the extension's isolated world. Fallback layer: if an ad still
// slips through, skip or fast-forward it, and remove ad elements from the page.
(() => {
  'use strict';

  let enabled = true;
  chrome.storage.local.get({ enabled: true }, (s) => { enabled = s.enabled; });
  chrome.storage.onChanged.addListener((c) => { if (c.enabled) enabled = c.enabled.newValue; });

  function bump(n = 1) {
    chrome.storage.local.get({ blocked: 0 }, (s) => {
      chrome.storage.local.set({ blocked: s.blocked + n });
    });
  }

  // Counts ads removed from data by inject.js
  window.addEventListener('message', (e) => {
    if (e.source === window && e.data && e.data.source === 'yt-ad-shield' && e.data.type === 'stripped') {
      bump(e.data.count);
    }
  });

  const SKIP_SELECTORS = [
    '.ytp-ad-skip-button',
    '.ytp-ad-skip-button-modern',
    '.ytp-skip-ad-button',
    'button[id^="skip-button"]',
    '.ytp-ad-overlay-close-button',
  ];

  const REMOVE_SELECTORS = [
    'ytd-ad-slot-renderer',
    'ytd-in-feed-ad-layout-renderer',
    'ytd-banner-promo-renderer',
    'ytd-statement-banner-renderer',
    'ytd-promoted-sparkles-web-renderer',
    'ytd-promoted-video-renderer',
    'ytd-display-ad-renderer',
    'ytd-companion-slot-renderer',
    'ytd-action-companion-ad-renderer',
    'ytd-player-legacy-desktop-watch-ads-renderer',
    '#masthead-ad',
    '#player-ads',
    '.ytd-merch-shelf-renderer',
    'ytd-rich-item-renderer:has(ytd-ad-slot-renderer)',
    'ytm-promoted-sparkles-web-renderer',
    'ad-slot-renderer',
  ];

  let handlingAd = false;

  function tick() {
    if (!enabled) return;

    // Click any skip / close buttons
    for (const sel of SKIP_SELECTORS) {
      const btn = document.querySelector(sel);
      if (btn) btn.click();
    }

    // If a video ad is playing, mute it and jump to the end
    const player = document.querySelector('.html5-video-player');
    const video = document.querySelector('video');
    const adShowing = player && (player.classList.contains('ad-showing') || player.classList.contains('ad-interrupting'));

    if (adShowing && video) {
      if (!handlingAd) { handlingAd = true; bump(); }
      video.muted = true;
      video.playbackRate = 16;
      if (isFinite(video.duration) && video.duration > 0) {
        video.currentTime = Math.max(video.duration - 0.1, 0);
      }
    } else if (handlingAd && video) {
      handlingAd = false;
      video.muted = false;
      video.playbackRate = 1;
    }

    // Remove ad elements in the feed/sidebar
    for (const sel of REMOVE_SELECTORS) {
      document.querySelectorAll(sel).forEach((el) => el.remove());
    }

    // Dismiss the "ad blockers are not allowed" popup if it appears
    const enforcement = document.querySelector('ytd-enforcement-message-view-model');
    if (enforcement) {
      enforcement.closest('tp-yt-paper-dialog')?.remove();
      document.querySelector('tp-yt-iron-overlay-backdrop')?.remove();
      if (video && video.paused) video.play().catch(() => {});
    }
  }

  // ---- Shorts blocking ----
  // CSS in content.css hides Shorts while <html> has this class; set it right
  // away (default on) so there is no flash, then correct it from storage.
  const SHORTS_CLASS = 'yt-shield-no-shorts';
  let blockShorts = true;
  let shortsSettingLoaded = false; // don't redirect on the default before storage answers

  function applyShortsClass() {
    document.documentElement?.classList.toggle(SHORTS_CLASS, blockShorts);
  }

  // /shorts/VIDEO_ID -> /watch?v=VIDEO_ID (plays it in the normal player)
  function shortsToWatch(url) {
    const m = url.pathname.match(/^\/shorts\/([A-Za-z0-9_-]+)/);
    return m ? `${url.origin}/watch?v=${m[1]}` : null;
  }

  function redirectIfShorts() {
    if (!shortsSettingLoaded || !blockShorts || window.top !== window) return;
    const target = shortsToWatch(location);
    if (target) location.replace(target);
  }

  applyShortsClass();
  chrome.storage.local.get({ blockShorts: true }, (s) => {
    blockShorts = s.blockShorts;
    shortsSettingLoaded = true;
    applyShortsClass();
    redirectIfShorts();
  });
  chrome.storage.onChanged.addListener((c) => {
    if (!c.blockShorts) return;
    blockShorts = c.blockShorts.newValue;
    applyShortsClass();
    redirectIfShorts();
  });

  // Catch clicks on Shorts links before YouTube's in-page router opens the Shorts player
  document.addEventListener('click', (e) => {
    if (!blockShorts || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const a = e.target.closest?.('a[href*="/shorts/"]');
    if (!a) return;
    const target = shortsToWatch(new URL(a.href, location.href));
    if (!target) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    location.assign(target);
  }, true);

  // In-page navigation (YouTube is a single-page app) can still land on /shorts/
  document.addEventListener('yt-navigate-finish', redirectIfShorts);
  window.addEventListener('popstate', redirectIfShorts);

  const observer = new MutationObserver(tick);
  const start = () => {
    observer.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    setInterval(() => { tick(); redirectIfShorts(); }, 500);
    applyShortsClass();
    redirectIfShorts();
    tick();
  };

  if (document.documentElement) start();
  else document.addEventListener('DOMContentLoaded', start);
})();
