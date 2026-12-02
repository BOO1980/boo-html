const notesPath = new URL('../html-notes/', document.currentScript.src).pathname;

document.addEventListener('DOMContentLoaded', () => {
  if (window.location.pathname.startsWith(notesPath)) {
    const header = document.querySelector('.topic-bar');
    if (header) {
      const syncHeaderHeight = () => {
        document.body.style.setProperty('--topic-bar-height', Math.ceil(header.getBoundingClientRect().height) + 'px');
      };
      syncHeaderHeight();
      new ResizeObserver(syncHeaderHeight).observe(header);
    }
    setupNoteSections();
  }
  setupQuickLinksHighlight();
});

function setupNoteSections() {
  const sections = [...document.querySelectorAll('main.content > section')];
  const defaultSection = sections.find((section) => section.id === 'overview') ?? sections[0];

  for (const section of sections) {
    const heading = section.querySelector(':scope > h2, :scope > h3');
    if (!heading) continue;

    const details = document.createElement('details');
    details.className = 'note-disclosure';
    details.open = section === defaultSection;
    const summary = document.createElement('summary');
    summary.append(heading);
    details.append(summary, ...section.childNodes);
    section.append(details);
  }

  function revealSection(hash) {
    if (!hash) return;
    const target = document.getElementById(hash.slice(1));
    const details = target?.closest('.note-disclosure')
      ?? target?.querySelector(':scope > .note-disclosure');
    if (details) details.open = true;
  }

  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (link) revealSection(link.hash);
  });
  window.addEventListener('hashchange', () => revealSection(window.location.hash));
  revealSection(window.location.hash);
}

function setupQuickLinksHighlight() {
  const quickLinks = Array.from(document.querySelectorAll(".quick-links a[href^='#']"));

  if (quickLinks.length === 0) return;

  const sections = quickLinks.map((link) => document.querySelector(link.getAttribute('href'))).filter(Boolean);

  function setActive(id) {
    quickLinks.forEach((link) => {
      link.classList.toggle('active', link.getAttribute('href') === `#${id}`);
    });
  }

  let currentActive = null;

  const observer = new IntersectionObserver(
    (entries) => {
      const visibleSections = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

      if (visibleSections.length > 0) {
        const newActive = visibleSections[0].target.id;

        if (newActive !== currentActive) {
          currentActive = newActive;
          setActive(currentActive);
        }
      }
    },
    {
      threshold: [0.3, 0.5, 0.7],
      rootMargin: '-30% 0px -50% 0px',
    }
  );

  sections.forEach((section) => observer.observe(section));

  // Set first section active on load
  if (sections[0]) {
    setActive(sections[0].id);
  }
}
