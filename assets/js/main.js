// Progressive enhancement only: every piece of content is in the HTML.
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

/* Mobile menu */
const menuBtn = $('.menu-btn');
const nav = $('#site-nav');
function setMenu(open, returnFocus = false) {
  nav.classList.toggle('is-open', open);
  menuBtn.setAttribute('aria-expanded', String(open));
  menuBtn.textContent = open ? 'Close' : 'Menu';
  if (returnFocus) menuBtn.focus();
}
const menuOpen = () => nav.classList.contains('is-open');
menuBtn.addEventListener('click', () => setMenu(!menuOpen()));
nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menuOpen()) setMenu(false, true); });
document.addEventListener('pointerdown', (e) => { if (menuOpen() && !e.target.closest('.site-header')) setMenu(false); });
$('.site-header').addEventListener('focusout', (e) => {
  if (menuOpen() && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setMenu(false);
});

/* Active section: the last one past the upper third, or the final one at the page end */
const sections = $$('main > section');
const navLinks = $$('a', nav);
let queued = false;
function updateActive() {
  queued = false;
  const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
  const current = atEnd
    ? sections[sections.length - 1]
    : sections.filter((s) => s.getBoundingClientRect().top <= innerHeight * 0.35).pop();
  for (const a of navLinks) {
    if (current && a.hash === `#${current.id}`) a.setAttribute('aria-current', 'true');
    else a.removeAttribute('aria-current');
  }
}
const queueActive = () => { if (!queued) { queued = true; requestAnimationFrame(updateActive); } };
addEventListener('scroll', queueActive, { passive: true });
addEventListener('resize', queueActive);
updateActive();

/* Short entrances. Elements stay visible beforehand; nothing waits on this. */
const revealObserver = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) {
    if (!isIntersecting) continue;
    target.classList.add('is-in');
    revealObserver.unobserve(target);
  }
}, { threshold: 0.05 });
$$('[data-reveal]').forEach((el) => revealObserver.observe(el));

/* Hero map: pause control, and stop when off screen */
const map = $('.map');
const mapBtn = $('[data-map-toggle]');
const syncMapBtn = () => { mapBtn.hidden = reducedMotion.matches; };
syncMapBtn();
reducedMotion.addEventListener('change', syncMapBtn);
mapBtn.addEventListener('click', () => {
  mapBtn.textContent = map.classList.toggle('is-paused') ? 'Play animation' : 'Pause animation';
});
new IntersectionObserver(([e]) => map.classList.toggle('is-away', !e.isIntersecting)).observe(map);

/* Process stages: mirror the open stage on the ring */
const stages = $$('.stages details');
const stops = $$('.loop__stop');
stages.forEach((d, i) => d.addEventListener('toggle', () => stops[i].classList.toggle('is-on', d.open)));

/* Pointer glow on framed media, mouse only */
if (matchMedia('(hover: hover) and (pointer: fine)').matches && !reducedMotion.matches) {
  $$('.frame').forEach((el) => el.addEventListener('pointermove', (e) => {
    const r = el.getBoundingClientRect();
    el.style.setProperty('--x', `${e.clientX - r.left}px`);
    el.style.setProperty('--y', `${e.clientY - r.top}px`);
  }));
}

/* Copy email: shown only where the clipboard API exists */
const copyBtn = $('[data-copy]');
const copyStatus = $('.copy-status');
if (navigator.clipboard) {
  copyBtn.hidden = false;
  let timer;
  copyBtn.addEventListener('click', async () => {
    clearTimeout(timer);
    try {
      await navigator.clipboard.writeText(copyBtn.dataset.copy);
      copyStatus.textContent = 'Email address copied';
    } catch {
      copyStatus.textContent = 'Could not copy. Select the address above instead.';
    }
    timer = setTimeout(() => { copyStatus.textContent = ''; }, 5000);
  });
}

/* Screenshot viewer: only exists once real screenshots are linked with data-viewer */
const shots = $$('a[data-viewer]');
if (shots.length) {
  const dialog = document.createElement('dialog');
  dialog.className = 'viewer';
  dialog.setAttribute('aria-label', 'Screenshot');
  dialog.innerHTML = '<form method="dialog"><button class="btn">Close</button></form><p></p><img alt="">';
  document.body.append(dialog);
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  shots.forEach((a) => a.addEventListener('click', (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    const img = $('img', dialog);
    img.src = a.href;
    img.alt = $('img', a).alt;
    $('p', dialog).textContent = $('figcaption', a.closest('figure'))?.textContent ?? '';
    dialog.showModal();
  }));
}
