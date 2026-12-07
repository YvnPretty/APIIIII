#include <Arduino.h>
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <WiFiManager.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <LovyanGFX.hpp>
#include <time.h>
#include <math.h>
#include "TrustAnchors.h"

#ifndef API_ORIGIN
#define API_ORIGIN "http://192.168.1.100:3000" // Sustituye por la IP de tu PC o por el despliegue HTTPS.
#endif
constexpr char ORIGEN[] = API_ORIGIN;
constexpr uint16_t BG=0x10E5, STRIP=0x1949, ACCENT=0x7FB9, GREY=0xAD7A, WHITE=0xFFFF;
constexpr size_t MAX_JSON=1024;
static uint8_t rxBuffer[MAX_JSON];
class RespuestaAcotada : public Stream {
  uint8_t* destino;
  const size_t limite;
public:
  size_t usado=0;
  RespuestaAcotada(uint8_t* buffer,size_t maximo):destino(buffer),limite(maximo){}
  size_t write(uint8_t b) override { return write(&b,1); }
  size_t write(const uint8_t* data,size_t n) override {
    if(n>limite-usado) { setWriteError(); return 0; }
    memcpy(destino+usado,data,n); usado+=n; return n;
  }
  int available() override { return 0; }
  int read() override { return -1; }
  int peek() override { return -1; }
  void flush() override {}
};

class Pantalla : public lgfx::LGFX_Device {
  lgfx::Bus_Parallel8 bus;
  lgfx::Panel_ILI9341 panel;
public:
  Pantalla() {
    auto b=bus.config();
    b.i2s_port=I2S_NUM_0; b.freq_write=10000000;
    b.pin_d0=13; b.pin_d1=14; b.pin_d2=16; b.pin_d3=17;
    b.pin_d4=18; b.pin_d5=19; b.pin_d6=21; b.pin_d7=22;
    b.pin_wr=23; b.pin_rd=25; b.pin_rs=26;
    bus.config(b); panel.setBus(&bus);
    auto p=panel.config(); p.pin_cs=27; p.pin_rst=32; p.pin_busy=-1;
    p.memory_width=p.panel_width=240; p.memory_height=p.panel_height=320;
    p.readable=false; p.bus_shared=false;
    panel.config(p); setPanel(&panel);
  }
} tft;

