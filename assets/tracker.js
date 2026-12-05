(() => {
  const summary = document.getElementById('tracker-summary');
  const storageStatus = document.getElementById('tracker-storage');
  const activities = [];
  const activityList = document.querySelector('#fcc .tracker-history');
  const activityCount = document.getElementById('activity-completion-count');
  let storageAvailable = true;

  function render() {
    let completed = 0;
    let inProgress = 0;
    let upNext = 0;
    let listTotal = 0;
    let listCompleted = 0;
    for (const activity of activities) {
      const { row, input, link, startUrl, status, total, completed: steps } = activity;
      const complete = steps === total;
      if (!input) {
        listTotal++;
        if (complete) listCompleted++;
        activity.completeButton.setAttribute('aria-pressed', String(complete));
      } else {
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
      }

      if (complete) completed++;
      else if (steps) inProgress++;
      else upNext++;
    }
    activityCount.textContent = '(' + listCompleted + ' of ' + listTotal + ' complete)';
    summary.textContent = `${completed} completed · ${inProgress} in progress · ${upNext} up next`;
    storageStatus.textContent = storageAvailable
      ? 'Progress is saved in this browser.'
      : 'Browser storage is unavailable. Progress may be lost when you leave this page.';
  }

  function limit(value, total) {
    return Number.isFinite(value) ? Math.min(total, Math.max(0, Math.trunc(value))) : 0;
  }

  function readProgress(key, fallback = 0) {
    try {
      return Number(localStorage.getItem(key) ?? fallback);
    } catch {
      storageAvailable = false;
      return fallback;
    }
  }

  function saveProgress(key, value) {
    try {
      localStorage.setItem(key, String(value));
    } catch {
      storageAvailable = false;
    }
  }

  function setupActivities() {
    const form = document.getElementById('tracker-activity-form');
    const cancel = document.getElementById('tracker-activity-cancel');
    const submit = form.querySelector('[type="submit"]');
    const status = document.getElementById('tracker-activity-status');
    const queue = document.querySelector('#fcc-next .tracker-queue');
    const template = document.getElementById('tracker-activity-template');
    const storageKey = 'html-vault:tracker:activity-details';
    const projectDirectory = new URL('../html-work/', window.location.href);
    let saved = [];
    let editing = null;

    function activityUrl(value) {
      try {
        const url = new URL(value, window.location.href);
        const localProject = url.protocol === 'file:' && projectDirectory.protocol === 'file:'
          && url.href.startsWith(projectDirectory.href);
        return url.protocol === 'http:' || url.protocol === 'https:' || localProject ? url.href : '';
      } catch {
        return '';
      }
    }

    try {
      const entries = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
      if (Array.isArray(entries)) {
        saved = entries.filter(entry => typeof entry?.id === 'string' && typeof entry.title === 'string'
          && typeof entry.href === 'string' && activityUrl(entry.href)
          && Number.isSafeInteger(entry.total) && entry.total > 0);
      }
    } catch {
      storageAvailable = false;
    }
    const details = new Map(saved.map(entry => [entry.id, entry]));

    function resetForm() {
      editing = null;
      form.reset();
      submit.textContent = 'Add activity';
      cancel.hidden = true;
    }

    function addEditButton(activity) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'tracker-activity-edit';
      button.textContent = 'Edit';
      activity.button = button;
      activity.row.append(button);
      button.addEventListener('click', () => {
        editing = activity;
        form.elements.title.value = activity.title;
        form.elements.link.value = activity.startUrl;
        form.elements.total.value = activity.total;
        submit.textContent = 'Save changes';
        cancel.hidden = false;
        status.textContent = '';
        form.elements.title.focus();
      });
    }

    function showDetails(activity) {
      const { row, input, link, title, startUrl, total } = activity;
      activity.button?.setAttribute('aria-label', 'Edit: ' + title);
      link.href = startUrl;
      if (input) {
        link.textContent = title;
        input.type = total > 1 ? 'number' : 'checkbox';
        input.min = 0;
        input.max = total;
        input.step = 1;
        input.setAttribute('aria-label', total > 1 ? 'Steps completed for ' + title : 'Mark ' + title + ' complete');
        const label = input.closest('label');
        if (total > 1) label.replaceChildren('Steps completed ', input);
        else label.replaceChildren(input, ' Complete');
      } else {
        row.querySelector('h3').textContent = title;
        row.querySelector('p').textContent = total + (total === 1 ? ' step' : ' steps');
        link.setAttribute('aria-label', link.textContent.trim() + ' for ' + title);
        activity.completeButton.setAttribute('aria-label', 'Complete: ' + title);
      }
    }

    function registerActivity(row, id, defaults) {
      const { title, href, total } = details.get(id) ?? defaults;
      const input = row.querySelector('input');
      const key = 'html-vault:tracker:' + id;
      const activity = {
        id, row, input, key, title, total, startUrl: href, link: row.querySelector('a'),
        status: row.querySelector('.tracker-status'),
        completed: limit(readProgress(key, id.startsWith('history:') ? total : 0), total),
      };
      activities.push(activity);
      if (!input) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'tracker-activity-edit';
        button.textContent = 'Complete';
        row.append(button);
        activity.completeButton = button;
        button.addEventListener('click', () => {
          activity.completed = activity.completed === activity.total ? 0 : activity.total;
          saveProgress(key, activity.completed);
          render();
        });
        addEditButton(activity);
      }
      showDetails(activity);
      if (input) {
        input.closest('label').hidden = false;
        input.addEventListener('change', () => {
          activity.completed = input.type === 'checkbox'
            ? Number(input.checked)
            : limit(input.valueAsNumber, activity.total);
          saveProgress(key, activity.completed);
          render();
        });
      }
      return activity;
    }

    for (const row of queue.querySelectorAll('[data-activity]')) {
      const link = row.querySelector('a');
      registerActivity(row, row.dataset.activity, {
        title: link.textContent.trim(), href: link.href, total: Number(row.dataset.total) || 1,
      });
    }
    for (const row of activityList.children) {
      const link = row.querySelector('a');
      registerActivity(row, 'history:' + link.getAttribute('href'), {
        title: row.querySelector('h3').textContent.trim(), href: link.href,
        total: parseInt(row.querySelector('p').textContent, 10),
      });
    }
    function addActivity(id) {
      const row = template.content.firstElementChild.cloneNode(true);
      activityList.append(row);
      return registerActivity(row, id);
    }
    for (const id of details.keys()) {
      if (id.startsWith('custom:')) addActivity(id);
    }

    cancel.addEventListener('click', () => {
      const button = editing.button;
      resetForm();
      button.focus();
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      const title = form.elements.title.value.trim();
      const link = form.elements.link.value.trim();
      const href = link && activityUrl(link);
      const total = form.elements.total.valueAsNumber;
      if (!title || !href || !Number.isSafeInteger(total) || total < 1) {
        status.textContent = 'Enter a title, a valid activity link, and at least one step.';
        return;
      }
      const id = editing?.id ?? 'custom:' + crypto.randomUUID();
      details.set(id, { id, title, href, total });
      if (editing) {
        const wasComplete = editing.completed === editing.total;
        Object.assign(editing, { title, startUrl: href, total });
        editing.completed = wasComplete ? total : limit(editing.completed, total);
        saveProgress(editing.key, editing.completed);
        showDetails(editing);
      }
      const activity = editing ?? addActivity(id);
      saveProgress(storageKey, JSON.stringify([...details.values()]));
      status.textContent = editing ? 'Activity updated.' : 'Activity added.';
      if (editing) activity.button.focus();
      resetForm();
      render();
    });
    form.hidden = false;
  }

  function setupNotes() {
    const form = document.getElementById('tracker-note-form');
    const list = document.getElementById('tracker-notes');
    const count = document.getElementById('note-completion-count');
    const submit = form.querySelector('[type="submit"]');
    const cancel = document.getElementById('tracker-note-cancel');
    const status = document.getElementById('tracker-notes-status');
    const template = document.getElementById('tracker-note-template');
    const storageKey = 'html-vault:tracker:manual-notes';
    const notesDirectory = new URL('../html-notes/', window.location.href);
    let notes = [];
    let editingNote = null;
    const initialNotes = [...list.children].map(row => {
      const [noteLink, lessonLink] = row.querySelectorAll('a');
      return {
        initialKey: noteLink.getAttribute('href'),
        title: row.querySelector('h3').textContent,
        href: noteLink.href,
        lesson: lessonLink.href,
        complete: true,
      };
    });

    function noteUrl(value, base = window.location.href) {
      try {
        const url = base ? new URL(value, base) : new URL(value);
        const localFile = base && url.protocol === 'file:' && notesDirectory.protocol === 'file:'
          && url.href.startsWith(notesDirectory.href);
        return url.protocol === 'http:' || url.protocol === 'https:' || localFile ? url : null;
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

    notes = [...initialNotes.map(initial => notes.find(note => note.initialKey === initial.initialKey) ?? initial),
      ...notes.filter(note => !initialNotes.some(initial => initial.initialKey === note.initialKey))];
    list.replaceChildren();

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
      link.hidden = !lesson;
      if (!lesson) {
        link.removeAttribute('href');
        return;
      }
      link.href = lesson.href;
      link.setAttribute('aria-label', 'Open freeCodeCamp lesson: ' + note.title);
    }

    function updateRow(row, note) {
      const link = row.querySelector('a');
      const button = row.querySelector('[aria-pressed]');
      row.querySelector('h3').textContent = note.title;
      link.href = note.href;
      link.setAttribute('aria-label', 'Open note: ' + note.title);
      showLessonLink(row, note);
      button.setAttribute('aria-label', 'Complete: ' + note.title);
      button.setAttribute('aria-pressed', String(Boolean(note.complete)));
      row.querySelector('.tracker-note-edit').setAttribute('aria-label', 'Edit: ' + note.title);
    }

    function resetForm() {
      editingNote = null;
      form.reset();
      submit.textContent = 'Add note';
      cancel.hidden = true;
    }

    function addRow(note) {
      const row = template.content.firstElementChild.cloneNode(true);
      updateRow(row, note);
      const button = row.querySelector('[aria-pressed]');
      button.addEventListener('click', () => {
        note.complete = !note.complete;
        button.setAttribute('aria-pressed', String(note.complete));
        saveNotes();
      });
      row.querySelector('.tracker-note-edit').addEventListener('click', () => {
        editingNote = note;
        form.elements.title.value = note.title;
        form.elements.link.value = note.href;
        form.elements.lesson.value = note.lesson ?? '';
        submit.textContent = 'Save changes';
        cancel.hidden = false;
        status.textContent = '';
        form.elements.title.focus();
      });
      list.append(row);
    }

    const titleKey = title => title.trim().toLowerCase().replace(/\?$/, '');
    const lessonLinks = [...document.querySelectorAll('[data-note-lesson]')];
    let linksRestored = false;
    for (const note of notes) {
      const key = titleKey(note.title);
      const lesson = !note.edited && lessonLinks.find(link => titleKey(link.dataset.noteLesson) === key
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
    cancel.addEventListener('click', () => {
      const row = list.children[notes.indexOf(editingNote)];
      resetForm();
      row?.querySelector('.tracker-note-edit').focus();
    });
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
      const existingIndex = notes.findIndex(note => note !== editingNote && note.title === title && note.href === url.href);
      if (existingIndex !== -1) {
        const existing = notes[existingIndex];
        if (!editingNote && lesson && existing.lesson !== lesson.href) {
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
      if (editingNote) {
        const row = list.children[notes.indexOf(editingNote)];
        Object.assign(editingNote, {title, href: url.href, lesson: lesson?.href, edited: true});
        updateRow(row, editingNote);
        saveNotes();
        resetForm();
        status.textContent = 'Note updated.';
        row.querySelector('.tracker-note-edit').focus();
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

  setupActivities();
  storageStatus.hidden = false;
  render();
  setupNotes();
})();
