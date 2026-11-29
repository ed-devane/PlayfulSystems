// The behaviour part: deciding from the readings whether the thread is touched.
#pragma once
#include "config.h"

struct TouchDetector {
  float resting = 0;     // the reading with nobody touching
  bool touched = false;

  // How far the reading has fallen from resting: 0 is none, 1 is all the way.
  float fall(float value) const { return resting > 0 ? 1.0f - value / resting : 0; }

  void update(float value) {
    const float amount = fall(value);
    if (!touched && amount > TOUCH_ON) touched = true;
    else if (touched && amount < TOUCH_OFF) touched = false;
    resting += (value - resting) * (amount < TOUCH_OFF ? DRIFT : DRIFT_HELD);
  }
};
