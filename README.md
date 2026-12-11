# YouTube Ad Shield

A Chrome/Edge/Brave extension (Manifest V3) that blocks YouTube ads in your browser.

## How it works (3 layers + Shorts blocking)

1. **Network blocking** (`rules.json`): blocks ad and ad-tracking requests (doubleclick, googlesyndication, `/pagead/`, `/api/stats/ads`, `/get_midroll_info`, IMA SDK and others).
2. **Data stripping** (`inject.js`): runs in the page before YouTube's scripts and removes `adPlacements`, `adSlots` and `playerAds` from player responses, so ads are never scheduled.
3. **Fallback** (`content.js`, `content.css`): if an ad still plays, it is muted, sped up and skipped. Banner, feed and sidebar ads are hidden.
4. **Shorts blocking** (`content.js`, `content.css`): hides Shorts shelves, Shorts in feeds, search, channel pages and the sidebar, and the Shorts navigation entries. Any `/shorts/VIDEO_ID` link or page opens as a normal `/watch?v=VIDEO_ID` video instead.

## Install

1. Open `chrome://extensions` (or `edge://extensions`).
2. Turn on **Developer mode** (top right).
3. Click **Load unpacked** and select this folder.
4. Reload any open YouTube tabs.

Click the toolbar icon to see the blocked-ad counter. The first checkbox turns layer 3 (skipping and hiding) on and off; the second turns Shorts blocking on and off.

## Updating

YouTube changes its ad delivery often. If ads come back, edit the files, then click the reload icon on the extension card in `chrome://extensions`.
