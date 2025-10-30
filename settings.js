// ...existing code...
(function () {
  const STORAGE_KEY = 'app_settings_v1';
  const COUNTER_KEY = 'app_settings_counter_v1';

  const settingsTable = document.getElementById('settingsTable');
  const template = settingsTable.querySelector('.setting-row.template');
  const emptyState = document.getElementById('emptyState');
  const createBtn = document.getElementById('createSettingBtn');
  const tabs = Array.from(document.querySelectorAll('.tab'));

  let settings = load();
  let currentFilter = 'all';
  let counter = loadCounter();

  // ensure counter is at least the max from existing "Setting N" names
  initCounterFromSettings();

  // Render initial UI
  render();

  // Events
  if (createBtn) createBtn.addEventListener('click', createSetting);
  tabs.forEach(t => t.addEventListener('click', onTabClick));

  // Expose for inline onclick in HTML empty-state
  window.createSetting = createSetting;

  // --- Functions ---

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  }

  function loadCounter() {
    const raw = localStorage.getItem(COUNTER_KEY);
    const n = parseInt(raw, 10);
    return Number.isFinite(n) && n > 0 ? n : 0;
  }

  function saveCounter(n) {
    localStorage.setItem(COUNTER_KEY, String(n));
  }

  function initCounterFromSettings() {
    let max = counter || 0;
    settings.forEach(s => {
      const m = String(s.name).match(/Setting\s+(\d+)$/);
      if (m) {
        const num = parseInt(m[1], 10);
        if (!isNaN(num) && num > max) max = num;
      }
    });
    counter = max;
    saveCounter(counter);
  }

  function getNextNumber() {
    counter = (counter || 0) + 1;
    saveCounter(counter);
    return counter;
  }

  function render() {
    // Remove existing non-template rows
    Array.from(settingsTable.querySelectorAll('.setting-row'))
      .forEach(row => {
        if (!row.classList.contains('template')) row.remove();
      });

    const filtered = settings.filter(s => {
      if (currentFilter === 'all') return true;
      if (currentFilter === 'published') return s.status === 'active';
      return s.tag === currentFilter;
    });

    if (filtered.length === 0) {
      emptyState.classList.remove('hidden');
      settingsTable.classList.add('hidden');
    } else {
      emptyState.classList.add('hidden');
      settingsTable.classList.remove('hidden');

      filtered.forEach(s => {
        const node = template.cloneNode(true);
        node.classList.remove('template', 'hidden');

        const nameEl = node.querySelector('.setting-name');
        const statusEl = node.querySelector('.setting-status');
        const delBtn = node.querySelector('.delete-btn');

        nameEl.textContent = s.name;
        nameEl.href = '#';
        statusEl.textContent = s.status === 'active' ? 'Active' : 'Draft';
        statusEl.classList.remove('active', 'draft');
        statusEl.classList.add(s.status === 'active' ? 'active' : 'draft');

        if (s.tag) {
          const tagSpan = document.createElement('small');
          tagSpan.textContent = ` • ${s.tag}`;
          tagSpan.style.color = '#888';
          tagSpan.style.fontWeight = '400';
          tagSpan.style.marginLeft = '8px';
          nameEl.appendChild(tagSpan);
        }

        delBtn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          if (!confirm(`Видалити налаштування “${s.name}”?`)) return;
          settings = settings.filter(x => x.id !== s.id);
          save();
          render();
        });

        nameEl.addEventListener('click', (e) => {
          e.preventDefault();
          s.status = s.status === 'active' ? 'draft' : 'active';
          save();
          render();
        });

        settingsTable.appendChild(node);
      });
    }

    updateTabsUI();
  }

  // Automatically create settings with incremental numbers (Setting 1, Setting 2, ...)
  function createSetting() {
    const nextNum = getNextNumber();
    const name = `Setting ${nextNum}`;
    const tag = ''; // leave blank, or set default tag if needed
    const status = 'draft';

    const newItem = {
      id: Date.now().toString(),
      name: name,
      tag: tag,
      status
    };

    settings.unshift(newItem);
    save();

    // if current filter would hide the new item, switch to 'all' so user sees it
    if (currentFilter !== 'all' && currentFilter !== 'published' && currentFilter !== newItem.tag) {
      currentFilter = 'all';
    }

    render();
  }

  function onTabClick(e) {
    const t = e.currentTarget;
    const tabKey = t.dataset.tab;
    currentFilter = tabKey || 'all';
    render();
  }

  function updateTabsUI() {
    tabs.forEach(t => {
      t.classList.toggle('active', t.dataset.tab === currentFilter);
    });
  }
})();