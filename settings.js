/* ===== Settings JS ===== */

// ── Nav / section switching ────────────────────────────────────────────────
const navItems = document.querySelectorAll('.nav-item');
const sections = document.querySelectorAll('.content-section');

navItems.forEach(item => {
  item.addEventListener('click', () => {
    navItems.forEach(n => n.classList.remove('active'));
    sections.forEach(s => s.classList.remove('active'));
    item.classList.add('active');
    const sectionId = 'section-' + item.dataset.section;
    document.getElementById(sectionId).classList.add('active');
  });
});

// ── Theme ──────────────────────────────────────────────────────────────────
function applyTheme(theme) {
  document.body.classList.toggle('dark', theme === 'dark');
  document.body.classList.toggle('light', theme === 'light');
  document.getElementById('themeDark').classList.toggle('active', theme === 'dark');
  document.getElementById('themeLight').classList.toggle('active', theme === 'light');
}

document.getElementById('themeDark').addEventListener('click', () => {
  chrome.storage.local.set({ theme: 'dark' });
  applyTheme('dark');
});

document.getElementById('themeLight').addEventListener('click', () => {
  chrome.storage.local.set({ theme: 'light' });
  applyTheme('light');
});

// ── Confirmation modal ────────────────────────────────────────────────────
const CONFIRM_ITEMS = {
  s_cookies: {
    icon: '🍪',
    title: 'Clear Cookies?',
    desc: 'This will delete all cookies for every website, signing you out of most services. Are you sure you want to include cookies?'
  },
  s_passwords: {
    icon: '🔑',
    title: 'Clear Saved Passwords?',
    desc: 'This will permanently delete all passwords saved in the browser. You will need to re-enter them manually. Are you sure?'
  }
};

let modalResolve = null;

function showConfirmModal(id) {
  return new Promise(resolve => {
    const cfg = CONFIRM_ITEMS[id];
    document.getElementById('modalIcon').textContent  = cfg.icon;
    document.getElementById('modalTitle').textContent = cfg.title;
    document.getElementById('modalDesc').textContent  = cfg.desc;
    document.getElementById('confirmModal').classList.remove('hidden');
    modalResolve = resolve;
  });
}

document.getElementById('modalConfirm').addEventListener('click', () => {
  document.getElementById('confirmModal').classList.add('hidden');
  if (modalResolve) { modalResolve(true);  modalResolve = null; }
});

document.getElementById('modalCancel').addEventListener('click', () => {
  document.getElementById('confirmModal').classList.add('hidden');
  if (modalResolve) { modalResolve(false); modalResolve = null; }
});

document.getElementById('confirmModal').addEventListener('click', (e) => {
  if (e.target === e.currentTarget) {
    document.getElementById('confirmModal').classList.add('hidden');
    if (modalResolve) { modalResolve(false); modalResolve = null; }
  }
});

// Attach confirmation listeners to sensitive toggles
['s_cookies', 's_passwords'].forEach(id => {
  const el = document.getElementById(id);
  if (!el) return;
  el.addEventListener('change', async (e) => {
    if (e.target.checked) {
      const confirmed = await showConfirmModal(id);
      if (!confirmed) e.target.checked = false;
    }
  });
});

// ── Data type toggles ──────────────────────────────────────────────────────
const DATA_IDS = ['s_history', 's_cookies', 's_cache', 's_downloads', 's_formData', 's_passwords', 's_localStorage', 's_indexedDB'];
const POPUP_IDS = ['chk_history', 'chk_cookies', 'chk_cache', 'chk_downloads', 'chk_formData', 'chk_passwords', 'chk_localStorage', 'chk_indexedDB'];

document.getElementById('selectAll').addEventListener('click', async () => {
  for (const id of DATA_IDS) {
    const el = document.getElementById(id);
    if (!el || el.checked) continue;
    if (id in CONFIRM_ITEMS) {
      const confirmed = await showConfirmModal(id);
      el.checked = confirmed;
    } else {
      el.checked = true;
    }
  }
});

document.getElementById('deselectAll').addEventListener('click', () => {
  DATA_IDS.forEach(id => { document.getElementById(id).checked = false; });
});

// ── Auto-clear toggle ──────────────────────────────────────────────────────
const autoClearToggle = document.getElementById('s_autoClear');
const scheduleCard = document.getElementById('scheduleCard');
const scheduleRangeCard = document.getElementById('scheduleRangeCard');

function updateScheduleCardState() {
  const enabled = autoClearToggle.checked;
  scheduleCard.classList.toggle('disabled', !enabled);
  scheduleRangeCard.classList.toggle('disabled', !enabled);
  renderScheduleStatus(enabled);
}

autoClearToggle.addEventListener('change', updateScheduleCardState);

