var FESTE = (function () {
  'use strict';
  function nix() {}
  return { baue: nix, start: nix, ende: nix, beende: function () { return false; }, besetzt: function () { return false; }, spiel: function () { return { aktion: null, zweit: [] }; }, fuss: function () { return null; }, schritt: nix, kamera: function () { return null; }, hud: function () { return null; }, grenze: nix, laeuft: function () { return false; } };
})();
