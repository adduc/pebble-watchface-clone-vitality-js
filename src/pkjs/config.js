// Clay configuration, mirroring the original Vitality (v1.1) settings page.
// NOTE: the original numbered the Top/Middle/Bottom option values
// differently per slot; here every slot uses the same numbering
// (0 Steps, 1 Distance, 2 Calories, 3 Sleep, 4 Deep Sleep,
// 5 Active Time) with defaults Steps / Distance / Calories.
module.exports = [
  {
    "type": "section",
    "items": [
      {
        "type": "heading",
        "size": 4,
        "defaultValue": "Colors"
      },
      {
        "type": "color",
        "messageKey": "KEY_FG_COLOR",
        "defaultValue": "0x000000",
        "label": "Header background"
      },
      {
        "type": "color",
        "messageKey": "KEY_BG_COLOR",
        "defaultValue": "0x0055AA",
        "label": "Body background"
      },
      {
        "type": "color",
        "messageKey": "KEY_TIME_COLOR",
        "defaultValue": "0xFFFFFF",
        "label": "Time"
      },
      {
        "type": "color",
        "messageKey": "KEY_DATE_COLOR",
        "defaultValue": "0x00AAFF",
        "label": "Date"
      },
      {
        "type": "color",
        "messageKey": "KEY_TEXT_COLOR",
        "defaultValue": "0xFFFFFF",
        "label": "Health text"
      },
      {
        "type": "color",
        "messageKey": "KEY_ICON_COLOR",
        "defaultValue": "0xFFFFFF",
        "label": "Icons & battery"
      },
      {
        "type": "color",
        "messageKey": "KEY_GAUGE_COLOR",
        "defaultValue": "0x7FAAD4",
        "label": "Battery gauge track"
      },
      {
        "type": "color",
        "messageKey": "KEY_PROGRESS_COLOR",
        "defaultValue": "0x0055AA",
        "label": "Progress fill"
      },
      {
        "type": "color",
        "messageKey": "KEY_PROGRESS_BG_COLOR",
        "defaultValue": "0x00AAFF",
        "label": "Progress track"
      },
      {
        "type": "color",
        "messageKey": "KEY_AVERAGE_COLOR",
        "defaultValue": "0xFFFFFF",
        "label": "Average marker"
      }
    ],
    "capabilities": ["COLOR"]
  },
  {
    "type": "section",
    "items": [
      {
        "type": "heading",
        "size": 4,
        "defaultValue": "Main"
      },
      {
        "type": "select",
        "messageKey": "KEY_LANGUAGE",
        "defaultValue": "0",
        "label": "Language",
        "options": [
          { "label": "English", "value": "0" },
          { "label": "Español", "value": "1" },
          { "label": "Deutsch", "value": "2" },
          { "label": "Nederlands", "value": "3" },
          { "label": "Français", "value": "4" },
          { "label": "Italiano", "value": "5" }
        ]
      },
      {
        "type": "select",
        "messageKey": "KEY_DATE_FORMAT",
        "defaultValue": "0",
        "label": "Date Format",
        "options": [
          { "label": "DayName, Month Day", "value": "0" },
          { "label": "DayName, Day Month", "value": "1" }
        ]
      },
      {
        "type": "toggle",
        "messageKey": "KEY_LEADING_ZERO",
        "label": "Show Leading Zero",
        "defaultValue": false
      },
      {
        "type": "toggle",
        "messageKey": "KEY_HOUR12",
        "label": "12-hour time",
        "defaultValue": false
      },
      {
        "type": "toggle",
        "messageKey": "KEY_BT_VIBRATE",
        "label": "BT Disconnect Vibration",
        "defaultValue": false
      }
    ]
  },
  {
    "type": "section",
    "items": [
      {
        "type": "heading",
        "size": 4,
        "defaultValue": "Health"
      },
      {
        "type": "select",
        "messageKey": "KEY_TOP_INFO",
        "defaultValue": "0",
        "label": "Top",
        "options": [
          { "label": "Steps", "value": "0" },
          { "label": "Distance", "value": "1" },
          { "label": "Calories", "value": "2" },
          { "label": "Sleep", "value": "3" },
          { "label": "Deep Sleep", "value": "4" },
          { "label": "Active Time", "value": "5" }
        ]
      },
      {
        "type": "select",
        "messageKey": "KEY_MID_INFO",
        "defaultValue": "1",
        "label": "Middle",
        "options": [
          { "label": "Steps", "value": "0" },
          { "label": "Distance", "value": "1" },
          { "label": "Calories", "value": "2" },
          { "label": "Sleep", "value": "3" },
          { "label": "Deep Sleep", "value": "4" },
          { "label": "Active Time", "value": "5" }
        ]
      },
      {
        "type": "select",
        "messageKey": "KEY_BOT_INFO",
        "defaultValue": "2",
        "label": "Bottom",
        "options": [
          { "label": "Steps", "value": "0" },
          { "label": "Distance", "value": "1" },
          { "label": "Calories", "value": "2" },
          { "label": "Sleep", "value": "3" },
          { "label": "Deep Sleep", "value": "4" },
          { "label": "Active Time", "value": "5" }
        ]
      },
      {
        "type": "slider",
        "messageKey": "KEY_STEP_GOAL",
        "defaultValue": 10000,
        "label": "Daily Step Goal",
        "min": 0,
        "max": 20000,
        "step": 1000,
        "description": "Set to 0 for daily step average."
      }
    ],
    "capabilities": ["HEALTH"]
  },
  {
    "type": "section",
    "items": [
      {
        "type": "heading",
        "size": 4,
        "defaultValue": "Reset"
      },
      {
        "type": "toggle",
        "messageKey": "KEY_RESET",
        "label": "Reset all settings to defaults on save",
        "defaultValue": false
      }
    ]
  },
  {
    "type": "submit",
    "defaultValue": "Save"
  }
];