/* ===== Background Service Worker ===== */

const ALARM_NAME = 'historyCleaner_autoClear';

// ── Message handler ────────────────────────────────────────────────────────
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg.type === 'UPDATE_SCHEDULE') {
    updateAlarm(msg.enabled, msg.intervalMinutes);
    sendResponse({ ok: true });
  }
});

// ── Alarm handler ──────────────────────────────────────────────────────────
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name !== ALARM_NAME) return;
  runAutoClear();
});

// ── On install / startup: re-register alarm from storage ──────────────────
chrome.runtime.onInstalled.addListener(restoreAlarm);
chrome.runtime.onStartup.addListener(restoreAlarm);

function restoreAlarm() {
  chrome.storage.local.get(['autoClearEnabled', 'autoClearInterval'], ({ autoClearEnabled, autoClearInterval }) => {
    updateAlarm(!!autoClearEnabled, autoClearInterval || null);
  });
}

// ── Create / clear alarm ───────────────────────────────────────────────────
function updateAlarm(enabled, intervalMinutes) {
  chrome.alarms.clear(ALARM_NAME, () => {
    if (enabled && intervalMinutes && intervalMinutes > 0) {
      chrome.alarms.create(ALARM_NAME, {
        delayInMinutes: intervalMinutes,
        periodInMinutes: intervalMinutes
      });
    }
  });
}

// ── Auto-clear logic ───────────────────────────────────────────────────────
function runAutoClear() {
  chrome.storage.local.get(['dataTypes', 'autoClearPeriod'], ({ dataTypes, autoClearPeriod }) => {
    if (!dataTypes) return;

    const removalOptions = buildRemovalOptions(dataTypes);
    if (Object.keys(removalOptions).length === 0) return;

    const periodMs = (autoClearPeriod !== undefined && autoClearPeriod !== null)
      ? parseInt(autoClearPeriod, 10)
      : 86400000; // default: last 24h

    const timeRange = periodMs === 0
      ? { since: 0 }
      : { since: Date.now() - periodMs };

    chrome.browsingData.remove(timeRange, removalOptions, () => {
      if (chrome.runtime.lastError) {
        console.error('[HistoryCleaner] Auto-clear error:', chrome.runtime.lastError.message);
      }
    });
  });
}

// ── Map checkbox keys → browsingData API keys ──────────────────────────────
function buildRemovalOptions(dataTypes) {
  const map = {
    chk_history:     'history',
    chk_cookies:     'cookies',
    chk_cache:       'cache',
    chk_downloads:   'downloads',
    chk_formData:    'formData',
    chk_passwords:   'passwords',
    chk_localStorage:'localStorage',
    chk_indexedDB:   'indexedDB'
  };
  const options = {};
  Object.entries(map).forEach(([id, key]) => {
    if (dataTypes[id]) options[key] = true;
  });
  return options;
}