String ultimo;
uint32_t consulta=0;
bool atrasado=false;
void escribir(int x,int y,const String& s,uint16_t c=WHITE,uint8_t z=1) {
  tft.setCursor(x,y); tft.setTextSize(z); tft.setTextColor(c); tft.print(s);
}
String acentos(String s) {
  const char* de[]={"á","é","í","ó","ú","ü","ñ","Á","É","Í","Ó","Ú","Ü","Ñ"};
  const char* a[]={"a","e","i","o","u","u","n","A","E","I","O","U","U","N"};
  for(int i=0;i<14;i++) s.replace(de[i],a[i]);
  for(size_t i=0;i<s.length();i++) if((uint8_t)s[i]>126 || (uint8_t)s[i]<32) s.setCharAt(i, '?');
  return s;
}
String recorta(String s,size_t lim) {
  s=acentos(s);
  return s.length()>lim?s.substring(0,lim-3)+"...":s;
}
void arriba(const char* titulo) {
  tft.fillRect(0,0,320,28,STRIP);
  escribir(10,7,titulo,ACCENT,2);
}
void aviso(const char* titulo,const char* linea) {
  tft.fillScreen(BG); arriba("API PROPIA");
  escribir(12,74,titulo,WHITE,2); escribir(12,106,linea,GREY);
}
bool listo() { return WiFi.status()==WL_CONNECTED && time(nullptr)>1'700'000'000; }

// Pruebas locales: cambia API_ORIGIN a http://IP_DE_TU_PC:3000.
// Fuera de una red privada usa HTTPS con las raíces verificadas.
bool estadoRemoto(JsonDocument& d) {
  if(!listo() && String(ORIGEN).startsWith("https://")) return false;
  if(WiFi.status()!=WL_CONNECTED) return false;
  WiFiClient plano; WiFiClientSecure seguro;
  HTTPClient http;
  const String origen=String(ORIGEN);
  const String ruta=origen+"/api/reproduccion";
  bool abierta=false;
  if(origen.startsWith("https://")){
    seguro.setCACert(CERTIFICADOS); seguro.setHandshakeTimeout(8);
    abierta=http.begin(seguro,ruta);
  } else if(origen.startsWith("http://")) {
    abierta=http.begin(plano,ruta);
  }
  if(!abierta)return false;
  http.setReuse(false);http.setConnectTimeout(3500);http.setTimeout(6500);
  http.addHeader("Accept-Encoding","identity");
  const int st=http.GET(),len=http.getSize();
  if(st!=200||len>int(MAX_JSON)){Serial.printf("Estado HTTP %d\n",st);http.end();return false;}
  RespuestaAcotada buf(rxBuffer,MAX_JSON);
  const int bytes=http.writeToStream(&buf);
  http.end();
  if(bytes<2||size_t(bytes)!=buf.usado||(len>=0&&bytes!=len))return false;
  const auto err=deserializeJson(d,reinterpret_cast<const char*>(rxBuffer),buf.usado,DeserializationOption::NestingLimit(5));
  return !err && d["estado"].is<const char*>();
}
void pintar(const String& titulo,const String& artista,const String& genero,const String& estado) {
  const bool play=estado=="reproduciendo";
  tft.fillScreen(BG);arriba("API PROPIA / MUSICA");
  tft.fillRoundRect(12,42,296,158,10,STRIP);
  escribir(23,56,play?"REPRODUCIENDO":estado=="pausado"?"EN PAUSA":"SIN PISTA",ACCENT,1);
  escribir(23,85,recorta(titulo,22),WHITE,2);
  escribir(23,115,recorta(artista,38),GREY,1);
  escribir(23,136,recorta(genero,38),ACCENT,1);
  for(int i=0;i<12;i++){
    const int h=play?6+(i*13)%19:3;
    tft.fillRoundRect(23+22*i,184-h,11,h,2,play?ACCENT:GREY);
  }
  escribir(12,222,"Audio en navegador / TFT: estado",GREY);
}
void setup() {
  Serial.begin(115200);Serial.println("ESTUDIO_SONORO_TFT");tft.init();tft.setRotation(1);
  aviso("ESTUDIO SONORO","Conectando a WiFi...");
  WiFi.mode(WIFI_STA);WiFi.setAutoReconnect(true);
  WiFiManager wm;wm.setConfigPortalTimeout(150);wm.setConnectTimeout(15);
  char clave[9];snprintf(clave,sizeof(clave),"%08lX",(unsigned long)esp_random());
  wm.setAPCallback([&](WiFiManager*) {
    aviso("Configura WiFi","Red: MUSICA-TFT");
    escribir(12,124,String("Clave: ")+clave,ACCENT,2);
    escribir(12,153,"Abre 192.168.4.1");
  });
  if(!wm.autoConnect("MUSICA-TFT",clave)) aviso("WiFi no conectado","Reinicia para reconfigurar");
  else aviso("ESTUDIO SONORO","Esperando una pista...");
  configTime(0,0,"time.cloudflare.com","pool.ntp.org");
  consulta=millis()-3000;
}
void loop(){
  if(millis()-consulta<3000){delay(20);return;}
  JsonDocument d;
  if(estadoRemoto(d)){
    const String st=d["estado"]|"detenido";
    const String titulo=d["pista"]["titulo"]|"Elige una pista";
    const String artista=d["pista"]["artista"]|"Desde tu navegador";
    const String genero=d["pista"]["genero"]|"";
    const String dato=st+"|"+titulo+"|"+artista+"|"+genero;
    if(dato!=ultimo||atrasado){pintar(titulo,artista,genero,st);ultimo=dato;Serial.println(String("TFT_ESTADO ")+st+" | "+titulo);}
    atrasado=false;
  }else if(!atrasado){
    tft.fillRect(0,211,320,29,BG);
    escribir(12,222,"Esperando estado de la API",GREY);
    atrasado=true;
  }
  consulta=millis();
}
