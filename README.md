# History Cleaner — Chrome Extension

A modern, privacy-first Chrome/Chromium browser extension to keep your browsing data clean.

## Features

- **Dark / Light theme** — dark by default, toggle in the popup header
- **Per-type data selection** — Browsing History, Cookies, Cache, Downloads, Autofill, Passwords, Local Storage, IndexedDB
- **Time period selector** — Last Hour, 24h, 7 Days, 30 Days, All Time, or a custom date/time range
- **Auto-clear schedule** — optional background clearing at a set interval (15 min → 1 week), off by default
- **Confirmation dialogs** — warns before enabling Cookies or Saved Passwords clearing
- **Full settings page** — data types, schedule config, and appearance in one place

## Installation

1. Clone or download this repository
2. Open Chrome and navigate to `chrome://extensions`
3. Enable **Developer mode** (top-right toggle)
4. Click **Load unpacked** and select this folder
5. The extension icon will appear in your toolbar

## Permissions Used

| Permission | Reason |
|---|---|
| `browsingData` | Clear browser data |
| `storage` | Save user preferences |
| `alarms` | Schedule auto-clear |
| `history` | Access browsing history |

## File Structure

```
├── manifest.json       MV3 extension manifest
├── popup.html/css/js   Main popup UI
├── settings.html/css/js Full settings page
├── background.js       Service worker (auto-clear alarms)
└── icons/              Extension icons (16/32/48/128px)
```
