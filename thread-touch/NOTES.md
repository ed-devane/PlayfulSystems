# Thread touch test: notes

First test of **conductive thread** as a touch sensor, with a view to adding it to
the Playful Systems installation. Started 29 Nov 2026.

## Hardware

| Part | Detail |
|---|---|
| Board | ESP32 DevKit V1 (`esp32doit-devkit-v1`), USB chip CH9102, on COM68 |
| Sensor | Conductive thread wrapped a few times round the **D4** header pin |

D4 is GPIO4, which can sense touch (channel T0).

The thread started on **D2**, which read **0** (29 Nov 2026) while empty pins D4,
D13, D15 and D27 read about 2000 to 2400. The board's blue LED shares D2, which is
the likely cause.

Arduino core 4.0.0 has a bug that turns touch sensing off on this chip. The extra
lines in `platformio.ini` and the file in `compat/` work round it.

## Result (29 Nov 2026): it works

| Thread on D4 | Reading |
|---|---|
| Not touched | About 1120 to 1190 |
| Touched | About 200 to 500, a fall of up to 82% |

Some moments read in between (around 800, a fall of about 28%), possibly a light or
near touch. With nothing on D4 it read about 1960.

## Playing notes

The Tilt Together laptop page turns the fall into notes: press **T** there (see
`docs/tilt-together/NOTES.md`). It reads the same lines the serial monitor shows, so
**keep their format**, and close the monitor first. Readings are now sent about every
30 ms. The resting value only follows slow changes while the fall is under 10%, so a
light touch isn't gradually forgotten.

## Use

From this folder, on this laptop:

```
& "$env:USERPROFILE\.platformio\penv\Scripts\pio.exe" run -t upload --upload-port COM68
& "$env:USERPROFILE\.platformio\penv\Scripts\pio.exe" device monitor --port COM68
```

Close the monitor (Ctrl+C) before uploading again. Leave the thread alone for the
first second or two after the board starts, while it measures the resting value.
Type `c` to measure it again.

Each line shows the reading, the resting value, how far it has fallen, and
`TOUCHED`. **Touching makes the number fall.** Settings are in `include/config.h`.

## Files

```
include/config.h          pin and thresholds
include/thread_sensor.h   reading the pin (hardware)
include/touch_detector.h  deciding whether it is touched (behaviour)
src/main.cpp              start-up and the serial output
```
