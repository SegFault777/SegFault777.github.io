/* Shared state of the home page. state.view is the one view on screen (the list of views is js/core/views.js);
   settingsOpen is the settings window, which can stay open over any view. shell.js is the only writer of view. */
(function () {
  var Site = (window.Site = window.Site || {});
  Site.data = Site.data || {};
  Site.state = { view: "home", settingsOpen: false };
})();
