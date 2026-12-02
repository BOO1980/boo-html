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

  for (const activity of activities) {
    const { input, key, total } = activity;
    try {
      activity.completed = limit(Number(localStorage.getItem(key)), total);
    } catch {
      storageAvailable = false;
    }
    input.addEventListener('change', () => {
      activity.completed = input.type === 'checkbox'
        ? Number(input.checked)
        : limit(input.valueAsNumber, total);
      try {
        localStorage.setItem(key, String(activity.completed));
      } catch {
        storageAvailable = false;
      }
      render();
    });
    input.closest('label').hidden = false;
  }
  storageStatus.hidden = false;
  render();
})();
