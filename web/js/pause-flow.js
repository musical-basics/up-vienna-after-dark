// State transitions for Pause and Exit Confirmation overlays.
// Screens that can open Pause are declared in PAUSE_SOURCES instead of scattered conditionals.

export const PAUSE_SOURCES = new Set(["play", "shop"]);

export function createPauseState() {
  return { from: null, confirmExit: false };
}

/**
 * Compute the next state and action when Escape or the MIDI menu key is pressed.
 * @param {{ screen: string, pause: { from: string | null, confirmExit: boolean } }} ctx
 */
export function transitionOnBack(ctx) {
  const { screen, pause } = ctx;

  if (screen === "pause") {
    if (pause.confirmExit) {
      return {
        action: "close-confirm",
        pause: { from: pause.from, confirmExit: false },
      };
    }
    if (pause.from === "shop") {
      return {
        action: "open-confirm",
        pause: { from: "shop", confirmExit: true },
      };
    }
    return {
      action: "resume",
      targetScreen: pause.from || "play",
      pause: createPauseState(),
    };
  }

  if (PAUSE_SOURCES.has(screen)) {
    return {
      action: "open-pause",
      pause: { from: screen, confirmExit: false },
    };
  }

  return { action: "screen-back", pause };
}

export function transitionOnResume(pause) {
  return {
    action: "resume",
    targetScreen: pause.from === "shop" ? "shop" : "play",
    pause: createPauseState(),
  };
}

export function transitionOnCancelExit(pause) {
  return {
    action: "close-confirm",
    pause: { from: pause.from, confirmExit: false },
  };
}

export function transitionOnConfirmExit() {
  return {
    action: "exit-game",
    pause: createPauseState(),
  };
}
