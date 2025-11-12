const LOCAL_STORAGE_KEY = 'webLabK_data_v1';

const defaultData = {
  settings: [],
  currencies: ["BTC", "USDT", "TON"],
  collections: [],
  products: []
};

function loadData() {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return JSON.parse(JSON.stringify(defaultData));
    const parsed = JSON.parse(raw);
    return {
      settings: Array.isArray(parsed.settings) ? parsed.settings : defaultData.settings,
      currencies: Array.isArray(parsed.currencies) ? parsed.currencies : defaultData.currencies,
      collections: Array.isArray(parsed.collections) ? parsed.collections : defaultData.collections,
      products: Array.isArray(parsed.products) ? parsed.products : defaultData.products
    };
  } catch (e) {
    return JSON.parse(JSON.stringify(defaultData));
  }
}

function saveData() {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
  } catch (e) { /* ignore */ }
}

let data = loadData();

/* --- DOM refs (assigned on DOMContentLoaded) --- */
let table = null;
let template = null;
let tbody = null;
let emptyState = null;
let titleInput = null;
let saveBtn = null;
let discardBtn = null;
let createTopBtn = null;
let createEmptyBtn = null;

/* ---------- State ---------- */
let savedSettingsItem = null;
let currentSettingsItem = null;

/* ---------- Helpers ---------- */
function clone(o) { return o ? JSON.parse(JSON.stringify(o)) : null; }

/* ---------- Core UI functions ---------- */
function renderSettingsTable() {
  if (!tbody || !template) return;
  // remove existing rows except template
  Array.from(tbody.querySelectorAll('.setting-row')).forEach(r => {
    if (!r.classList.contains('template')) r.remove();
  });

  const list = data.settings || [];

  if (list.length === 0) {
    if (emptyState) emptyState.classList.remove('hidden');
    table.classList.add('hidden');
    return;
  } else {
    if (emptyState) emptyState.classList.add('hidden');
    table.classList.remove('hidden');
  }

  list.forEach(s => {
    const row = template.cloneNode(true);
    row.classList.remove('template','hidden');
    const nameEl = row.querySelector('.setting-name');
    const statusEl = row.querySelector('.setting-status');
    const editBtn = row.querySelector('.edit-btn');
    const delBtn = row.querySelector('.delete-btn');

    if (nameEl) {
      nameEl.textContent = s.name || '';
      nameEl.href = '#';
    }
    if (statusEl) {
      statusEl.textContent = s.status || 'draft';
      statusEl.className = 'setting-status ' + ((s.status||'').toLowerCase());
    }

    if (editBtn) {
      editBtn.onclick = (e) => {
        e.stopPropagation();
        openEditorFor(s.id);
      };
    }
    if (delBtn) {
      delBtn.onclick = (e) => {
        e.stopPropagation();
        if (!confirm('Видалити налаштування?')) return;
        data.settings = (data.settings||[]).filter(x => String(x.id) !== String(s.id));
        saveData();
        // if deleted currently opened, reset editor
        if (savedSettingsItem && String(savedSettingsItem.id) === String(s.id)) initEditorForNew();
        renderSettingsTable();
      };
    }

    tbody.appendChild(row);
  });
}

function initEditorForNew() {
  savedSettingsItem = null;
  currentSettingsItem = {
    id: 'tmp-' + Date.now(),
    name: '',
    status: 'draft',
    currency: (data.currencies && data.currencies[0]) || 'BTC',
    formulas: []
  };
  if (titleInput) {
    titleInput.value = '';
    titleInput.focus();
  }
  updateSaveDiscardVisibility();
}

function openEditorFor(id) {
  const it = (data.settings || []).find(s => String(s.id) === String(id));
  if (!it) return;
  savedSettingsItem = it;
  currentSettingsItem = clone(it);
  if (titleInput) titleInput.value = currentSettingsItem.name || '';
  updateSaveDiscardVisibility();
}

function saveEditingSetting() {
  if (!titleInput) return;
  const name = titleInput.value.trim();
  if (!name) { alert('Name is required'); titleInput.focus(); return; }
  if (!currentSettingsItem) currentSettingsItem = {};
  currentSettingsItem.name = name;

  if (!savedSettingsItem) {
    currentSettingsItem.id = Date.now() + Math.floor(Math.random()*1000);
    data.settings = data.settings || [];
    data.settings.unshift(clone(currentSettingsItem));
  } else {
    const idx = (data.settings || []).findIndex(x => String(x.id) === String(savedSettingsItem.id));
    if (idx !== -1) data.settings[idx] = clone(currentSettingsItem);
    else data.settings.unshift(clone(currentSettingsItem));
  }

  saveData();
  initEditorForNew();
  renderSettingsTable();
}

function discardEditing() {
  if (!savedSettingsItem) initEditorForNew();
  else {
    currentSettingsItem = clone(savedSettingsItem);
    if (titleInput) titleInput.value = currentSettingsItem.name || '';
    updateSaveDiscardVisibility();
  }
}

function updateSaveDiscardVisibility() {
  if (!saveBtn || !discardBtn) return;
  const hasChanges = (() => {
    if (!currentSettingsItem) return false;
    const v = (titleInput && titleInput.value) ? titleInput.value.trim() : (currentSettingsItem.name || '').trim();
    if (!savedSettingsItem) return !!v;
    const a = clone(savedSettingsItem);
    const b = clone(currentSettingsItem);
    if (b && titleInput) b.name = v;
    return JSON.stringify(a) !== JSON.stringify(b);
  })();
  saveBtn.style.display = hasChanges ? '' : 'none';
  discardBtn.style.display = hasChanges ? '' : 'none';
}

/* ---------- Init and events ---------- */
document.addEventListener('DOMContentLoaded', () => {
  // assign DOM refs
  table = document.getElementById('settingsTable');
  template = table ? table.querySelector('.setting-row.template') : null;
  tbody = table ? table.tBodies[0] : null;
  emptyState = document.getElementById('emptyState');
  titleInput = document.getElementById('settingTitle');
  saveBtn = document.getElementById('saveSettingBtn');
  discardBtn = document.getElementById('discardSettingBtn');
  createTopBtn = document.getElementById('createSettingBtn');
  createEmptyBtn = document.getElementById('createFromEmptyBtn');

  // bind events
  if (titleInput) {
    titleInput.addEventListener('input', () => {
      if (currentSettingsItem) currentSettingsItem.name = titleInput.value;
      updateSaveDiscardVisibility();
    });
    titleInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); saveEditingSetting(); }
      if (e.key === 'Escape') { discardEditing(); }
    });
  }
  if (saveBtn) saveBtn.addEventListener('click', saveEditingSetting);
  if (discardBtn) discardBtn.addEventListener('click', discardEditing);
  if (createTopBtn) createTopBtn.addEventListener('click', (e) => { e.preventDefault(); initEditorForNew(); if (titleInput) titleInput.focus(); });
  if (createEmptyBtn) createEmptyBtn.addEventListener('click', (e) => { e.preventDefault(); initEditorForNew(); if (titleInput) titleInput.focus(); });

  // initial render
  data = loadData();
  initEditorForNew();
  renderSettingsTable();
});