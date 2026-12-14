/* Loads a classic script once, on demand (also from file://). It takes this page's ?v= value, so the files it loads
   are the same version as the ones in index.html. */
(function () {
  var Site = (window.Site = window.Site || {});
  var m = /[?&]v=([^&#]+)/.exec((document.currentScript && document.currentScript.src) || "");
  var VERSION = m ? m[1] : null;
  var pending = {};
  function script(src) {
    if (!pending[src]) {
      pending[src] = new Promise(function (resolve, reject) {
        var s = document.createElement("script");
        s.src = VERSION ? src + "?v=" + VERSION : src;
        s.charset = "utf-8";
        s.onload = function () { resolve(); };
        s.onerror = function () { delete pending[src]; s.remove(); reject(new Error("could not load " + src)); };
        document.head.appendChild(s);
      });
    }
    return pending[src];
  }
  Site.loader = { script: script };
})();
