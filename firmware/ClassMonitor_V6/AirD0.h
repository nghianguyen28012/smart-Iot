#pragma once
#include <stdint.h>
// D0 through 10k/10k. An open wire may mimic LOW. Demo only.
struct AirD0 {
  enum Phase {UNKNOWN, HIGH_D0, WAIT_LOW, ALARM};
  Phase phase=UNKNOWN;
  uint32_t since=0, last=0;
  bool active() const {return phase==ALARM;}
  const char* label() const {
    switch(phase){
      case HIGH_D0: return "HIGH";
      case WAIT_LOW: return "PENDING";
      case ALARM: return "ALERT";
      default: return "UNKNOWN";
    }
  }
  bool sample(int rawAdc, uint32_t now){
    Phase before=phase;
    if(rawAdc>=1200 && rawAdc<=3600) phase=HIGH_D0;
    else if(rawAdc>=0 && rawAdc<=400){
      if((phase!=WAIT_LOW && phase!=ALARM) || now-last>500){
        since=now;
        phase=WAIT_LOW;
      }
      if(now-since>=5000) phase=ALARM;
    } else phase=UNKNOWN;
    last=now;
    return before!=phase;
  }
};
