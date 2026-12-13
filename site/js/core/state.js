/* Shared namespace and state of the home page scripts (classic scripts, no build step, works from file://).
   window.Site.state says which view is on screen; each module adds its own object to window.Site. */
(function () {
  var Site = (window.Site = window.Site || {});
  Site.data = Site.data || {};
  Site.state = { miniwinOpen: false, themeTestOpen: false, minidawOpen: false, utilityOpen: false, githubRandomOpen: false, githubInspectorOpen: false, hexViewerOpen: false, baseConverterOpen: false, themePlaygroundOpen: false, miniTranslatorOpen: false, miniAiOpen: false,
                 settingsOpen: false };
})();
