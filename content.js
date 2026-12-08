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

  const observer = new MutationObserver(tick);
  const start = () => {
    observer.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    setInterval(tick, 500);
    tick();
  };

  if (document.documentElement) start();
  else document.addEventListener('DOMContentLoaded', start);
})();
