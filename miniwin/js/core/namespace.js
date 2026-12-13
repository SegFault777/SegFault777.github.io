/* Shared namespace and storage helpers for every MiniWin script.
   Scripts are classic (non-module) files so the site also works from file:// and needs no build step.
   Each module attaches what it offers to window.MiniWin; the older window.miniwin* globals are kept as the public API. */
(() => {
  const MW = (window.MiniWin = window.MiniWin || {});

  /* the ?v= value on every stylesheet/script URL; bump it (and the HTML/CSS manifests) when a file changes */
  MW.VERSION = '1.12';

  /* localStorage that never throws (private mode, blocked storage, file://) */
  MW.store = {
    get(key) { try { return localStorage.getItem(key); } catch (e) { return null; } },
    set(key, value) { try { localStorage.setItem(key, value); } catch (e) {} }
  };
})();
