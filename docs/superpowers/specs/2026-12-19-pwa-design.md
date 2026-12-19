# Install Trinity on a phone (PWA)

**Date:** 2026-12-19. **Status:** built on branch `pwa`.

## Why

The pitch is on 23 Dec. Judges can scan a QR code, add Trinity to their home screen and open it full screen like a real app. The app also has to keep working if the venue Wi-Fi drops.

## What it does

- `manifest.webmanifest` now has:
  - short name "Trinity"
  - `id`, `start_url` and `scope` set to `./`, so it works under `/trinity/` on GitHub Pages and at `/` on localhost
  - standalone display
  - "any" icons at 192 and 512
  - new padded maskable icons (`assets/brand/trinity-maskable-*.png`), so Android's round mask does not cut off the triangle
- iOS tags: `apple-mobile-web-app-capable`, status-bar style and title.
- `sw.js` (service worker at the site root):
  - The page registers it as `sw.js?v=<build>`, with the build read from the `?v=` on `js/37-pwa.js`. Every new build gets its own cache, `trinity-<build>`, and the old cache is deleted on activate.
  - **Install:** stores the page, every css/js/image link written in `index.html`, the price data (`data/eod.csv`, `data/eod-meta.json`), `data/factsheet.json` and the images the screens use. One missing file does not stop the install.
  - **Network first, stored copy when offline:** the page, `data/*` and the manifest. Prices stay fresh online.
  - **Stored copy first:** versioned css/js and images.
  - **Never stored:**
    - other sites (the AI Worker, Google Fonts)
    - anything that is not a GET
    - `local-data/` (the organizer's price file)
    - `sw.js` itself
- `js/37-pwa.js`:
  - registers the worker on https or localhost only
  - keeps the browser's install offer
  - adds an "ติดตั้งแอปลงมือถือ" row under Settings on the profile screen
  - on iPhone the row explains Share > Add to Home Screen
  - once installed, the row says the app is installed
  - the row is hidden where the browser offers no install

## Not covered

- Offline, the AI answers, Botnoi voice and SEC fund lookups need the Worker, so they fail as they do today. Fonts fall back to the system Thai font.
- No push notifications, and no background sync.
- No App Store or Play Store build.

## Checks

- `tests/pwa.test.js` covers:
  - the route for each kind of request
  - that the shell list matches `index.html`
  - that every stored file exists
  - the manifest fields and icons
- Headless Chrome check: the worker registers with scope `/`, 76 files are cached, and an offline reload opens the app from the cache. The Assets screen shows the real closing prices, with no errors.
