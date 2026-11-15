/* The gear button: opens MiniWin's settings window, over MiniWin when it is on screen, otherwise floating over Home. */
(function () {
  var Site = window.Site;
  var S = Site.state;
  var view = document.getElementById("miniwinView");
  var back = document.getElementById("backHome");
  var gear = document.getElementById("settingsGear");

  /* Started once by main.js. */
  function init() {
    gear.addEventListener("click", function () {
      if (S.miniwinOpen) {
        /* MiniWin is on screen: keep it, the settings window opens over it */
        Site.bridge.send({ miniwin: "openSettings", onlySettings: false });
        return;
      }
      /* Home is on screen: the settings window floats over the home page */
      view.classList.add("settings-only");
      back.style.display = "none";
      Site.themeSync.applyBodyClasses({ html: document.documentElement.className, body: document.body.className });
      Site.bridge.send({ miniwin: "openSettings", onlySettings: true });
    });
  }

  Site.settingsGear = { init: init };
})();
