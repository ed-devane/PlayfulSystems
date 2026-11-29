// The hardware part: reading the thread.
#pragma once
#include "config.h"

// The ESP32's built-in touch sensing. The number falls when the thread is touched.
inline float readThread() {
  uint32_t total = 0;
  for (uint8_t i = 0; i < SAMPLES; i++) total += touchRead(THREAD_PIN);
  return static_cast<float>(total) / SAMPLES;
}
