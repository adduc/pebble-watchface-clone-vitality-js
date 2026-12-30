// Phone-side settings page (Clay) and reset handling.
//
// The pure logic (defaults + the reset transform) is kept separate from the
// Pebble/Clay wiring so it can be required and unit-tested on the host with
// Node (see test/settings.test.js). The wiring only runs when a Pebble
// runtime is present.
var clayConfig = require("./config");

// name -> value, keyed by messageKey name. Applied (via the index map) to
// the settings object before it is sent, when the reset toggle is on.
var RESET_DEFAULTS = {
  KEY_FG_COLOR: 0x000000,
  KEY_BG_COLOR: 0x0055AA,
  KEY_TIME_COLOR: 0xFFFFFF,
  KEY_DATE_COLOR: 0x00AAFF,
  KEY_TEXT_COLOR: 0xFFFFFF,
  KEY_ICON_COLOR: 0xFFFFFF,
  KEY_GAUGE_COLOR: 0x7FAAD4,
  KEY_PROGRESS_COLOR: 0x0055AA,
  KEY_PROGRESS_BG_COLOR: 0x00AAFF,
  KEY_AVERAGE_COLOR: 0xFFFFFF,
  KEY_LANGUAGE: 0,
  KEY_DATE_FORMAT: 0,
  KEY_LEADING_ZERO: 0,
  KEY_HOUR12: 0,
  KEY_BT_VIBRATE: 0,
  KEY_TOP_INFO: 0,
  KEY_MID_INFO: 1,
  KEY_BOT_INFO: 2,
  KEY_STEP_GOAL: 10000
};

// The page renders its initial fields from the webview's "clay-settings"
// localStorage cache, which holds page-form values (selects as strings,
// toggles as booleans). On reset we rewrite the cache too, so the next
// open of the settings page shows the defaults.
var RESET_PAGE_DEFAULTS = {
  KEY_FG_COLOR: 0x000000,
  KEY_BG_COLOR: 0x0055AA,
  KEY_TIME_COLOR: 0xFFFFFF,
  KEY_DATE_COLOR: 0x00AAFF,
  KEY_TEXT_COLOR: 0xFFFFFF,
  KEY_ICON_COLOR: 0xFFFFFF,
  KEY_GAUGE_COLOR: 0x7FAAD4,
  KEY_PROGRESS_COLOR: 0x0055AA,
  KEY_PROGRESS_BG_COLOR: 0x00AAFF,
  KEY_AVERAGE_COLOR: 0xFFFFFF,
  KEY_LANGUAGE: "0",
  KEY_DATE_FORMAT: "0",
  KEY_LEADING_ZERO: false,
  KEY_HOUR12: false,
  KEY_BT_VIBRATE: false,
  KEY_TOP_INFO: "0",
  KEY_MID_INFO: "1",
  KEY_BOT_INFO: "2",
  KEY_STEP_GOAL: 10000,
  KEY_RESET: false
};

// Pure: overwrite every resettable value in `settings` (keyed by
// message-key index) with its default. `keys` is the name -> index map.
function applyReset(settings, keys) {
  Object.keys(RESET_DEFAULTS).forEach(function(k) {
    settings[keys[k]] = RESET_DEFAULTS[k];
  });
  return settings;
}

// Pure: page-form defaults for the webview cache, plus the reset toggle off.
function resetPageCache() {
  return Object.assign({}, RESET_PAGE_DEFAULTS);
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    RESET_DEFAULTS: RESET_DEFAULTS,
    RESET_PAGE_DEFAULTS: RESET_PAGE_DEFAULTS,
    applyReset: applyReset,
    resetPageCache: resetPageCache
  };
}

// --- Pebble wiring (only when running on a phone / in the pkjs bundle) ---
if (typeof Pebble !== "undefined") {
  var Clay = require("@rebble/clay");
  // name -> message-key index, same map the Clay bundle uses internally;
  // clay.getSettings() returns settings keyed by those indices.
  var messageKeys = require("message_keys");

  var clay = new Clay(clayConfig, null, { autoHandleEvents: false });

  Pebble.addEventListener("showConfiguration", function() {
    Pebble.openURL(clay.generateUrl());
  });

  Pebble.addEventListener("webviewclosed", function(e) {
    if (!e || !e.response) { return; }
    var settings = clay.getSettings(e.response);
    var resetKey = messageKeys.KEY_RESET;
    if (settings[resetKey] === 1 || settings[resetKey] === true) {
      applyReset(settings, messageKeys);
      clay.setSettings(resetPageCache());
    }
    delete settings[resetKey];
    Pebble.sendAppMessage(settings, function() {
      console.log("Sent config data to Pebble");
    }, function(error) {
      console.log("Failed to send config data!");
      console.log(JSON.stringify(error));
    });
  });
}
