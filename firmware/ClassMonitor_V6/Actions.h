#pragma once
enum Action {AUTO_CMD, MANUAL_CMD, LED_ON, LED_OFF, FAN_ON, FAN_OFF};
struct Report { char data[480]; };
