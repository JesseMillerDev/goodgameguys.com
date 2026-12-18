const menu = document.querySelector('.menu');
const nav = document.querySelector('#navigation');
const home = document.querySelector('.hero');

function toggleMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
}
menu.hidden = false;
menu.addEventListener('click', () => toggleMenu(menu.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) toggleMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    toggleMenu(false);
    menu.focus();
  }
});
nav.addEventListener('focusout', event => {
  if (event.relatedTarget && !event.relatedTarget.closest('header')) toggleMenu(false);
});

function updateNavigation() {
  const pagePath = path => path.replace(/\.html$/, '').replace(/\/$/, '');
  const current = home ? location.hash || '#game' : pagePath(location.pathname);
  for (const link of nav.querySelectorAll('a')) {
    const active = home ? link.hash === current : pagePath(link.pathname) === current;
    if (active) link.setAttribute('aria-current', home ? 'location' : 'page');
    else link.removeAttribute('aria-current');
  }
}
updateNavigation();
window.addEventListener('hashchange', updateNavigation);

const copyEmail = document.querySelector('#copy-email');
if (copyEmail && navigator.clipboard?.writeText) {
  const address = document.querySelector('#beta-email');
  const status = document.querySelector('.beta-contact [role="status"]');
  copyEmail.hidden = false;
  copyEmail.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(address.textContent);
      status.textContent = 'Email address copied.';
    } catch {
      status.textContent = 'Select the email address above to copy it manually.';
    }
  });
}

// Links still open their original media in browsers without modal support.
if (home && window.HTMLDialogElement) {
  for (const modal of document.querySelectorAll('dialog')) {
    modal.querySelector('.close').addEventListener('click', () => modal.close());
    modal.addEventListener('click', event => {
      if (event.target !== modal) return;
      const rect = modal.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right ||
          event.clientY < rect.top || event.clientY > rect.bottom) modal.close();
    });
  }

  function enhance(link, show) {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      show();
    });
  }

  const film = document.querySelector('#film');
  const teaser = document.querySelector('.trailer');
  const video = film.querySelector('video');
  const error = film.querySelector('.video-error');
  video.addEventListener('error', () => { error.hidden = false; });
  enhance(teaser, () => {
    error.hidden = true;
    film.showModal();
    video.src = teaser.href;
    video.play().catch(() => { if (video.error) error.hidden = false; });
  });
  film.addEventListener('close', () => {
    video.pause();
    video.removeAttribute('src');
    video.load();
  });

  const viewer = document.querySelector('#viewer');
  const photo = viewer.querySelector('img');
  const stats = viewer.querySelector('dl');
  const labels = ['Speed', 'Acceleration', 'Grip', 'Suspension', 'Nitro'];
  const trucks = [...document.querySelectorAll('.truck')];
  const screens = [...document.querySelectorAll('.captures a')];
  let collection;
  let index;

  function display(position) {
    index = (position + collection.length) % collection.length;
    const link = collection[index];
    const data = link.dataset;
    viewer.classList.toggle('screenshot', collection === screens);
    photo.src = link.href;
    photo.alt = collection === screens ? link.querySelector('img').alt : data.title;
    viewer.querySelector('h3').textContent = data.title;
    viewer.querySelector('.info p').textContent = data.note;
    viewer.querySelector('.controls span').textContent = (index + 1) + ' / ' + collection.length;
    stats.replaceChildren();
    if (data.stats) {
      data.stats.split(',').forEach((value, i) => {
        const label = document.createElement('dt');
        const score = document.createElement('dd');
        label.textContent = labels[i];
        score.textContent = value;
        // The in-game stat bars use the same 13-point scale.
        score.style.setProperty('--level', (100 * Number(value) / 13) + '%');
        stats.append(label, score);
      });
    }
  }
  function openGallery(items, position) {
    collection = items;
    display(position);
    viewer.showModal();
    viewer.querySelector('.next').focus({ preventScroll: true });
  }
  for (const items of [trucks, screens]) {
    items.forEach((link, i) => enhance(link, () => openGallery(items, i)));
  }
  enhance(document.querySelector('[data-browse]'), () => openGallery(screens, 0));
  viewer.querySelector('.prev').addEventListener('click', () => display(index - 1));
  viewer.querySelector('.next').addEventListener('click', () => display(index + 1));
  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight') display(index + 1);
    if (event.key === 'ArrowLeft') display(index - 1);
  });
  let touch;
  viewer.addEventListener('touchstart', event => {
    touch = event.touches.length === 1 ? event.touches[0] : null;
  }, { passive: true });
  viewer.addEventListener('touchend', event => {
    if (!touch) return;
    const dx = event.changedTouches[0].clientX - touch.clientX;
    const dy = event.changedTouches[0].clientY - touch.clientY;
    if (Math.abs(dx) > 50 && Math.abs(dx) > 2 * Math.abs(dy)) display(index - Math.sign(dx));
    touch = null;
  });
}
