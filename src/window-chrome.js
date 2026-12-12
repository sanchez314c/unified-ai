/**
 * Who draws the frameless window's edge and shadow.
 *
 * - "compositor": the window is exactly the panel; the compositor rounds it and
 *   draws the shadow, so resizing grabs the visible edge and the window controls
 *   must go through the compositor's own commands. Only Hyprland does this for
 *   frameless windows.
 * - "app": the renderer draws a rounded shadow inside a transparent margin and
 *   its own resize grab strips. Works on every desktop (GNOME, KDE, Windows,
 *   macOS), but the system resize border sits out in the margin.
 */
"use strict";

/**
 * Hyprland (HYPRLAND_INSTANCE_SIGNATURE or XDG_CURRENT_DESKTOP containing
 * "hyprland") on Linux = "compositor" chrome; everything else = "app" chrome.
 */
function detectWindowChrome(platform, env) {
  if (platform !== "linux") return "app";
  if (env.HYPRLAND_INSTANCE_SIGNATURE) return "compositor";
  if (/\bhyprland\b/i.test(env.XDG_CURRENT_DESKTOP || "")) return "compositor";
  return "app";
}

/**
 * True when the app must draw its own resize grab on the visible panel edge:
 * it draws its own shadow (so the system border sits out in the margin) and
 * the OS lets apps move and resize their windows. macOS keeps native resize.
 */
function usesAppDrawnResize(platform, chrome) {
  return chrome === "app" && (platform === "linux" || platform === "win32");
}

/**
 * Native Wayland does not let apps move their own window, so left/top resize
 * cannot work. On Linux desktops that need app-drawn resize, run through
 * XWayland (X11) instead.
 */
function needsX11ForAppResize(platform, env) {
  return platform === "linux" && detectWindowChrome(platform, env) === "app";
}

module.exports = {
  detectWindowChrome,
  usesAppDrawnResize,
  needsX11ForAppResize,
};
