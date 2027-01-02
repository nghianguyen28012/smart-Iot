#pragma once
#include <stdint.h>

// PIR detects motion. A software hold estimates room occupancy after the last HIGH.
struct PresenceV6 {
  static constexpr uint32_t WARMUP_MS = 60000UL;
  static constexpr uint32_t HOLD_MS = 180000UL;
  static constexpr uint32_t MANUAL_OVERRIDE_MS = 300000UL;

  bool ready = false, motion = false, occupied = false;
  uint32_t bootAt = 0, lastMotion = 0;

  void begin(uint32_t now) {
    bootAt = now;
    lastMotion = now;
    ready = motion = occupied = false;
  }

  bool sample(uint32_t now, bool high) {
    bool wasReady = ready, wasMotion = motion, wasOccupied = occupied;
    motion = high;
    if (!ready && now - bootAt >= WARMUP_MS) ready = true;
    if (ready) {
      if (high) { lastMotion = now; occupied = true; }
      else if (occupied && now - lastMotion >= HOLD_MS) occupied = false;
    }
    return ready != wasReady || motion != wasMotion || occupied != wasOccupied;
  }

  static uint32_t secondsLeft(uint32_t now, uint32_t since, uint32_t interval) {
    const uint32_t elapsed = now - since;
    return elapsed >= interval ? 0 : (interval - elapsed + 999UL) / 1000UL;
  }

  uint32_t remainingSec(uint32_t now) const {
    return occupied ? secondsLeft(now, lastMotion, HOLD_MS) : 0;
  }
};
