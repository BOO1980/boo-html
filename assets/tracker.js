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
    for (const activity of activities) {
      const { total, completed: steps } = activity;
      const complete = steps === total;
      activity.completeButton.setAttribute('aria-pressed', String(complete));

      if (complete) completed++;
      else if (steps) inProgress++;
      else upNext++;
    }
    activityCount.textContent = '(' + completed + ' of ' + activities.length + ' complete)';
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
    const deleteButton = document.getElementById('tracker-activity-delete');
    const submit = form.querySelector('[type="submit"]');
    const status = document.getElementById('tracker-activity-status');
    const projectCode = document.getElementById('tracker-project-code');
    const linkLabel = document.getElementById('tracker-activity-link-label');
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

    function showFormMode() {
      const project = form.elements.project.checked;
      projectCode.hidden = !project;
      form.elements.html.required = project;
      linkLabel.hidden = project;
      form.elements.link.required = !project;
      submit.textContent = editing ? 'Save changes' : project ? 'Add project' : 'Add activity';
    }

    form.elements.project.addEventListener('change', showFormMode);

    function resetForm() {
      editing = null;
      form.reset();
      showFormMode();
      cancel.hidden = true;
      deleteButton.hidden = true;
    }

    function addEditButton(activity) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'tracker-activity-edit';
      button.textContent = 'Edit';
      activity.button = button;
      activity.row.append(button);
      button.addEventListener('click', () => {
        if (submit.disabled) return;
        editing = activity;
        form.elements.title.value = activity.title;
        form.elements.total.value = activity.total;
        const html = details.get(activity.id)?.html;
        form.elements.project.checked = typeof html === 'string';
        form.elements.link.value = typeof html === 'string' ? '' : activity.startUrl;
        form.elements.html.value = html ?? '';
        showFormMode();
        cancel.hidden = false;
        deleteButton.hidden = !activity.id.startsWith('custom:');
        status.textContent = '';
        form.elements.title.focus();
      });
    }

    function showDetails(activity) {
      const { row, link, title, startUrl, total } = activity;
      activity.button.setAttribute('aria-label', 'Edit: ' + title);
      link.href = startUrl;
      row.querySelector('h3').textContent = title;
      row.querySelector('p').textContent = total + (total === 1 ? ' step' : ' steps');
      link.setAttribute('aria-label', link.textContent.trim() + ' for ' + title);
      activity.completeButton.setAttribute('aria-label', 'Complete: ' + title);
    }

    function registerActivity(row, id, defaults) {
      const { title, href, total } = details.get(id) ?? defaults;
      const key = 'html-vault:tracker:' + id;
      const activity = {
        id, row, key, title, total, startUrl: href, link: row.querySelector('a'),
        completed: limit(readProgress(key, id.startsWith('history:') ? total : 0), total),
      };
      activities.push(activity);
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
      showDetails(activity);
      return activity;
    }

    for (const row of activityList.children) {
      const link = row.querySelector('a');
      registerActivity(row, row.dataset.activity ?? 'history:' + link.getAttribute('href'), {
        title: row.querySelector('h3').textContent.trim(), href: link.href,
        total: parseInt(row.querySelector('p').textContent, 10),
      });
    }
    function addActivity(id) {
      const row = template.content.firstElementChild.cloneNode(true);
      if (typeof details.get(id)?.html === 'string') row.querySelector('a').textContent = 'View project';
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
    deleteButton.addEventListener('click', () => {
      if (submit.disabled || !editing?.id.startsWith('custom:')) return;
      const activity = editing;
      const remaining = [...details.values()].filter(entry => entry.id !== activity.id);
      try {
        localStorage.setItem(storageKey, JSON.stringify(remaining));
      } catch {
        status.textContent = 'Could not delete the activity. Browser storage is unavailable.';
        return;
      }
      details.delete(activity.id);
      activities.splice(activities.indexOf(activity), 1);
      activity.row.remove();
      resetForm();
      render();
      status.textContent = 'Deleted ' + activity.title + ' from the tracker.';
      form.elements.title.focus();
    });
    async function saveProject(folder, title, html, previous) {
      if (!window.showDirectoryPicker) {
        throw new Error('Open the tracker through Live Server in desktop Chrome or Edge to save project files.');
      }
      const parent = await window.showDirectoryPicker({ mode: 'readwrite', id: 'boo-html-projects' });
      if (parent.name !== 'freecodecamp') {
        throw new Error('Select the html-work/freecodecamp folder in this repository.');
      }
      await parent.getFileHandle('index.html');

      const response = await fetch('../html-work/freecodecamp/tracker-project.html');
      if (!response.ok) throw new Error('Could not load the project layout.');
      const layout = new DOMParser().parseFromString(await response.text(), 'text/html');
      layout.title = title;
      layout.getElementById('project-title').textContent = title;
      layout.getElementById('project-status').remove();
      layout.querySelector('script[src$="/tracker-project.js"]').remove();
      for (const element of layout.querySelectorAll('[href^="../../"], [src^="../../"]')) {
        const attribute = element.hasAttribute('href') ? 'href' : 'src';
        element.setAttribute(attribute, '../' + element.getAttribute(attribute));
      }
      layout.querySelector('a[href="index.html#projects-heading"]').href = '../index.html#projects-heading';
      const preview = layout.querySelector('iframe');
      preview.removeAttribute('sandbox');
      preview.removeAttribute('hidden');
      preview.setAttribute('src', 'project.html');
      preview.title = title + ' preview';

      let directory;
      try {
        directory = await parent.getDirectoryHandle(folder);
      } catch (error) {
        if (error.name !== 'NotFoundError' || previous !== undefined) throw error;
      }
      if (directory) {
        if (previous === undefined) throw new Error('That project folder already exists. Choose a different title.');
        const file = await (await directory.getFileHandle('project.html')).getFile();
        if (await file.text() !== previous) {
          throw new Error('project.html has changed on disk. Edit it directly to keep those changes.');
        }
      }
      directory ??= await parent.getDirectoryHandle(folder, { create: true });
      for (const [name, contents] of [['project.html', html], ['index.html', '<!DOCTYPE html>\n' + layout.documentElement.outerHTML]]) {
        const file = await directory.getFileHandle(name, { create: true });
        const writable = await file.createWritable();
        await writable.write(contents);
        await writable.close();
      }
    }

    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (submit.disabled) return;
      const title = form.elements.title.value.trim();
      const link = form.elements.link.value.trim();
      const project = form.elements.project.checked;
      const html = form.elements.html.value;
      const id = editing?.id ?? 'custom:' + crypto.randomUUID();
      const existingFolder = details.get(id)?.folder;
      const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const folder = existingFolder ?? (slug ? 'project-' + slug : '');
      const href = project && folder
        ? new URL('../html-work/freecodecamp/' + encodeURIComponent(folder) + '/index.html', window.location.href).href
        : link && activityUrl(link);
      const total = form.elements.total.valueAsNumber;
      if (!title || !href || (project && (!folder || !html.trim())) || !Number.isSafeInteger(total) || total < 1) {
        status.textContent = project ? 'Enter a title with a letter or number, project HTML, and at least one step.'
          : 'Enter a title, a valid activity link, and at least one step.';
        return;
      }
      const entry = { id, title, href, total };
      if (project) {
        submit.disabled = true;
        cancel.disabled = true;
        try {
          await saveProject(folder, title, html, existingFolder ? details.get(id).html : undefined);
        } catch (error) {
          status.textContent = error.name === 'AbortError' ? 'Folder selection cancelled.' : error.message;
          return;
        } finally {
          submit.disabled = false;
          cancel.disabled = false;
        }
        Object.assign(entry, { folder, html });
      }
      const updated = new Map(details).set(id, entry);
      try {
        localStorage.setItem(storageKey, JSON.stringify([...updated.values()]));
      } catch {
        status.textContent = project ? 'Project files were saved, but the tracker entry could not be saved.'
          : 'Could not save. Browser storage may be full or unavailable.';
        return;
      }
      details.set(id, entry);
      if (editing) {
        const wasComplete = editing.completed === editing.total;
        Object.assign(editing, { title, startUrl: href, total });
        editing.completed = wasComplete ? total : limit(editing.completed, total);
        saveProgress(editing.key, editing.completed);
        if (project || editing.link.textContent === 'View project' && editing.id.startsWith('custom:')) {
          editing.link.textContent = project ? 'View project' : 'Open activity';
        }
        showDetails(editing);
      }
      const activity = editing ?? addActivity(id);
      status.textContent = editing ? 'Changes saved.' : project ? 'Project added.' : 'Activity added.';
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
