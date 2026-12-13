/* Start-up of the home page. The order is the order the listeners were registered in before the split: keep it. */
(function () {
  var Site = window.Site;
  Site.shell.init();           /* the page shell: body class, header height */
  Site.bridge.init();          /* handshake with the MiniWin frame, messages from it */
  Site.router.init();          /* nav links, back/forward, first view on load */
  Site.i18n.init();            /* language changes made in another tab */
  Site.mobileNav.init();       /* phone menu */
  Site.i18n.applyMainLang();   /* translate the page now */
  Site.settingsGear.init();    /* gear button */
  if (Site.githubRandom) Site.githubRandom.init();   /* Utility: GitHub Random Pages */
  if (Site.githubInspector) Site.githubInspector.init();   /* Utility: GitHub Repository Inspector */
  if (Site.hexViewer) Site.hexViewer.init();   /* Utility: Hex / Binary Viewer */
  if (Site.minidawReveal) Site.minidawReveal.refresh();   /* MiniDAW entrance animation */
})();
