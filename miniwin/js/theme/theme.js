/* Look (layout) controller: applies a look to <html>/<body>, loads its stylesheet bundle, keeps the header
   Retro/Modern switch in step, and publishes the public API used by the other scripts:
     window.miniwinApplyStyle(look, save)   window.miniwinSyncLabels(look)
     window.miniwinPlatformStyle()          window.miniwinPlatformDefault()
     window.miniwinReduceMotion()           window.miniwinSetReduceMotion(on)
   Events: 'miniwin-style-change' and 'miniwin-motion-change' (window). The parent page is told with
   postMessage({miniwin:'theme'}). Depends on core/namespace.js and theme/{looks-registry,looks,platform,motion,reveal,preferences}.js. */
(() => {
  const toggle = document.getElementById('styleToggle');
  if (!toggle) return;

  const MW = window.MiniWin;
  const { get, set } = MW.store;
  const L = MW.looks;
  const P = MW.platform;
  const prefs = MW.prefs;
  const body = document.body, root = document.documentElement;

  const reveal = MW.createReveal();
  const reduceMotion = MW.motion.reduceOn;

  const normalise = m => (L.ALL.includes(m) ? m : P.defaultLook());

  /* The header toggle reads "pressed" in every Modern look. */
  const syncToggle = m => {
    const modern = L.isModern(m);
    toggle.setAttribute('aria-pressed', String(modern));
    toggle.setAttribute('data-theme', m);
    toggle.setAttribute('aria-label', modern ? 'Switch to Retro style' : 'Switch to Modern style');
  };

  /* One stylesheet per look: css/bundles/<look>.css (built by tools/build_css_bundles.py from the css/ files). Only the
     chosen look is downloaded; switching loads that look's bundle once and turns the other bundles off. The bundle goes
     in front of the settings sheets (58/60/61) so the cascade order stays the same as with main.css. The page is
     hidden (html.look-pending, see index.html) until the first bundle has loaded, so nothing is ever drawn unstyled. */
  const bundleLinks = {};
  const useBundle = name => {
    if (!bundleLinks[name]) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'css/bundles/' + name + '.css?v=' + MW.VERSION;
      link.onload = link.onerror = () => root.classList.remove('look-pending');
      const anchor = document.querySelector('link[href^="css/settings/58-"]');
      document.head.insertBefore(link, anchor);
      bundleLinks[name] = link;
    }
    for (const k in bundleLinks) bundleLinks[k].disabled = k !== name;
    if (window.miniwinFitLogo) window.miniwinFitLogo();
  };
  setTimeout(() => root.classList.remove('look-pending'), 4000);   /* never leave the page hidden if a bundle is blocked */

  /* body/html classes of the look: modern-mode, luna-mode, platinum-mode, ... */
  const applyModeClasses = m => {
    const active = new Set(L.modeClasses(m));
    L.MODE_CLASSES.forEach(c => {
      root.classList.toggle(c, active.has(c));
      body.classList.toggle(c, active.has(c));
    });
    /* the accent of the Platinum variant: lime and magenta add a class to the body (lavender is the base) */
    L.PLATINUM_ACCENTS.forEach(c => body.classList.toggle(c, L.accent(m) === c));
    /* the Modern Aqua terrain wallpaper for this macOS release (body.wp-*) */
    const wallpaper = L.hasFlag('terrain', m) ? P.wallpaperKey() : null;
    L.WALLPAPER_CLASSES.forEach(k => body.classList.toggle('wp-' + k, k === wallpaper));
  };

  /* Apply a look. save=false changes the page only (a platform guess or a temporary state), not the stored choice. */
  const apply = (m, save = true) => {
    m = normalise(m);
    useBundle(m);
    /* leaving a Platinum variant remembers it for the Retro toggle */
    if (save && L.isPlatinum(get('miniwin-style'))) set('miniwin-retro-flavour', get('miniwin-style'));
    applyModeClasses(m);
    const modern = L.isModern(m);
    /* only a real choice is remembered, not a platform guess */
    if (modern && save) set('miniwin-modern-variant', m);
    if (save && L.isRetroFlavour(m)) set('miniwin-retro-flavour', m);
    syncToggle(m);
    prefs.syncLabels(m);
    if (save) set('miniwin-style', m);
    window.dispatchEvent(new CustomEvent('miniwin-style-change', { detail: m }));
    try { if (window.parent && window.parent !== window) window.parent.postMessage({ miniwin: 'theme' }, '*'); } catch (e) {}
    reveal.update(modern, reduceMotion());
    return m;
  };

  const setReduceMotion = on => {
    set('miniwin-reduce-motion', on ? '1' : '0');
    MW.motion.applyClasses();
    apply(toggle.getAttribute('data-theme') || P.defaultLook(), false);
    window.dispatchEvent(new CustomEvent('miniwin-motion-change', { detail: !!on }));
  };

  window.miniwinSyncLabels = prefs.syncLabels;
  window.miniwinApplyStyle = apply;
  window.miniwinPlatformDefault = P.modernLook;     /* Modern variant for this platform (used by the BIOS list) */
  window.miniwinPlatformStyle = P.defaultLook;      /* layout shown by default on this platform */
  window.miniwinReduceMotion = MW.motion.reduceOn;  /* true when animations should be removed */
  window.miniwinSetReduceMotion = setReduceMotion;

  /* ---- start-up ---- */
  const savedOrDefault = () => get('miniwin-style') || P.defaultLook();
  MW.motion.applyClasses();
  apply(savedOrDefault(), false);
  /* the Material switches slide only after the first paint: their transitions are enabled from html.switch-ready on,
     so the start-up state (the header toggle is drawn "off" in the HTML) does not slide when the page loads */
  requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.add('switch-ready')));

  P.hintsReady.then(() => {
    const key = P.detect();
    if (key === P.current()) {   /* the same family, but the exact macOS release may now be known (wallpaper) */
      if (L.hasFlagOn('terrain', body.classList)) apply(savedOrDefault(), false);
      return;
    }
    P.setCurrent(key);
    if (!get('miniwin-style')) apply(P.defaultLook(), false);
    else prefs.syncLabels();
  });

  if (window.miniwinLanguageReady) {
    window.miniwinLanguageReady.then(() => { reveal.setTextReady(); apply(savedOrDefault(), false); });
  }

  /* Glass looks: the pointer position drives the specular highlight of the surface under it. */
  const SPECULAR_TARGETS = '.panel,.monitor,.btn,.nav a,.lang-btn,.top,.settings-panel,.style-switch';
  document.addEventListener('pointermove', e => {
    const glass = L.hasFlagOn('glass', body.classList);
    if (!glass || body.classList.contains('reduce-motion')) return;
    const el = e.target.closest && e.target.closest(SPECULAR_TARGETS);
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
    el.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
  }, { passive: true });

  /* The header Retro/Modern switch. */
  toggle.addEventListener('click', () => {
    /* a site theme from the Layout menu is a layout of its own: the switch chooses a built-in one, so the theme goes */
    if (typeof window.miniwinLeaveSiteTheme === 'function') window.miniwinLeaveSiteTheme();
    if (body.classList.contains('oldretro-mode')) {
      /* OldRetro -> Modern: keep OldRetro as the saved retro flavour */
      if (typeof window.miniwinExitOldRetro === 'function') window.miniwinExitOldRetro(true);
      apply(prefs.variant());
      return;
    }
    if (body.classList.contains('modern-mode')) {
      apply(prefs.retroPref());
      if (get('miniwin-oldretro') === '1' && typeof window.miniwinEnterOldRetro === 'function') {
        window.miniwinEnterOldRetro({ skipBoot: true });
      }
      return;
    }
    apply(prefs.variant());
  });

  prefs.syncLabels();
})();
