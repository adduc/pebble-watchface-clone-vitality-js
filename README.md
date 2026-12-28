# Vitality (Emery recreation)

A recreation of Elijah Kang's **Vitality** watchface (v1.1, 2016) for the
**Pebble Time 2** — Emery, 200×228, 64-colour e-paper.

The original was a native C watchface for Basalt (Pebble Time / Time Steel,
144×168). This version is rewritten in **Alloy** (JavaScript on the watch,
Poco graphics) against the modern `pebble/health` API, which needs
SDK 4.33+ / firmware 4.32+. It is Emery-only: the layout is the original
scaled by 200/144 horizontally and 228/168 vertically.

## Layout (from the original's screenshots / PBW)

* **Header** (FG colour, default black): big time + date, centred.
  The time uses the original's Roboto Condensed Bold, bundled as a
  custom font at 76 px (55 px on Basalt). Date and health lines use the
  original's Cuyabra Bold, also bundled as custom fonts (24 px date,
  21 px health — 28 px overflowed the 200 px width). Cuyabra Bold is
  (c) N\u00e9stor Jairo Delgado Giraldo,
  licensed under the SIL Open Font License 1.1.
* **Three centred health lines** on the body background (BG colour,
  default dark blue), 30 px pitch, each independently configurable:
  Steps, Distance, Calories, Sleep, Deep Sleep, Active Time.
  Unit formats match the original's (`"8432 st"`, `"6.1 km"`,
  `"312 cal"`, `"7.0 hs"`, `"2.0 hds"`, `"1.6 hrs"`); distance follows
  the user's metric/imperial preference.
* **Progress bar** at the bottom: step-goal fill plus a full-height
  average-steps marker, as in the original. A goal of 0 uses the
  7-day daily average as the target.
* Right-hand Bluetooth rune and battery outline, redrawn with Poco
  lines (the original's were hand-drawn in C). The battery % sits in a
  faint full-circle gauge and uses VecTerminus Medium (14 px), a
  vectorized bitmap mono font, for crisp small-size legibility.

## Settings (Clay)

Same sections as the original: nine colours, language (EN/ES/DE/NL/FR/IT
day/month names), date format, leading zero, BT-disconnect vibration,
the three health slots, and a daily step-goal slider (0–20,000).
12/24-hour follows the watch's own preference, as the original did.
Settings persist in `localStorage` on the watch.

## Building

Requires the Pebble SDK (4.33+, tested with 4.44) and the `pebble` tool:

```sh
pebble build
pebble install --emulator emery        # emulator
pebble install --phone <ip>            # paired phone / watch
```

Emulator health data can be injected with `pebble emu-steps`,
`pebble emu-distance`, `pebble emu-calories`, `pebble emu-sleep`,
`pebble emu-active-time` and `pebble emu-battery`.

## Notes / deliberate differences

* Health comes from `pebble/health` (today's totals + 7-day average
  query), not the old phone-side health sync.
* No heart-rate slot: the original had six health options; the Time 2
  HR sensor is available if a seventh slot is wanted later.
* The original's per-slot Clay value numbering was inconsistent;
  here every slot uses 0=Steps … 5=Active Time, with the same
  default trio (Steps / Distance / Calories).
* Original author: Elijah Kang (@zameryth) — see
  https://apps.repebble.com/vitality_57e0e9e54fac5c5a74000129