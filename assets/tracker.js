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

  function setupNotes() {
    const form = document.getElementById('tracker-note-form');
    const list = document.getElementById('tracker-notes');
    const count = document.getElementById('note-completion-count');
    const status = document.getElementById('tracker-notes-status');
    const template = document.getElementById('tracker-note-template');
    const storageKey = 'html-vault:tracker:manual-notes';
    const notesDirectory = new URL('../html-notes/', window.location.href);
    let notes = [];

    function noteUrl(value, base = window.location.href) {
      try {
        const url = base ? new URL(value, base) : new URL(value);
        return url.protocol === 'http:' || url.protocol === 'https:' ? url : null;
      } catch {
        return null;
      }
    }

    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
      if (Array.isArray(saved)) {
        notes = saved.filter(note => typeof note?.title === 'string'
          && typeof note.href === 'string' && noteUrl(note.href));
      }
    } catch {
      storageAvailable = false;
    }

    function updateCount() {
      const completed = notes.filter(note => note.complete).length;
      count.textContent = '(' + completed + ' of ' + notes.length + ' complete)';
    }

    function saveNotes() {
      saveProgress(storageKey, JSON.stringify(notes));
      if (!storageAvailable) render();
      updateCount();
    }

    function showLessonLink(row, note) {
      const link = row.querySelector('.tracker-lesson-link');
      const lesson = note.lesson && noteUrl(note.lesson, null);
      if (!lesson) return;
      link.href = lesson.href;
      link.setAttribute('aria-label', 'Open freeCodeCamp lesson: ' + note.title);
      link.hidden = false;
    }

    function addRow(note) {
      const row = template.content.firstElementChild.cloneNode(true);
      const link = row.querySelector('a');
      const button = row.querySelector('button');
      row.querySelector('h3').textContent = note.title;
      link.href = note.href;
      link.setAttribute('aria-label', 'Open note: ' + note.title);
      showLessonLink(row, note);
      button.setAttribute('aria-label', 'Complete: ' + note.title);
      button.setAttribute('aria-pressed', String(Boolean(note.complete)));
      button.addEventListener('click', () => {
        note.complete = !note.complete;
        button.setAttribute('aria-pressed', String(note.complete));
        saveNotes();
      });
      list.append(row);
    }

    const titleKey = title => title.trim().toLowerCase().replace(/\?$/, '');
    const lessonLinks = [...document.querySelectorAll('[data-note-lesson]')];
    let linksRestored = false;
    for (const note of notes) {
      const key = titleKey(note.title);
      const lesson = lessonLinks.find(link => titleKey(link.dataset.noteLesson) === key
        || (link.dataset.noteAlias && (titleKey(link.dataset.noteAlias) === key || link.href === note.lesson)));
      if (lesson) {
        if (lesson.dataset.noteAlias && note.title !== lesson.dataset.noteLesson) {
          note.title = lesson.dataset.noteLesson;
          linksRestored = true;
        }
        const projectNote = lesson.dataset.projectNote && noteUrl(lesson.dataset.projectNote);
        if (projectNote && note.href !== projectNote.href) {
          note.href = projectNote.href;
          linksRestored = true;
        }
        if (!note.lesson) {
          note.lesson = lesson.href;
          linksRestored = true;
        }
      }
      addRow(note);
    }
    if (linksRestored) saveNotes();
    updateCount();
    if (!notes.length) status.textContent = 'Add a freeCodeCamp lesson and link it to your note.';
    form.hidden = false;
    form.addEventListener('submit', event => {
      event.preventDefault();
      const title = form.elements.title.value.trim();
      const value = form.elements.link.value.trim();
      const url = value ? noteUrl(value) : null;
      const lessonValue = form.elements.lesson.value.trim();
      const lesson = lessonValue ? noteUrl(lessonValue, null) : null;
      if (!title || !url) {
        status.textContent = 'Enter a lesson title and a valid page link.';
        return;
      }
      if (lessonValue && !lesson) {
        status.textContent = 'Enter a full website URL starting with https:// or http://.';
        return;
      }
      const existingIndex = notes.findIndex(note => note.title === title && note.href === url.href);
      if (existingIndex !== -1) {
        const existing = notes[existingIndex];
        if (lesson && existing.lesson !== lesson.href) {
          existing.lesson = lesson.href;
          showLessonLink(list.children[existingIndex], existing);
          saveNotes();
          form.reset();
          status.textContent = 'Lesson link updated.';
        } else {
          status.textContent = 'That lesson and link are already in your list.';
        }
        return;
      }
      const localNote = url.origin === notesDirectory.origin && url.pathname.startsWith(notesDirectory.pathname);
      const previousKey = 'html-vault:tracker:note:' + url.pathname.slice(notesDirectory.pathname.length);
      const note = {title, href: url.href, lesson: lesson?.href, complete: localNote && readProgress(previousKey) === 1};
      notes.push(note);
      addRow(note);
      saveNotes();
      form.reset();
      status.textContent = 'Note added.';
    });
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
  setupNotes();
})();
