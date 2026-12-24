#include <cmath>
#include "Actions.h"
#include "AirD0.h"
#include <Arduino.h>
#include <WiFi.h>
#include <PubSubClient.h>
#include <DHT.h>
#include <Preferences.h>
#include "secrets.h"

#define ROOT "smartHome/ESP32_01/"
constexpr int LAMP=25, FAN=26, KEY=27, BUZZ=23, LIGHT=34, GAS=35;
DHT dht(4,DHT11);
bool automatic=true, lamp=false, fan=false, dark=false, lightReady=false;
float temp=NAN, humidity=NAN;
int light=0;
AirD0 air;
uint32_t alarmAt=0;
uint32_t pressAt=0, changedAt=0, releasedAt=0;
bool raw=false, pressed=false, held=false, pending=false;
uint32_t beepAt=0, edge=0, durationMs=0;
int repeats=0;
bool sounding=false, level=true;
QueueHandle_t reports, commands;
bool dirty=true;

void startPulse(uint32_t ms,int count){

  durationMs=ms; repeats=count-1; sounding=true;
  beepAt=millis(); edge=micros(); level=false; digitalWrite(BUZZ,LOW);
}
void beep(uint32_t ms,int count=1){
  if(!air.active()) startPulse(ms,count);
}
void buzzerTick(){
  if(air.active() && millis()-alarmAt>=1000){
    alarmAt=millis(); startPulse(250,1);
  }
  if(!sounding){
    if(repeats && millis()-beepAt>=200) beep(durationMs,repeats);
    return;
  }
  if(millis()-beepAt>=durationMs){
    sounding=false; beepAt=millis(); digitalWrite(BUZZ,HIGH);
  } else if(micros()-edge>=250){
    edge=micros(); level=!level; digitalWrite(BUZZ,level);
  }
}
void outputs(){
  digitalWrite(LAMP,lamp); digitalWrite(FAN,fan); dirty=true;
}
void regulate(){
  if(!automatic) return;
  bool old=fan;
  if(temp>=25) fan=true;
  else if(temp<=24) fan=false;
  if(old!=fan) outputs();
}
void applyAction(Action a){
  if(a==AUTO_CMD || a==MANUAL_CMD){
    bool next=a==AUTO_CMD;
    if(next!=automatic){
      automatic=next;
      if(automatic){lamp=dark; regulate();}
      beep(300,automatic?1:2);
    }
  } else if(!automatic){
    if(a==LED_ON || a==LED_OFF) lamp=(a==LED_ON);
    else fan=(a==FAN_ON);
    beep(150);
  }
  outputs();
}
void buttonTick(uint32_t now){
  bool r=digitalRead(KEY)==LOW;
  if(r!=raw){raw=r; changedAt=now;}
  if(now-changedAt>=50 && pressed!=raw){
    pressed=raw;
    if(pressed){pressAt=now; held=false;}
    else if(!held){
      if(pending){
        pending=false;
        if(!automatic) applyAction(fan?FAN_OFF:FAN_ON);
      } else {pending=true; releasedAt=now;}
    }
  }
  if(pressed && !held && now-pressAt>=3000){
    held=true; pending=false;
    applyAction(automatic?MANUAL_CMD:AUTO_CMD);
  }
  if(!pressed && !raw && pending && now-releasedAt>=400){
    pending=false;
    if(automatic) beep(500);
    else applyAction(lamp?LED_OFF:LED_ON);
  }
}
void sampleAnalog(){
  light=analogRead(LIGHT);
  bool old=dark;
  if(!lightReady) dark=light>=650;
  else if(light>=700) dark=true;
  else if(light<=600) dark=false;
  if(automatic && (!lightReady || old!=dark)){
    lamp=dark; outputs();
    if(lightReady) beep(dark?1000:2000);
  }
  lightReady=true;
  // Read digital output as an ADC level, never as a gas concentration.
  int d0=analogRead(GAS);
  bool alarmWasOn=air.active();
  if(air.sample(d0,millis())){
    dirty=true;
    Serial.printf("D0 %s (ADC %d)\n",air.label(),d0);
    if(air.active()){
      alarmAt=millis(); startPulse(250,1);
    } else if(alarmWasOn){
      sounding=false; repeats=0; level=true; digitalWrite(BUZZ,HIGH);
    }
  }
}
const char* tf(bool v){return v?"true":"false";}
void sendReport(){
  Report p={};
  char t[16]="null",h[16]="null";
  if(std::isfinite(temp)) snprintf(t,sizeof(t),"%.1f",temp);
  if(std::isfinite(humidity)) snprintf(h,sizeof(h),"%.1f",humidity);
  int n=snprintf(p.data,sizeof(p.data),
    R"json({"v":1,"deviceId":"ESP32_01","temperature":%s,"humidity":%s,"ldr":%d,"dark":%s,"mq135":null,"mq135Valid":false,"airSensorMode":"DIGITAL","airAlert":%s,"airStatus":"%s","fan":%s,"led":%s,"mode":"%s","uptime":%lu})json",
    t,h,light,tf(dark),tf(air.active()),air.label(),tf(fan),tf(lamp),automatic?"AUTO":"MANUAL",
    (unsigned long)(millis()/1000));
  if(n>0 && n<(int)sizeof(p.data)){
    Serial.println(p.data);
    if(reports) xQueueOverwrite(reports,&p);
  }
  dirty=false;
}
void incoming(char* topic,byte* data,unsigned int len){
  if(strcmp(topic,ROOT "control")) return;
  const char* names[]={"AUTO","MANUAL","LED_ON","LED_OFF","FAN_ON","FAN_OFF"};
  for(int i=0;i<6;i++){
    if(len==strlen(names[i]) && !memcmp(names[i],data,len)){
      Action a=(Action)i;
      xQueueSend(commands,&a,0); return;
    }
  }
}
#include "NetworkV4.h"

void setup(){
  Serial.begin(115200);
  pinMode(BUZZ,OUTPUT); digitalWrite(BUZZ,HIGH);
  pinMode(KEY,INPUT_PULLUP);
  pinMode(LAMP,OUTPUT); pinMode(FAN,OUTPUT); outputs();
  pinMode(LIGHT,INPUT); pinMode(GAS,INPUT);
  analogReadResolution(12); dht.begin();
  reports=xQueueCreate(1,sizeof(Report));
  commands=xQueueCreate(8,sizeof(Action));
  if(!reports || !commands || xTaskCreate(networkTask,"mqtt",8192,NULL,1,NULL)!=pdPASS)
    Serial.println("Network unavailable - local control only");
}
void loop(){
  static uint32_t analogAt=0, dhtAt=0;
  uint32_t now=millis();
  buzzerTick(); buttonTick(now);
  if(now-analogAt>=100){analogAt=now; sampleAnalog();}
  if(now-dhtAt>=2000){
    dhtAt=now; temp=dht.readTemperature(); humidity=dht.readHumidity();
    regulate(); dirty=true;
  }
  Action a;
  if(commands && xQueueReceive(commands,&a,0)==pdTRUE) applyAction(a);
  if(dirty && lightReady) sendReport();
  if(!sounding) delay(1);
}
