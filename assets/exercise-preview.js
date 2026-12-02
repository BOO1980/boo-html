(() => {
  const preview = document.querySelector('iframe.exercise-preview');

  function fitProject() {
    const project = preview.contentDocument;
    if (!project?.body || project.URL === 'about:blank') return;

    const { body, defaultView, documentElement } = project;
    const fit = () => {
      const lastElement = body.lastElementChild;
      const margin = Math.max(
        parseFloat(defaultView.getComputedStyle(body).marginBottom) || 0,
        lastElement ? parseFloat(defaultView.getComputedStyle(lastElement).marginBottom) || 0 : 0
      );
      const height = Math.ceil(body.getBoundingClientRect().bottom + margin + 4);
      preview.style.height = height + 'px';

      // The browser can count overflow beyond the body's measured bounds.
      const overflow = documentElement.scrollHeight - documentElement.clientHeight;
      if (overflow > 0) {
        preview.style.height = height + overflow + 2 + 'px';
      }
    };

    fit();
    new ResizeObserver(fit).observe(body);
  }

  window.addEventListener('load', fitProject, { once: true });
})();
