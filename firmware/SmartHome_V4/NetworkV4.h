#pragma once
// Only networkTask touches the socket, flash settings and serial input.
namespace V4 {
struct Retry {
  bool wasUp=false, resting=false;
  uint32_t since=0;
  enum Op {WAIT, START, STOP, READY, UP};
  Op tick(uint32_t now,bool online){
    if(online){
      bool first=!wasUp; wasUp=true; resting=false;
      return first?UP:READY;
    }
    if(wasUp || (!resting && now-since>=20000)){
      wasUp=false; resting=true; since=now; return STOP;
    }
    if(resting && now-since>=5000){
      resting=false; since=now; return START;
    }
    return WAIT;
  }
};
bool privateIP(const char *s,IPAddress& ip){
  if(!ip.fromString(s) || ip.toString()!=String(s)) return false;
  return ip[0]==10 || (ip[0]==192 && ip[1]==168) ||
    (ip[0]==172 && ip[1]>=16 && ip[1]<=31);
}
bool serialConfig(IPAddress& broker,Preferences& prefs,bool storage){
  static char line[40];
  static size_t n=0;
  static bool overflow=false;
  for(int k=0;k<64 && Serial.available();k++){
    char c=Serial.read();
    if(c!='\r' && c!='\n'){
      if(n+1<sizeof(line)) line[n++]=c; else overflow=true;
      continue;
    }
    if(!n) continue;
    line[n]=0; n=0;
    if(overflow){overflow=false; Serial.println("Line too long"); continue;}
    if(!strcmp(line,"SHOW")){
      Serial.print("Broker: "); Serial.println(broker); continue;
    }
    IPAddress next;
    bool reset=!strcmp(line,"RESETIP");
    if(!reset && strncmp(line,"IP ",3)){Serial.println("Use SHOW, IP x.x.x.x or RESETIP"); continue;}
    if(!privateIP(reset?MQTT_HOST:line+3,next)){
      Serial.println("Invalid private IPv4"); continue;
    }
    bool saved=false;
    if(storage){
      if(reset) saved=!prefs.isKey("ip") || prefs.remove("ip");
      else saved=prefs.putString("ip",next.toString())>0;
    }
    Serial.print(saved?"Saved broker: ":"RAM only: "); Serial.println(next);
    if(next!=broker){broker=next; return true;}
  }
  return false;
}
}
void networkTask(void*){
  Preferences prefs;
  bool storage=prefs.begin("gam-v3",false);
  IPAddress broker;
  String host=storage?prefs.getString("ip",MQTT_HOST):String(MQTT_HOST);
  if(!V4::privateIP(host.c_str(),broker)) broker.fromString(MQTT_HOST);
  Serial.print("V4 broker: "); Serial.println(broker);
  WiFiClient tcp;
  PubSubClient mqtt(tcp);
  mqtt.setServer(broker,1884);
  mqtt.setCallback(incoming);
  mqtt.setSocketTimeout(3);
  mqtt.setKeepAlive(15);
  if(!mqtt.setBufferSize(768)){Serial.println("MQTT buffer error");vTaskDelete(NULL);return;}
  WiFi.mode(WIFI_STA);
  // The timer below owns retries. Log-only callback, no connect from callback.
  WiFi.setAutoReconnect(false);
  WiFi.onEvent([](WiFiEvent_t, WiFiEventInfo_t info){
    Serial.printf("WiFi disconnect reason: %u\n",(unsigned)info.wifi_sta_disconnected.reason);
  }, ARDUINO_EVENT_WIFI_STA_DISCONNECTED);
  V4::Retry retry;
  WiFi.begin(WIFI_NAME,WIFI_PASS);
  retry.since=millis();
  uint32_t tried=0;
  bool immediate=true;
  for(;;){
    vTaskDelay(pdMS_TO_TICKS(20));
    if(V4::serialConfig(broker,prefs,storage)){
      if(mqtt.connected()) mqtt.publish(ROOT "status","offline",true);
      tcp.stop(); mqtt.setServer(broker,1884); immediate=true;
    }
    switch(retry.tick(millis(),WiFi.status()==WL_CONNECTED && WiFi.localIP()[0]!=0)){
      case V4::Retry::STOP:
        tcp.stop(); WiFi.disconnect(false,false);
        Serial.println("WiFi down - local control active"); continue;
      case V4::Retry::START:
        Serial.println("WiFi retry"); WiFi.begin(WIFI_NAME,WIFI_PASS); continue;
      case V4::Retry::WAIT: continue;
      case V4::Retry::UP:
        Serial.print("WiFi IP: "); Serial.println(WiFi.localIP());
        immediate=true; break;
      case V4::Retry::READY: break;
    }
    if(!mqtt.connected()){
      if(!immediate && millis()-tried<4000) continue;
      immediate=false;
      if(!mqtt.connect("ESP32_01",MQTT_USER,MQTT_PASS,ROOT "status",1,true,"offline")){
        Serial.printf("MQTT retry rc=%d\n",mqtt.state());
        tcp.stop(); tried=millis(); continue;
      }
      tried=millis();
      if(!mqtt.subscribe(ROOT "control") || !mqtt.publish(ROOT "status","online",true)){
        tcp.stop(); continue;
      }
      Serial.println("MQTT connected");
    }
    Report p;
    if(!mqtt.loop()){tcp.stop(); continue;}
    if(xQueueReceive(reports,&p,0)==pdTRUE && !mqtt.publish(ROOT "state",p.data,false)){
      tcp.stop();
    }
  }
}
