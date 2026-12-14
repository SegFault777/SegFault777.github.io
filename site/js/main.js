/* Start-up of the home page. The home texts load first (the page is translated once they are in); then the steps run in
   the order the listeners were registered in before the split: keep it. A tool's script and texts load when its view
   first opens (js/core/views.js). */
(function () {
  var Site = window.Site;

  function start() {
    if (Site.siteTheme) Site.siteTheme.init();   /* the saved site theme: its CSS now, its JavaScript once approved */
    Site.shell.init();           /* the page shell: body class, header height */
    Site.bridge.init();          /* handshake with the MiniWin frame, messages from it */
    Site.router.init();          /* nav links, back/forward, first view on load */
    Site.i18n.init();            /* language changes made in another tab */
    Site.mobileNav.init();       /* phone menu */
    Site.i18n.applyMainLang();   /* translate the page now */
    Site.settingsGear.init();    /* gear button */
    if (Site.minidawReveal) Site.minidawReveal.refresh();   /* MiniDAW entrance animation */
  }

  /* a failed texts file leaves the page in English, as before */
  Site.i18n.load(Site.i18n.chain(), ["home"]).then(start, start);
})();
