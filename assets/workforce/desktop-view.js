/* Presentation only: keep the desktop workspace on narrow touch devices.
   Sign-in stays at the normal mobile viewport. No auth state or API is changed. */
(() => {
  'use strict';
  const viewport = document.querySelector('meta[name="viewport"]');
  const original = viewport?.getAttribute('content');
  const app = document.getElementById('app');
  if (!viewport || !app || !original) return;
  const desktopWidth = 1280;
  let active = false;
  function deviceWidth() {
    return screen.width || window.innerWidth;
  }
  function update(force = false) {
    const useDesktop = !app.hidden && matchMedia('(pointer: coarse)').matches && deviceWidth() < 1100;
    if (!force && useDesktop === active) return;
    active = useDesktop;
    if (active) {
      const scale = Math.min(1, deviceWidth() / desktopWidth).toFixed(4);
      viewport.setAttribute('content', `width=${desktopWidth},initial-scale=${scale}`);
      document.documentElement.classList.add('hk-desktop-touch');
    } else {
      viewport.setAttribute('content', original);
      document.documentElement.classList.remove('hk-desktop-touch');
    }
  }
  new MutationObserver(() => update()).observe(app, { attributes: true, attributeFilter: ['hidden'] });
  if (screen.orientation?.addEventListener) screen.orientation.addEventListener('change', () => update(true));
  else window.addEventListener('orientationchange', () => update(true));
  update();
})();
