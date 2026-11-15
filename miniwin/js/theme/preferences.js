/* Saved look preferences and the header switch labels.
   Storage keys: miniwin-style (the look on screen), miniwin-modern-variant (last Modern look chosen),
   miniwin-retro-flavour (last Retro look chosen), miniwin-oldretro ("1" = OldRetro is the retro flavour). */
(() => {
  const MW = (window.MiniWin = window.MiniWin || {});
  const { get } = MW.store;
  const L = MW.looks;
  const P = MW.platform;

  /* the saved Modern look, or the platform's own Modern variant */
  const variant = () => {
    const v = get('miniwin-modern-variant');
    return L.isModernVariant(v) ? v : P.modernLook();
  };

  /* the Retro look the Retro side of the toggle should return to */
  const retroPref = cur0 => {
    const cur = cur0 !== undefined ? cur0 : get('miniwin-style');
    if (L.isRetroFlavour(cur)) return cur;
    const flavour = get('miniwin-retro-flavour');
    return L.isRetroFlavour(flavour) ? flavour : P.retroLook();
  };

  /* the header's modern label shows the look on screen when it is a modern one, and the saved variant otherwise */
  const shownVariant = c0 => {
    const c = c0 !== undefined ? c0 : get('miniwin-style');
    return L.isModernVariant(c) ? c : variant();
  };

  /* Header labels follow the saved preferences (OldRetro / Modern Glass), whichever mode is showing. */
  const syncLabels = cur => {
    const labels = document.querySelectorAll('header.top .style-switch .style-label');
    if (labels.length < 2) return;
    labels[0].textContent = get('miniwin-oldretro') === '1' ? 'OldRetro' : (L.RETRO_LABELS[retroPref(cur)] || 'Retro');
    labels[labels.length - 1].textContent = L.MODERN_LABELS[shownVariant(cur)] || 'Modern';
  };

  MW.prefs = { variant, retroPref, shownVariant, syncLabels };
})();
