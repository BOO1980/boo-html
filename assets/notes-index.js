(() => {
  const filter = document.querySelector('.notes-filter');
  const input = filter.querySelector('input');
  const status = filter.querySelector('[role="status"]');
  const groups = [...document.querySelectorAll('.notes-group')].map((group) => ({
    group,
    notes: [...group.querySelectorAll('li')].map((item) => ({
      item,
      text: [item.textContent, item.dataset.keywords, group.querySelector('h3').textContent]
        .join(' ').toLowerCase(),
    })),
  }));

  function filterNotes() {
    const query = input.value.trim().toLowerCase();
    const words = query.split(/\s+/);
    let count = 0;
    for (const { group, notes } of groups) {
      let groupCount = 0;
      for (const { item, text } of notes) {
        const matches = words.every((word) => text.includes(word));
        item.hidden = !matches;
        if (matches) groupCount++;
      }
      group.hidden = groupCount === 0;
      count += groupCount;
    }
    status.textContent = count ? `${count} ${count === 1 ? 'note' : 'notes'}` : 'No matching notes.';
  }

  input.addEventListener('input', filterNotes);
  window.addEventListener('pageshow', filterNotes);
  filterNotes();
  filter.hidden = false;
})();
