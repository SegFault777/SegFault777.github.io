/* The gear button: opens the settings window. js/core/shell.js decides where it is drawn. */
(function () {
  var Site = window.Site;
  function init() {
    document.getElementById("settingsGear").addEventListener("click", function () { Site.shell.openSettings(); });
  }
  Site.settingsGear = { init: init };
})();
