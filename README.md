# vitality-js

![Vitality watchface on Emery](screenshot.png)

An **Alloy** (watch-side JavaScript, Poco graphics) recreation of Elijah
Kang's **Vitality** watchface (v1.1, 2016) for **Pebble Time 2** (Emery,
200×228). The original was native C for Basalt (144×168); this version is
rewritten against the modern `pebble/health` API (SDK 4.33+ / firmware 4.32+)
with the original's layout scaled to Emery.

## Build & run

```sh
pebble build
pebble install --emulator emery   # emulator
pebble install --phone <ip>       # paired phone / watch
npm test                          # host-side settings unit tests
```

Emulator health/battery can be injected with `pebble emu-steps`,
`emu-distance`, `emu-calories`, `emu-battery`, etc.

## What it draws

- **Header:** big time (Roboto Condensed Bold 76 px) + date (Cuyabra Bold),
  centred on the header colour.
- **Three centred health lines** on the body colour, each independently
  configurable (Steps / Distance / Calories / Sleep / Deep Sleep / Active
  Time); distance follows the metric/imperial preference.
- **Progress bar** with step-goal fill and an average-steps marker.
- **Bluetooth rune and circular battery gauge** drawn with Poco lines; the %
  uses VecTerminus Medium and shows `F` at full charge.

## Settings (Clay)

Same sections as the original: ten colors (1:1 with what's drawn), language,
date format, leading zero, BT-disconnect vibration, the three health slots,
a daily step-goal slider, and a "reset to defaults on save" toggle. The
12/24-hour display follows the watch's own clock preference (`watch.hour12`),
so there is no 12-hour setting. Settings persist in `localStorage`.

## CPU effort

Sampled from the host (`utime`+`stime` of `qemu-pebble` over 180 s windows):
JS ≈ 12.35 CPU-s vs the native-C replica's ≈ 10.18 per 3 minutes. The delta is
the Moddable XS interpreter premium; work per minute is identical (1 redraw +
6 health queries vs C's 5).

## Credit

Original Vitality by Elijah Kang (@zameryth). Cuyabra Bold (c) Néstor Jairo
Delgado Giraldo, SIL OFL 1.1.

## AI assistance

This recreation was generated with the assistance of the **Pi Coding Agent**
(model `qwen4-35b-a3b`, served via Radiance).
