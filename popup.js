/* ===== Popup JS ===== */

const CHECKBOXES = [
  'chk_history', 'chk_cookies', 'chk_cache', 'chk_downloads',
  'chk_formData', 'chk_passwords', 'chk_localStorage', 'chk_indexedDB'
];

let selectedPeriod = 0; // default: all time (0 = since epoch)
let customFrom = null;
let customTo = null;

// ── Theme ──────────────────────────────────────────────────────────────────
function applyTheme(theme) {
  document.body.classList.toggle('dark', theme === 'dark');
  document.body.classList.toggle('light', theme === 'light');
}

function loadTheme() {
  chrome.storage.local.get('theme', ({ theme }) => {
    applyTheme(theme || 'dark');
  });
}

document.getElementById('themeToggle').addEventListener('click', () => {
  const isDark = document.body.classList.contains('dark');
  const newTheme = isDark ? 'light' : 'dark';
  chrome.storage.local.set({ theme: newTheme });
  applyTheme(newTheme);
});

// ── Open settings ──────────────────────────────────────────────────────────
document.getElementById('settingsBtn').addEventListener('click', () => {
  chrome.runtime.openOptionsPage();
});

// ── Period buttons ─────────────────────────────────────────────────────────
const periodBtns = document.querySelectorAll('.period-btn');
const customRange = document.getElementById('customRange');

periodBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    periodBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const val = btn.dataset.period;
    if (val === 'custom') {
      selectedPeriod = 'custom';
      customRange.classList.remove('hidden');
      // default custom range: last 24 hours
      const now = new Date();
      const yesterday = new Date(Date.now() - 86400000);
      document.getElementById('dateTo').value = toLocalDatetimeStr(now);
      document.getElementById('dateFrom').value = toLocalDatetimeStr(yesterday);
    } else {
      selectedPeriod = parseInt(val, 10);
      customRange.classList.add('hidden');
    }
  });
});

function toLocalDatetimeStr(date) {
  const pad = n => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

// ── Load saved checkbox state ──────────────────────────────────────────────
function loadCheckboxState() {
  chrome.storage.local.get('dataTypes', ({ dataTypes }) => {
    if (!dataTypes) return;
    CHECKBOXES.forEach(id => {
      const el = document.getElementById(id);
      if (el && id in dataTypes) {
        el.checked = dataTypes[id];
      }
    });
  });
}

// ── Confirmation modal ────────────────────────────────────────────────────
const CONFIRM_ITEMS = {
  chk_cookies: {
    icon: '🍪',
    title: 'Clear Cookies?',
    desc: 'This will delete all cookies for every website, signing you out of most services. Are you sure you want to include cookies?'
  },
  chk_passwords: {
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

// Close on backdrop click
document.getElementById('confirmModal').addEventListener('click', (e) => {
  if (e.target === e.currentTarget) {
    document.getElementById('confirmModal').classList.add('hidden');
    if (modalResolve) { modalResolve(false); modalResolve = null; }
  }
});

// Save checkbox state on change
CHECKBOXES.forEach(id => {
  const el = document.getElementById(id);
  if (!el) return;
  if (id in CONFIRM_ITEMS) {
    el.addEventListener('change', async (e) => {
      if (e.target.checked) {
        const confirmed = await showConfirmModal(id);
        if (!confirmed) {
          e.target.checked = false;
        }
      }
      saveCheckboxState();
    });
  } else {
    el.addEventListener('change', saveCheckboxState);
  }
});

function saveCheckboxState() {
  const dataTypes = {};
  CHECKBOXES.forEach(id => {
    const el = document.getElementById(id);
    if (el) dataTypes[id] = el.checked;
  });
  chrome.storage.local.set({ dataTypes });
}

// ── Auto-clear badge ───────────────────────────────────────────────────────
function loadAutoClearBadge() {
  chrome.storage.local.get(['autoClearEnabled', 'autoClearInterval'], ({ autoClearEnabled, autoClearInterval }) => {
    const badge = document.getElementById('autoClearBadge');
    const text = document.getElementById('autoClearText');
    if (autoClearEnabled && autoClearInterval) {
      badge.classList.remove('hidden');
      const labels = {
        15: 'Every 15 min',
        30: 'Every 30 min',
        60: 'Every hour',
        360: 'Every 6 hours',
        720: 'Every 12 hours',
        1440: 'Every day',
        10080: 'Every week'
      };
      text.textContent = `Auto-clear: ${labels[autoClearInterval] || 'active'}`;
    } else {
      badge.classList.add('hidden');
    }
  });
}

// ── Build browsing data options ────────────────────────────────────────────
function buildOptions() {
  const dataTypes = {};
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
  Object.entries(map).forEach(([id, key]) => {
    const el = document.getElementById(id);
    if (el && el.checked) dataTypes[key] = true;
  });
  return dataTypes;
}

function buildTimeRange() {
  if (selectedPeriod === 'custom') {
    const fromVal = document.getElementById('dateFrom').value;
    const toVal   = document.getElementById('dateTo').value;
    const since   = fromVal ? new Date(fromVal).getTime() : 0;
    const until   = toVal   ? new Date(toVal).getTime()   : Date.now();
    return { since, until };
  }
  if (selectedPeriod === 0) {
    return { since: 0 };
  }
  return { since: Date.now() - selectedPeriod };
}

// ── Clear Now ──────────────────────────────────────────────────────────────
document.getElementById('clearBtn').addEventListener('click', () => {
  const dataTypes = buildOptions();
  if (Object.keys(dataTypes).length === 0) {
    showToast('Select at least one data type.', 'error');
    return;
  }

  const timeRange = buildTimeRange();
  const clearBtn = document.getElementById('clearBtn');
  clearBtn.classList.add('loading');
  clearBtn.textContent = 'Clearing…';

  chrome.browsingData.remove(timeRange, dataTypes, () => {
    clearBtn.classList.remove('loading');
    clearBtn.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="3 6 5 6 21 6"></polyline>
        <path d="M19 6l-1 14H6L5 6"></path>
        <path d="M10 11v6"></path><path d="M14 11v6"></path>
        <path d="M9 6V4h6v2"></path>
      </svg>
      Clear Now`;
    if (chrome.runtime.lastError) {
      showToast('Error: ' + chrome.runtime.lastError.message, 'error');
    } else {
      showToast('Data cleared successfully!', 'success');
    }
  });
});

// ── Toast helper ───────────────────────────────────────────────────────────
function showToast(msg, type = '') {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.className = `toast ${type}`;
  // force reflow so transition fires from collapsed state
  void toast.offsetWidth;
  toast.classList.add('show');
  setTimeout(() => {
    toast.classList.remove('show');
  }, 2800);
}

// ── Init ───────────────────────────────────────────────────────────────────
loadTheme();
loadCheckboxState();
loadAutoClearBadge();

// sync badge when popup gains focus (user may have changed settings)
window.addEventListener('focus', loadAutoClearBadge);
