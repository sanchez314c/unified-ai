/**
 * App-drawn window resize, used where the app draws its own shadow (see
 * window-chrome.js). There the real window edge sits in the transparent
 * margin, so the app turns off the system resize border and puts its own
 * grab strips on the visible panel edge.
 *
 * Dual-environment module: CommonJS in the main process and preload, plain
 * script (window.WindowResize) in the renderer page.
 */
(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    root.WindowResize = api;
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var RESIZE_EDGES = [
    "top",
    "right",
    "bottom",
    "left",
    "top-left",
    "top-right",
    "bottom-left",
    "bottom-right",
  ];

  /**
   * New bounds after dragging `edge` by (dx, dy) screen pixels from `start`.
   * The opposite edge stays anchored; size never drops below `min`.
   */
  function resizedBounds(start, edge, dx, dy, min) {
    var x = start.x;
    var y = start.y;
    var width = start.width;
    var height = start.height;
    if (edge.indexOf("right") !== -1) width = Math.max(min.width, start.width + dx);
    if (edge.indexOf("bottom") !== -1) height = Math.max(min.height, start.height + dy);
    if (edge.indexOf("left") !== -1) {
      width = Math.max(min.width, start.width - dx);
      x = start.x + start.width - width;
    }
    if (edge.indexOf("top") !== -1) {
      height = Math.max(min.height, start.height - dy);
      y = start.y + start.height - height;
    }
    return { x: x, y: y, width: width, height: height };
  }

  /**
   * Validates bounds from the renderer; null when malformed.
   * Rounds to integers and clamps to the minimum size.
   */
  function sanitizeBounds(value, min) {
    if (typeof value !== "object" || value === null) return null;
    var numbers = ["x", "y", "width", "height"].map(function (key) {
      return value[key];
    });
    for (var i = 0; i < numbers.length; i++) {
      var n = numbers[i];
      if (typeof n !== "number" || !isFinite(n)) return null;
    }
    var x = Math.round(value.x);
    var y = Math.round(value.y);
    var width = Math.max(min.width, Math.round(value.width));
    var height = Math.max(min.height, Math.round(value.height));
    return { x: x, y: y, width: width, height: height };
  }

  return {
    RESIZE_EDGES: RESIZE_EDGES,
    resizedBounds: resizedBounds,
    sanitizeBounds: sanitizeBounds,
  };
});
