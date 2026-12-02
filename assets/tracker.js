(() => {
  const summary = document.getElementById('tracker-summary');
  const storageStatus = document.getElementById('tracker-storage');
  const activities = [...document.querySelectorAll('[data-activity]')].map((row) => {
    const input = row.querySelector('input');
    const link = row.querySelector('a');
    return {
      row,
      input,
      link,
      startUrl: link.href,
      status: row.querySelector('.tracker-status'),
      key: 'html-vault:tracker:' + row.dataset.activity,
      total: Number(row.dataset.total) || 1,
      completed: 0,
    };
  });
  const historicalCount = document.querySelectorAll('.tracker-history > li').length;
  let storageAvailable = true;

  function render() {
    let completed = historicalCount;
    let inProgress = 0;
    let upNext = 0;
    for (const activity of activities) {
      const { row, input, link, startUrl, status, total, completed: steps } = activity;
      const complete = steps === total;
      const state = complete ? 'Complete' : steps ? 'In progress' : 'Not started';
      row.dataset.status = state;
      status.textContent = total > 1 ? `${state} · ${steps} of ${total} steps` : state;
      if (input.type === 'number') {
        input.value = steps;
        const step = complete ? total : steps + 1;
        link.href = startUrl.replace(/\/step-1$/, '/step-' + step);
      } else {
        input.checked = complete;
      }

      if (complete) completed++;
      else if (steps) inProgress++;
      else upNext++;
    }
    summary.textContent = `${completed} completed · ${inProgress} in progress · ${upNext} up next`;
    storageStatus.textContent = storageAvailable
      ? 'Progress is saved in this browser.'
      : 'Browser storage is unavailable. Progress may be lost when you leave this page.';
  }

  function limit(value, total) {
    return Number.isFinite(value) ? Math.min(total, Math.max(0, Math.trunc(value))) : 0;
  }

  function readProgress(key) {
    try {
      return Number(localStorage.getItem(key));
    } catch {
      storageAvailable = false;
      return 0;
    }
  }

  function saveProgress(key, value) {
    try {
      localStorage.setItem(key, String(value));
    } catch {
      storageAvailable = false;
    }
  }

  async function loadNotes() {
    const list = document.getElementById('tracker-notes');
    const count = document.getElementById('note-completion-count');
    const status = document.getElementById('tracker-notes-status');
    const template = document.getElementById('tracker-note-template');
    const indexUrl = new URL('../html-notes/index.html', window.location.href);
    status.textContent = 'Loading notes…';

    try {
      const response = await fetch(indexUrl);
      if (!response.ok) throw new Error('Could not load notes');
      const catalog = new DOMParser().parseFromString(await response.text(), 'text/html');
      const entries = [...catalog.querySelectorAll('.notes-group li > a[href]')];
      if (!entries.length) throw new Error('Note list is empty');

      let completed = 0;
      const updateCount = () => {
        count.textContent = `(${completed} of ${entries.length} complete)`;
      };

      for (const entry of entries) {
        const title = entry.textContent.trim();
        const url = new URL(entry.getAttribute('href'), indexUrl);
        const key = 'html-vault:tracker:note:' + entry.getAttribute('href');
        const row = template.content.firstElementChild.cloneNode(true);
        const link = row.querySelector('a');
        const button = row.querySelector('button');
        let isComplete = readProgress(key) === 1;
        completed += Number(isComplete);

        row.querySelector('h3').textContent = title;
        link.href = url.href;
        link.setAttribute('aria-label', 'Open note: ' + title);
        button.setAttribute('aria-label', 'Complete: ' + title);
        button.setAttribute('aria-pressed', String(isComplete));
        button.addEventListener('click', () => {
          isComplete = !isComplete;
          completed += isComplete ? 1 : -1;
          button.setAttribute('aria-pressed', String(isComplete));
          saveProgress(key, Number(isComplete));
          updateCount();
          if (!storageAvailable) render();
        });
        list.append(row);
      }
      updateCount();
      status.hidden = true;
      if (!storageAvailable) render();
    } catch {
      status.textContent = 'The note list could not be loaded.';
      const link = document.createElement('a');
      link.href = indexUrl.href;
      link.textContent = 'Browse HTML notes';
      status.append(' ', link);
    }
  }

  for (const activity of activities) {
    const { input, key, total } = activity;
    activity.completed = limit(readProgress(key), total);
    input.addEventListener('change', () => {
      activity.completed = input.type === 'checkbox'
        ? Number(input.checked)
        : limit(input.valueAsNumber, total);
      saveProgress(key, activity.completed);
      render();
    });
    input.closest('label').hidden = false;
  }
  storageStatus.hidden = false;
  render();
  loadNotes();
})();