function renderScheduleStatus(enabled) {
  const statusEl = document.getElementById('scheduleStatus');
  const checkedInterval = document.querySelector('input[name="interval"]:checked');
  if (enabled && checkedInterval) {
    const intervalLabels = {
      15: 'every 15 minutes', 30: 'every 30 minutes',
      60: 'every hour', 360: 'every 6 hours',
      720: 'every 12 hours', 1440: 'every 24 hours',
      10080: 'every week'
    };
    const periodLabels = {
      3600000: 'last hour', 86400000: 'last 24 hours',
      604800000: 'last 7 days', 2592000000: 'last 30 days', 0: 'all time'
    };
    const checkedPeriod = document.querySelector('input[name="autoPeriod"]:checked');
    const iLabel = intervalLabels[checkedInterval.value] || checkedInterval.value;
    const pLabel = periodLabels[checkedPeriod ? checkedPeriod.value : 86400000] || 'last 24 hours';
    statusEl.className = 'status-card show-success';
    statusEl.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg> Auto-clear is active: clearing <strong>${pLabel}</strong> of data ${iLabel}.`;
  } else if (!enabled) {
    statusEl.className = 'status-card show-off';
    statusEl.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg> Auto-clear is disabled.`;
  } else {
    statusEl.className = 'status-card show-off';
    statusEl.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg> Select an interval above to activate auto-clear.`;
  }
}

document.querySelectorAll('input[name="interval"]').forEach(radio => {
  radio.addEventListener('change', () => renderScheduleStatus(autoClearToggle.checked));
});
document.querySelectorAll('input[name="autoPeriod"]').forEach(radio => {
  radio.addEventListener('change', () => renderScheduleStatus(autoClearToggle.checked));
});

// ── Load saved settings ────────────────────────────────────────────────────
function loadSettings() {
  chrome.storage.local.get(
    ['theme', 'dataTypes', 'autoClearEnabled', 'autoClearInterval', 'autoClearPeriod'],
    ({ theme, dataTypes, autoClearEnabled, autoClearInterval, autoClearPeriod }) => {

      // Theme
      applyTheme(theme || 'dark');

      // Data types
      const map = {
        s_history: 'chk_history', s_cookies: 'chk_cookies',
        s_cache: 'chk_cache', s_downloads: 'chk_downloads',
        s_formData: 'chk_formData', s_passwords: 'chk_passwords',
        s_localStorage: 'chk_localStorage', s_indexedDB: 'chk_indexedDB'
      };
      if (dataTypes) {
        Object.entries(map).forEach(([settingsId, popupId]) => {
          const el = document.getElementById(settingsId);
          if (el && popupId in dataTypes) el.checked = dataTypes[popupId];
        });
      } else {
        // sync defaults: history checked
        document.getElementById('s_history').checked = true;
      }

      // Auto-clear
      autoClearToggle.checked = !!autoClearEnabled;
      if (autoClearInterval) {
        const radio = document.querySelector(`input[name="interval"][value="${autoClearInterval}"]`);
        if (radio) radio.checked = true;
      } else {
        // default: select 60 min visually but not enabled
        const defaultRadio = document.querySelector('input[name="interval"][value="60"]');
        if (defaultRadio) defaultRadio.checked = true;
      }

      const periodVal = autoClearPeriod !== undefined ? autoClearPeriod : 86400000;
      const periodRadio = document.querySelector(`input[name="autoPeriod"][value="${periodVal}"]`);
      if (periodRadio) periodRadio.checked = true;

      updateScheduleCardState();
    }
  );
}

// ── Save ───────────────────────────────────────────────────────────────────
document.getElementById('saveBtn').addEventListener('click', saveSettings);

function saveSettings() {
  const dataTypes = {};
  const map = {
    s_history: 'chk_history', s_cookies: 'chk_cookies',
    s_cache: 'chk_cache', s_downloads: 'chk_downloads',
    s_formData: 'chk_formData', s_passwords: 'chk_passwords',
    s_localStorage: 'chk_localStorage', s_indexedDB: 'chk_indexedDB'
  };
  Object.entries(map).forEach(([settingsId, popupId]) => {
    const el = document.getElementById(settingsId);
    if (el) dataTypes[popupId] = el.checked;
  });

  const autoClearEnabled = autoClearToggle.checked;
  const checkedInterval = document.querySelector('input[name="interval"]:checked');
  const autoClearInterval = checkedInterval ? parseInt(checkedInterval.value, 10) : null;
  const checkedPeriod = document.querySelector('input[name="autoPeriod"]:checked');
  const autoClearPeriod = checkedPeriod ? parseInt(checkedPeriod.value, 10) : 86400000;

  chrome.storage.local.set({ dataTypes, autoClearEnabled, autoClearInterval, autoClearPeriod }, () => {
    // notify background to reschedule
    chrome.runtime.sendMessage({
      type: 'UPDATE_SCHEDULE',
      enabled: autoClearEnabled,
      intervalMinutes: autoClearInterval,
      period: autoClearPeriod,
      dataTypes
    });
    showSaveStatus();
    renderScheduleStatus(autoClearEnabled);
  });
}

function showSaveStatus() {
  const el = document.getElementById('saveStatus');
  el.textContent = '✓ Settings saved';
  el.classList.add('visible');
  setTimeout(() => el.classList.remove('visible'), 2500);
}

// ── Init ───────────────────────────────────────────────────────────────────
loadSettings();
