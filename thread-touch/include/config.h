// All the settings in one place.
#pragma once
#include <Arduino.h>

// Conductive thread on the pin marked "D4", which is GPIO4 (touch channel T0).
// Not D2: the board's blue LED shares that pin, and it read zero in testing.
constexpr uint8_t THREAD_PIN = 4;

constexpr uint32_t BAUD = 115200;
constexpr uint32_t REPORT_MS = 30;      // time between readings sent over USB
constexpr uint8_t SAMPLES = 8;          // readings averaged into one
constexpr uint32_t CALIBRATE_MS = 1500; // don't touch the thread during this

// A touch makes the reading fall. These are fractions of the resting value.
constexpr float TOUCH_ON = 0.25f;       // touched when it falls this far
constexpr float TOUCH_OFF = 0.15f;      // released when it recovers to within this
constexpr float DRIFT = 0.003f;         // how fast the resting value follows slow changes
constexpr float DRIFT_BELOW = 0.10f;    // but only while the fall is smaller than this, so
                                        // a light touch isn't gradually forgotten
