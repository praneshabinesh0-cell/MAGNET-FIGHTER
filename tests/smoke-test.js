"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const canvasHandlers = new Map();
const windowHandlers = new Map();
const storage = new Map();
const progressFixture = JSON.stringify({
  unlockedLevels: [1],
  levelScores: {},
  upgradeSelection: { wide: false, orbit: false, recharge: false, blast: false }
});
let linearGradientRequests = 0;
const gradient = { addColorStop() {} };
const context = new Proxy({
  createLinearGradient() { linearGradientRequests += 1; return gradient; },
  createRadialGradient() { return gradient; }
}, {
  get(target, key) {
    if (key in target) return target[key];
    return () => {};
  },
  set(target, key, value) {
    target[key] = value;
    return true;
  }
});
const canvas = {
  width: 960,
  height: 540,
  getContext() { return context; },
  getBoundingClientRect() { return { left: 0, top: 0, width: 960, height: 540 }; },
  addEventListener(name, handler) { canvasHandlers.set(name, handler); }
};

global.window = {
  localStorage: {
    getItem(key) { return storage.get(key) || (key === "magnet-fighter-progress" ? progressFixture : null); },
    setItem(key, value) { storage.set(key, value); }
  },
  addEventListener(name, handler) { windowHandlers.set(name, handler); }
};
global.document = { getElementById() { return canvas; } };
let nextFrame;
global.requestAnimationFrame = (handler) => { nextFrame = handler; };

const script = path.join(__dirname, "..", "script.js");
vm.runInThisContext(fs.readFileSync(script, "utf8"), { filename: script });

function frame(timestamp) {
  assert.equal(typeof nextFrame, "function", "animation frame should be scheduled");
  nextFrame(timestamp);
}

frame(16);
canvasHandlers.get("click")({ clientX: 480, clientY: 400 });
frame(32);
canvasHandlers.get("click")({ clientX: 328, clientY: 207 });
for (let time = 48; time < 800; time += 16) frame(time);

canvasHandlers.get("pointermove")({ clientX: 420, clientY: 250 });
canvasHandlers.get("pointerdown")({ button: 0 });
windowHandlers.get("keydown")({ code: "Space", preventDefault() {} });
windowHandlers.get("keydown")({ code: "KeyE", preventDefault() {} });
for (let time = 816; time < 1100; time += 16) frame(time);
windowHandlers.get("keyup")({ code: "Space" });
windowHandlers.get("pointerup")({ button: 0 });
windowHandlers.get("keydown")({ code: "Escape", preventDefault() {} });
frame(1116);
windowHandlers.get("keydown")({ code: "Escape", preventDefault() {} });
frame(1132);

assert.ok(linearGradientRequests > 0, "the selected smelting level should render its lava hazard");
console.log("Magnet Fighter smoke test passed.");
