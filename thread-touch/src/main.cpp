// Conductive thread test: prints what the thread reads, and says when it is
// touched. Type c in the serial monitor to measure the resting value again.
#include <Arduino.h>

#include "config.h"
#include "thread_sensor.h"
#include "touch_detector.h"

TouchDetector detector;

void calibrate() {
  Serial.println("\nMeasuring the resting value: don't touch the thread...");
  float total = 0;
  uint32_t count = 0;
  for (const uint32_t start = millis(); millis() - start < CALIBRATE_MS; count++) {
    total += readThread();
    delay(10);
  }
  detector = TouchDetector{total / count};
  Serial.printf("Resting value %.1f on GPIO%u. Now touch the thread.\n", detector.resting,
                THREAD_PIN);
  if (detector.resting < 5) {
    Serial.println("WARNING: the reading is nearly zero. Is the thread touching metal or ground?");
  }
}

void setup() {
  Serial.begin(BAUD);
  delay(500);
  calibrate();
}

void loop() {
  if (Serial.read() == 'c') calibrate();

  const float value = readThread();
  detector.update(value);
  Serial.printf("value %6.1f   resting %6.1f   fall %5.1f%%   %s\n", value, detector.resting,
                detector.fall(value) * 100, detector.touched ? "TOUCHED" : "-");
  delay(REPORT_MS);
}
