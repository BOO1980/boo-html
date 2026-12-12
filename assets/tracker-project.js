(() => {
  const id = new URLSearchParams(window.location.search).get('id');
  let entry;
  try {
    const entries = JSON.parse(localStorage.getItem('html-vault:tracker:activity-details') ?? '[]');
    if (Array.isArray(entries)) {
      entry = entries.find(item => item?.id === id && typeof item.title === 'string' && typeof item.html === 'string');
    }
  } catch {
    return;
  }
  if (!entry) return;

  document.title = entry.title;
  document.getElementById('project-title').textContent = entry.title;
  document.getElementById('project-status').hidden = true;
  const preview = document.querySelector('.exercise-preview');
  preview.title = entry.title + ' preview';
  preview.srcdoc = entry.html;
  preview.hidden = false;
})();
