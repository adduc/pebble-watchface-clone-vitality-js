var Clay = require("@rebble/clay");
var clayConfig = require("./config");
// name -> message-key index, same map the Clay bundle uses internally;
// clay.getSettings() returns settings keyed by those indices.
var messageKeys = require("message_keys");

// Clay renders the settings page and parses the saved response. Event
// handling is taken over manually (autoHandleEvents: false) so the
// "Reset to defaults" toggle can replace every value with the defaults
// before the AppMessage goes out. KEY_RESET is stripped from the message
// so the toggle reads as off next time the page opens and the phone app's
// saved config ends up holding the defaults. No network or location proxy
// is needed: all data (time, health, battery, connection) comes from the
// watch itself.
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

var clay = new Clay(clayConfig, null, { autoHandleEvents: false });

Pebble.addEventListener("showConfiguration", function() {
  Pebble.openURL(clay.generateUrl());
});

Pebble.addEventListener("webviewclosed", function(e) {
  if (!e || !e.response) { return; }
  var settings = clay.getSettings(e.response);
  var resetKey = messageKeys.KEY_RESET;
  if (settings[resetKey] === 1 || settings[resetKey] === true) {
    Object.keys(RESET_DEFAULTS).forEach(function(k) {
      settings[messageKeys[k]] = RESET_DEFAULTS[k];
    });
    clay.setSettings(RESET_PAGE_DEFAULTS);
  }
  delete settings[resetKey];
  Pebble.sendAppMessage(settings, function() {
    console.log("Sent config data to Pebble");
  }, function(error) {
    console.log("Failed to send config data!");
    console.log(JSON.stringify(error));
  });
});