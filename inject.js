// Runs in the page's own JS context (MAIN world) before YouTube's scripts.
// Strips ad data out of YouTube's player/config responses so ads never get scheduled.
(() => {
  'use strict';

  const AD_KEYS = [
    'adPlacements',
    'adSlots',
    'playerAds',
    'adBreakHeartbeatParams',
    'adBreakParams',
  ];

  let stripped = 0;

  function strip(obj, depth = 0) {
    if (!obj || typeof obj !== 'object' || depth > 6) return obj;
    for (const key of AD_KEYS) {
      if (key in obj) {
        delete obj[key];
        stripped++;
      }
    }
    // Player response is often nested (e.g. obj.playerResponse, obj[n].playerResponse)
    if (obj.playerResponse) strip(obj.playerResponse, depth + 1);
    if (Array.isArray(obj)) for (const item of obj) strip(item, depth + 1);
    return obj;
  }

  function report() {
    if (stripped) {
      window.postMessage({ source: 'yt-ad-shield', type: 'stripped', count: stripped }, '*');
      stripped = 0;
    }
  }

  // 1. JSON.parse – YouTube parses player responses from strings in several places.
  const origParse = JSON.parse;
  JSON.parse = function (...args) {
    const result = origParse.apply(this, args);
    try { strip(result); report(); } catch (_) {}
    return result;
  };

  // 2. Response.prototype.json – used by fetch() for /youtubei/v1/player and /next.
  const origJson = Response.prototype.json;
  Response.prototype.json = async function (...args) {
    const result = await origJson.apply(this, args);
    try { strip(result); report(); } catch (_) {}
    return result;
  };

  // 3. Initial page data embedded in the HTML as globals.
  for (const name of ['ytInitialPlayerResponse', 'ytInitialData']) {
    let value;
    try {
      Object.defineProperty(window, name, {
        configurable: true,
        get() { return value; },
        set(v) { value = strip(v); report(); },
      });
    } catch (_) {}
  }
})();
