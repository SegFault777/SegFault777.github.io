/* Animation removal. The visitor's choice (miniwin-reduce-motion = "1" or "0") always wins. Without a choice
   it is on for mobile devices and when the OS asks for reduced motion. */
(() => {
  const MW = (window.MiniWin = window.MiniWin || {});
  const ua = navigator.userAgent || '';

  const isMobileDevice = () =>
    /Mobi|Android|iPhone|iPad|iPod/i.test(ua) ||
    (navigator.maxTouchPoints > 1 && /Macintosh/.test(ua)) ||
    (matchMedia('(pointer:coarse)').matches && matchMedia('(hover:none)').matches);

  const reduceOn = () => {
    const saved = MW.store.get('miniwin-reduce-motion');
    if (saved === '1') return true;
    if (saved === '0') return false;
    return isMobileDevice() || matchMedia('(prefers-reduced-motion: reduce)').matches;
  };

  /* html.reduce-motion / body.reduce-motion turn every transition and animation off (css/motion/39-motion.css) */
  const applyClasses = () => {
    const on = reduceOn();
    document.documentElement.classList.toggle('reduce-motion', on);
    document.body.classList.toggle('reduce-motion', on);
  };

  MW.motion = { isMobileDevice, reduceOn, applyClasses };
})();
