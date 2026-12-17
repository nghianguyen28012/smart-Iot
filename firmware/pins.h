#ifndef SMART_RACK_PINS_H
#define SMART_RACK_PINS_H

// Dong bo theo phan cung thuc te & docs/bom-spec.md
#define PIN_DHT22       4   // DATA - Digital
#define PIN_MQ135_AO    34  // AO - ADC (Cam bien khong khi/CO2 MQ-135)
#define PIN_LDR_AO      35  // AO - ADC (Dung khi cam LDR module)

#define PIN_RELAY_1     26  // IN1 - Digital Output (Quat 12V)
#define PIN_RELAY_2     25  // IN2 - Digital Output (Den 12V)
#define PIN_BUZZER      18  // Signal - Digital Output (Active Buzzer)
#define PIN_BUTTON      19  // Signal - Digital Input (Push Button)

// I2C Bus (OLED SSD1306 & tuy chon cam bien anh sang BH1750)
#define PIN_I2C_SDA     21  // SDA
#define PIN_I2C_SCL     22  // SCL

#endif
