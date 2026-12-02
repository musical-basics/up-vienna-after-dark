import test from "node:test";
import assert from "node:assert/strict";
import {
  createPauseState,
  transitionOnBack,
  transitionOnResume,
  transitionOnCancelExit,
  transitionOnConfirmExit,
} from "../web/js/pause-flow.js";

test("Shop -> Esc opens Pause from shop, Go on returns to Shop", () => {
  const s0 = createPauseState();
  const s1 = transitionOnBack({ screen: "shop", pause: s0 });
  assert.equal(s1.action, "open-pause");
  assert.deepEqual(s1.pause, { from: "shop", confirmExit: false });

  const s2 = transitionOnResume(s1.pause);
  assert.equal(s2.action, "resume");
  assert.equal(s2.targetScreen, "shop");
  assert.deepEqual(s2.pause, { from: null, confirmExit: false });
});

test("Shop -> Esc (Pause) -> Esc (Exit confirmation) -> Esc/Cancel returns to Pause", () => {
  const s1 = transitionOnBack({ screen: "shop", pause: createPauseState() });
  const s2 = transitionOnBack({ screen: "pause", pause: s1.pause });
  assert.equal(s2.action, "open-confirm");
  assert.deepEqual(s2.pause, { from: "shop", confirmExit: true });

  const s3Esc = transitionOnBack({ screen: "pause", pause: s2.pause });
  assert.equal(s3Esc.action, "close-confirm");
  assert.deepEqual(s3Esc.pause, { from: "shop", confirmExit: false });

  const s3Cancel = transitionOnCancelExit(s2.pause);
  assert.equal(s3Cancel.action, "close-confirm");
  assert.deepEqual(s3Cancel.pause, { from: "shop", confirmExit: false });
});

test("Confirm Exit transitions to exit-game and resets pause state", () => {
  const step = transitionOnConfirmExit();
  assert.equal(step.action, "exit-game");
  assert.deepEqual(step.pause, { from: null, confirmExit: false });
});

test("Gameplay Play -> Esc opens Pause from play -> Esc resumes Play", () => {
  const s1 = transitionOnBack({ screen: "play", pause: createPauseState() });
  assert.equal(s1.action, "open-pause");
  assert.deepEqual(s1.pause, { from: "play", confirmExit: false });

  const s2 = transitionOnBack({ screen: "pause", pause: s1.pause });
  assert.equal(s2.action, "resume");
  assert.equal(s2.targetScreen, "play");
  assert.deepEqual(s2.pause, { from: null, confirmExit: false });
});

test("Other screens delegate Esc to screen-back", () => {
  for (const screen of ["map", "wizards", "result", "recruit", "teach"]) {
    const res = transitionOnBack({ screen, pause: createPauseState() });
    assert.equal(res.action, "screen-back");
  }
});
