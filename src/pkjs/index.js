var Clay = require("@rebble/clay");
var clayConfig = require("./config");

// Clay handles showConfiguration / webviewclosed and sends the saved
// settings to the watch as an AppMessage. No network or location proxy
// is needed: all data (time, health, battery, connection) comes from
// the watch itself.
var clay = new Clay(clayConfig);