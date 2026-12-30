// Host-side unit tests for the pure phone-side settings logic.
// Run with: node test/settings.test.js   (no dependencies, no watch)
"use strict";
var assert = require("assert");
var idx = require("../src/pkjs/index.js");
var config = require("../src/pkjs/config.js");
var pkg = require("../package.json");

// Collect every config item, flattened from its sections.
var items = [];
config.forEach(function(section) {
  (section.items || []).forEach(function(it) { items.push(it); });
});
var byKey = {};
items.forEach(function(it) { if (it.messageKey) byKey[it.messageKey] = it; });

// name -> message-key index map, same order as package.json.
var keys = {};
pkg.pebble.messageKeys.forEach(function(k, i) { keys[k] = 10000 + i; });

// 1. Every config messageKey (plus the reset toggle) is declared in
//    package.json, so the name->index map resolves.
Object.keys(byKey).forEach(function(k) {
  assert.ok(keys[k] !== undefined, "messageKeys missing " + k);
});
assert.ok(keys.KEY_RESET !== undefined, "messageKeys missing KEY_RESET");

// 2. Every color default in the page matches RESET_DEFAULTS.
Object.keys(byKey).forEach(function(k) {
  var it = byKey[k];
  if (it.type !== "color") return;
  assert.strictEqual(
    idx.RESET_DEFAULTS[k], parseInt(it.defaultValue, 16),
    "RESET_DEFAULTS color mismatch for " + k);
});

// 3. RESET_DEFAULTS covers every resettable key (all but the toggle itself).
Object.keys(byKey).forEach(function(k) {
  if (k === "KEY_RESET") return;
  assert.ok(idx.RESET_DEFAULTS[k] !== undefined,
    "RESET_DEFAULTS missing " + k);
});

// 4. Page-form cache: colors as ints, selects as strings, toggles as bools.
Object.keys(idx.RESET_PAGE_DEFAULTS).forEach(function(k) {
  var v = idx.RESET_PAGE_DEFAULTS[k];
  var it = byKey[k];
  if (!it) return;
  if (it.type === "color") {
    assert.strictEqual(typeof v, "number", k + " should be int on page");
  } else if (it.type === "select") {
    assert.strictEqual(typeof v, "string", k + " should be string on page");
  } else if (it.type === "toggle") {
    assert.strictEqual(typeof v, "boolean", k + " should be bool on page");
  }
});
assert.strictEqual(idx.RESET_PAGE_DEFAULTS.KEY_RESET, false);

// 5. applyReset overwrites a dirty payload with defaults (keyed by index).
var dirty = {};
Object.keys(keys).forEach(function(k) { dirty[keys[k]] = -1; });
idx.applyReset(dirty, keys);
Object.keys(idx.RESET_DEFAULTS).forEach(function(k) {
  assert.strictEqual(dirty[keys[k]], idx.RESET_DEFAULTS[k],
    "applyReset did not reset " + k);
});

// 6. resetPageCache returns a fresh copy (mutating it must not leak).
var cache = idx.resetPageCache();
cache.KEY_FG_COLOR = 0x123456;
assert.strictEqual(idx.RESET_PAGE_DEFAULTS.KEY_FG_COLOR, 0x000000);

console.log("settings tests passed");
