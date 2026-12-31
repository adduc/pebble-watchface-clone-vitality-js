import Poco from "commodetto/Poco";
import parseBMF from "commodetto/parseBMF";
import parseRLE from "commodetto/parseRLE";
import Health from "pebble/health";
import Battery from "embedded:sensor/Battery";
import Message from "pebble/message";
import Vibes from "pebble/vibes";

// Vitality, recreated for Pebble Time 2 (Emery, 200x228).
// Layout is the original 144x168 Basalt design scaled by
// 200/144 horizontally and 228/168 vertically:
//   black (FG) header with big time + date, then three centred
//   health lines on the body background, then a full-width
//   step-goal progress bar at the bottom.

const render = new Poco(screen);

// --- Layout (200x228) -------------------------------------------------------
const HEADER_H = 105;          // 77 * 228/168
const TIME_Y = -5;             // up 3px more for a balanced 12/11/12 header rhythm
const DATE_Y = 79;             // 58 * 228/168, down 2px to widen the gap
const HEALTH_FIRST_Y = 116;    // 86 * 228/168, raised for the 24px health font
const HEALTH_PITCH = 30;       // 22 * 228/168
const BAR_Y = 206;             // 152 * 228/168
const BAR_H = 22;              // 228 - 206
const BAR_BORDER = 3;          // 2 * 228/168

// Built-in Poco fonts only exist at fixed sizes, so the big time uses
// the original's Roboto Condensed Bold as a custom font (55px on
// Basalt -> 76px on Emery). Date/health keep built-in Gothic-Bold.
function getFont(name, size) {
    const font = parseBMF(new Resource(`${name}-${size}.fnt`));
    font.bitmap = parseRLE(new Resource(`${name}-${size}-alpha.bm4`));
    return font;
}
const timeFont = getFont("RobotoCondensed-Bold", 76);
// Date at 20px so the longest weekday+month fits the 200px line; health stays 24.
const dateFont = getFont("Cuyabra-Bold", 20);
const healthFont = getFont("Cuyabra-Bold", 24);

// --- Settings ---------------------------------------------------------------
const DEFAULT_SETTINGS = {
    language: 0,        // 0 EN, 1 ES, 2 DE, 3 NL, 4 FR, 5 IT
    dateFormat: 0,      // 0 "DayName, Month Day", 1 "DayName, Day Month"
    leadingZero: false,
    btVibrate: false,
    topInfo: 0,         // 0 Steps, 1 Distance, 2 Calories,
    midInfo: 1,         // 3 Sleep, 4 Deep Sleep, 5 Active Time
    botInfo: 2,
    stepGoal: 10000,    // 0 = use 7-day daily average as the target
    fgColor: { r: 0x00, g: 0x00, b: 0x00 },
    bgColor: { r: 0x00, g: 0x55, b: 0xaa },
    timeColor: { r: 0xff, g: 0xff, b: 0xff },
    dateColor: { r: 0x00, g: 0xaa, b: 0xff },
    textColor: { r: 0xff, g: 0xff, b: 0xff },
    iconColor: { r: 0xff, g: 0xff, b: 0xff },
    progressColor: { r: 0x00, g: 0x55, b: 0xaa },
    progressBgColor: { r: 0x00, g: 0xaa, b: 0xff },
    averageColor: { r: 0xff, g: 0xff, b: 0xff }
};

function loadSettings() {
    const stored = localStorage.getItem("settings");
    if (stored) {
        try {
            return { ...DEFAULT_SETTINGS, ...JSON.parse(stored) };
        } catch (e) {
            console.log("Failed to parse settings");
        }
    }
    return { ...DEFAULT_SETTINGS };
}

function saveSettings() {
    localStorage.setItem("settings", JSON.stringify(settings));
}

let settings = loadSettings();

let fgColor, bgColor, timeColor, dateColor, textColor, iconColor;
let progressColor, progressBgColor, averageColor;

function updateColors() {
    const c = (v) => render.makeColor(v.r, v.g, v.b);
    fgColor = c(settings.fgColor);
    bgColor = c(settings.bgColor);
    timeColor = c(settings.timeColor);
    dateColor = c(settings.dateColor);
    textColor = c(settings.textColor);
    iconColor = c(settings.iconColor);
    progressColor = c(settings.progressColor);
    progressBgColor = c(settings.progressBgColor);
    averageColor = c(settings.averageColor);
}
updateColors();

// Instrumentation counters for battery-effort baselining (logged each redraw).
const counters = { draws: 0, queries: 0, samples: 0 };

// --- Localised day / month names (from the original) ------------------------
const LANGUAGES = [
    { days: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
      months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] },
    { days: ["Domingo", "Lunes", "Martes", "Miercoles", "Jueves", "Viernes", "Sabado"],
      months: ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"] },
    { days: ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"],
      months: ["Jan", "Feb", "Mar", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"] },
    { days: ["Zondag", "Maandag", "Dinsdag", "Woensdag", "Donderdag", "Vrijdag", "Zaterdag"],
      months: ["Jan", "Feb", "Maa", "Apr", "Mei", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dec"] },
    { days: ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"],
      months: ["Jan", "Fev", "Mar", "Avr", "Mai", "Juin", "Juil", "Aou", "Sep", "Oct", "Nov", "Dec"] },
    { days: ["Domenica", "Lunedi", "Martedi", "Mercoledi", "Giovedi", "Venerdi", "Sabato"],
      months: ["Gen", "Feb", "Mar", "Apr", "Mag", "Giu", "Lug", "Ago", "Set", "Ott", "Nov", "Dic"] }
];

// --- Health -----------------------------------------------------------------
// On real hardware Health.metric.get() returns 0, and a start-of-day window
// returns 0 for steps, while a rolling 24h query returns the true value —
// so every metric is read as a rolling 24h sum via query().
function metric(name) {
    counters.queries++;
    try {
        const end = Date.now();
        const start = end - 24 * 3600 * 1000;
        const v = Health.metric.query({
            metric: name, start, end, aggregation: "sum", scope: "daily"
        });
        return (typeof v === "number" && isFinite(v)) ? v : 0;
    } catch (e) {
        return 0;
    }
}

function averageSteps() {
    counters.queries++;
    try {
        const WEEK = 7 * 24 * 60 * 60 * 1000;
        const v = Health.metric.query({
            metric: "step count",
            start: Date.now() - WEEK,
            end: Date.now(),
            aggregation: "average",
            scope: "daily"
        });
        return (typeof v === "number" && isFinite(v)) ? Math.round(v) : 0;
    } catch (e) {
        return 0;
    }
}

function hours1(seconds) {
    return (seconds / 3600).toFixed(1);
}

function formatHealth(kind) {
    switch (kind) {
        case 0: // Steps
            return `${Math.round(metric("step count"))} st`;
        case 1: { // Distance
            const metres = metric("walked distance");
            let system = "imperial";
            try {
                system = Health.displayMeasurementSystem("walked distance") || "imperial";
            } catch (e) { /* keep fallback */ }
            if (system === "metric") {
                return metres < 1000 ? `${Math.round(metres)} m`
                                     : `${(metres / 1000).toFixed(1)} km`;
            }
            const feet = metres * 3.28084;
            return feet < 5280 ? `${Math.round(feet)} ft`
                               : `${(metres / 1609.34).toFixed(1)} mi`;
        }
        case 2: // Calories (resting + active, as the original showed one total)
            return `${Math.round(metric("resting calories") + metric("active calories"))} cal`;
        case 3: // Sleep
            return `${hours1(metric("sleep seconds"))} hs`;
        case 4: // Deep (restful) sleep
            return `${hours1(metric("sleep restful seconds"))} hds`;
        case 5: // Active time
            return `${hours1(metric("active seconds"))} hrs`;
        default:
            return "";
    }
}

// --- Battery / connection ---------------------------------------------------
let batteryPercent = 100;
const battery = new Battery({
    onSample() {
        counters.samples++;
        batteryPercent = this.sample().percent;
        drawScreen();
    }
});
try { batteryPercent = battery.sample().percent; } catch (e) { /* emulator */ }

let isConnected = true;
function checkConnection() {
    const was = isConnected;
    isConnected = watch.connected.app;
    if (!isConnected && was && settings.btVibrate) {
        Vibes.doublePulse();
    }
    drawScreen();
}
watch.addEventListener("connected", checkConnection);
isConnected = watch.connected.app;

// --- Drawing ----------------------------------------------------------------
let lastDate = new Date();

function drawCentered(str, font, color, y) {
    const w = render.getTextWidth(str, font);
    render.drawText(str, font, color, (render.width - w) / 2, y);
}

// Bluetooth rune, redrawn with Poco lines (original was hand-drawn in C).
// Structure decoded from the original 11x18 bitmap: a vertical stem, two
// triangular flags on the right (stem-end -> tip -> mid), and two arms on
// the left meeting at mid-height. NOT four diagonals through the centre,
// which is what made it read as an asterisk.
// Every diagonal is exactly 45 degrees (dx == dy) so it rasterises as solid
// pixels instead of faint anti-aliased ones.
function drawBtIcon(cx, cy) {
    const t = 2;
    if (isConnected) {
        // Stem.
        render.drawLine(cx, cy - 12, cx, cy + 12, iconColor, t);
        // Upper-right flag: top of stem -> tip -> centre (45 deg).
        render.drawLine(cx, cy - 12, cx + 6, cy - 6, iconColor, t);
        render.drawLine(cx + 6, cy - 6, cx, cy, iconColor, t);
        // Lower-right flag: centre -> tip -> bottom of stem (45 deg).
        render.drawLine(cx, cy, cx + 6, cy + 6, iconColor, t);
        render.drawLine(cx + 6, cy + 6, cx, cy + 12, iconColor, t);
        // Left arms: tips -> centre (45 deg).
        render.drawLine(cx - 7, cy - 7, cx, cy, iconColor, t);
        render.drawLine(cx, cy, cx - 7, cy + 7, iconColor, t);
    } else {
        render.drawLine(cx - 7, cy - 8, cx + 7, cy + 8, iconColor, t);
        render.drawLine(cx + 7, cy - 8, cx - 7, cy + 8, iconColor, t);
    }
}

// Circular battery gauge with the percentage inside, as in the original.
// The ring is drawn as an arc spanning batteryPercent of the circle;
// Poco's drawCircle fills a disc sector, so the ring is made by painting
// a body-coloured sector inside the outer one.
// Bundled VecTerminus (built-in render.Font errors at draw time in this
// SDK, so it can't substitute here). The Alloy heap is at its ceiling, so
// keep this to digits only.
const batteryFont = getFont("VecTerminus14-Medium", 14);
function drawBatteryIcon(cx, cy) {
    // Faint full-circle track behind the arc so the gauge reads as a
    // complete circle and the centred number looks symmetric.
    const track = render.makeColor(
        (settings.iconColor.r + settings.bgColor.r) >> 1,
        (settings.iconColor.g + settings.bgColor.g) >> 1,
        (settings.iconColor.b + settings.bgColor.b) >> 1);
    render.drawCircle(track, cx, cy, 13, 0, 360);
    render.drawCircle(bgColor, cx, cy, 11, 0, 360);
    const sweep = Math.round(360 * batteryPercent / 100);
    if (sweep > 0) {
        render.drawCircle(iconColor, cx, cy, 13, 0, sweep);
        render.drawCircle(bgColor, cx, cy, 11, 0, sweep);
    }
    // Full battery shows "F" (one glyph) instead of "100", whose width at
    // 14px would overhang the 22px gauge circle.
    const str = batteryPercent >= 100 ? "F"
                                      : String(Math.round(batteryPercent));
    const w = render.getTextWidth(str, batteryFont);
    render.drawText(str, batteryFont, iconColor, cx - w / 2, cy - 7);
}

function drawProgressBar(steps, average) {
    render.fillRectangle(progressBgColor, 0, BAR_Y, render.width, BAR_H);
    const target = settings.stepGoal > 0 ? settings.stepGoal
                 : (average > 0 ? average : 10000);
    const innerH = BAR_H - 2 * BAR_BORDER;
    const fillW = Math.round(Math.min(1, steps / target) * render.width);
    if (fillW > 0) {
        render.fillRectangle(progressColor, 0, BAR_Y + BAR_BORDER, fillW, innerH);
    }
    // Average-steps marker: full-height tick, as in the original.
    const markerX = Math.round(Math.min(1, average / target) * render.width);
    render.fillRectangle(averageColor, Math.max(0, markerX - 2), BAR_Y, 4, BAR_H);
}

function drawScreen(event) {
    counters.draws++;
    console.log(`VITALITY t=${Date.now()} draws=${counters.draws} queries=${counters.queries} samples=${counters.samples}`);
    const now = event?.date ?? lastDate;
    if (event?.date) lastDate = event.date;

    const steps = Math.round(metric("step count"));
    const average = averageSteps();

    render.begin();
    // Body first, then the header block on top of it.
    render.fillRectangle(bgColor, 0, 0, render.width, render.height);
    render.fillRectangle(fgColor, 0, 0, render.width, HEADER_H);

    // Time: follow the watch's 12/24h preference, as the original did.
    // There is no watchface setting for this; watch.hour12 is read on
    // every draw, so a preference change takes effect on the next minute.
    let hours = now.getHours();
    if (watch.hour12) hours = hours % 12 || 12;
    const hourStr = settings.leadingZero ? String(hours).padStart(2, "0")
                                         : String(hours);
    drawCentered(`${hourStr}:${String(now.getMinutes()).padStart(2, "0")}`,
                 timeFont, timeColor, TIME_Y);

    // Date.
    const lang = LANGUAGES[settings.language] || LANGUAGES[0];
    const dateStr = settings.dateFormat === 1
        ? `${lang.days[now.getDay()]}, ${now.getDate()} ${lang.months[now.getMonth()]}`
        : `${lang.days[now.getDay()]}, ${lang.months[now.getMonth()]} ${now.getDate()}`;
    drawCentered(dateStr, dateFont, dateColor, DATE_Y);

    // Three configurable health lines, centred (as in the original).
    drawCentered(formatHealth(settings.topInfo), healthFont, textColor, HEALTH_FIRST_Y);
    drawCentered(formatHealth(settings.midInfo), healthFont, textColor, HEALTH_FIRST_Y + HEALTH_PITCH);
    drawCentered(formatHealth(settings.botInfo), healthFont, textColor, HEALTH_FIRST_Y + 2 * HEALTH_PITCH);

    // Icons sit inset from the outer text lines, as in the original
    // (BT centre 99.5, battery 129.5 on Basalt -> 135 / 176 on Emery).
    drawBtIcon(176, 135);
    drawBatteryIcon(176, 176);

    drawProgressBar(steps, average);
    render.end();
}

watch.addEventListener("minutechange", drawScreen);
watch.addEventListener("health", (what) => {
    // Movement/sleep/metric changes only need a redraw; the values are
    // re-read from Health on every draw.
    if (what === "movement" || what === "sleep" || what === "significant") {
        drawScreen();
    }
});
checkConnection();

// --- Clay settings ----------------------------------------------------------
const MESSAGE_KEYS = [
    "KEY_LANGUAGE", "KEY_DATE_FORMAT", "KEY_LEADING_ZERO", "KEY_HOUR12", "KEY_BT_VIBRATE",
    "KEY_TOP_INFO", "KEY_MID_INFO", "KEY_BOT_INFO", "KEY_STEP_GOAL",
    "KEY_FG_COLOR", "KEY_BG_COLOR", "KEY_TIME_COLOR", "KEY_DATE_COLOR",
    "KEY_TEXT_COLOR", "KEY_ICON_COLOR", "KEY_PROGRESS_COLOR",
    "KEY_PROGRESS_BG_COLOR", "KEY_AVERAGE_COLOR"
];

function colorFromInt(v) {
    return { r: (v >> 16) & 0xff, g: (v >> 8) & 0xff, b: v & 0xff };
}

new Message({
    keys: MESSAGE_KEYS,
    onReadable() {
        const msg = this.read();
        const v = (k) => msg.get(k);
        // Clay serialises select values as strings; coerce the numeric
        // fields so strict comparisons and switches keep working.
        if (v("KEY_LANGUAGE") !== undefined) settings.language = Number(v("KEY_LANGUAGE"));
        if (v("KEY_DATE_FORMAT") !== undefined) settings.dateFormat = Number(v("KEY_DATE_FORMAT"));
        if (v("KEY_LEADING_ZERO") !== undefined) settings.leadingZero = v("KEY_LEADING_ZERO") === 1;
        // KEY_HOUR12 is deliberately unhandled: 12/24h follows watch.hour12.
        // The key stays in MESSAGE_KEYS / package.json so the indices of
        // the keys after it do not shift.
        if (v("KEY_BT_VIBRATE") !== undefined) settings.btVibrate = v("KEY_BT_VIBRATE") === 1;
        if (v("KEY_TOP_INFO") !== undefined) settings.topInfo = Number(v("KEY_TOP_INFO"));
        if (v("KEY_MID_INFO") !== undefined) settings.midInfo = Number(v("KEY_MID_INFO"));
        if (v("KEY_BOT_INFO") !== undefined) settings.botInfo = Number(v("KEY_BOT_INFO"));
        if (v("KEY_STEP_GOAL") !== undefined) settings.stepGoal = v("KEY_STEP_GOAL");
        if (v("KEY_FG_COLOR") !== undefined) settings.fgColor = colorFromInt(v("KEY_FG_COLOR"));
        if (v("KEY_BG_COLOR") !== undefined) settings.bgColor = colorFromInt(v("KEY_BG_COLOR"));
        if (v("KEY_TIME_COLOR") !== undefined) settings.timeColor = colorFromInt(v("KEY_TIME_COLOR"));
        if (v("KEY_DATE_COLOR") !== undefined) settings.dateColor = colorFromInt(v("KEY_DATE_COLOR"));
        if (v("KEY_TEXT_COLOR") !== undefined) settings.textColor = colorFromInt(v("KEY_TEXT_COLOR"));
        if (v("KEY_ICON_COLOR") !== undefined) settings.iconColor = colorFromInt(v("KEY_ICON_COLOR"));
        if (v("KEY_PROGRESS_COLOR") !== undefined) settings.progressColor = colorFromInt(v("KEY_PROGRESS_COLOR"));
        if (v("KEY_PROGRESS_BG_COLOR") !== undefined) settings.progressBgColor = colorFromInt(v("KEY_PROGRESS_BG_COLOR"));
        if (v("KEY_AVERAGE_COLOR") !== undefined) settings.averageColor = colorFromInt(v("KEY_AVERAGE_COLOR"));
        saveSettings();
        updateColors();
        drawScreen();
    }
});