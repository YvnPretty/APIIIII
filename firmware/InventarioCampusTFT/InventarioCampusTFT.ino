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
#define API_ORIGIN "https://api-propia-yvnpretty.onrender.com"
#endif
constexpr char ORIGEN[] = API_ORIGIN;
constexpr uint16_t BG=0x10E5, STRIP=0x1949, ACCENT=0x7FB9, GREY=0xAD7A, WHITE=0xFFFF;
constexpr uint32_t CADA_RESUMEN=10000, CADA_GALERIA=300000, CADA_PANTALLA=11000;
constexpr uint32_t MAX_JPEG=65535;
// Las peticiones son secuenciales: JSON e imagen comparten el buffer.
constexpr size_t MAX_JSON=8192;
static uint8_t rxBuffer[MAX_JPEG];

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

struct Producto { String nombre; long stock=0; };
struct Foto { String titulo; String ruta; };
Producto productos[6];
Foto fotos[8];
int cantidad=0, total=0, numFotos=0, fotoActual=0;
int64_t unidades=0;
uint32_t ultimoResumen=0, ultimaGaleria=0, ultimoCambio=0;
bool hayResumen=false, resumenOk=false, fotoVista=false;
int modo=0;  // 0 automático, 1 inventario fijo, 2 fotos fijas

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

bool abrir(HTTPClient& http, WiFiClientSecure& red, const String& ruta) {
  if (!listo() || !ruta.startsWith("/api/")) return false;
  red.setCACert(CERTIFICADOS);
  red.setHandshakeTimeout(8);
  http.setReuse(false); // writeToStream admite cuerpos por tamaño, fragmentos o cierre.
  http.setConnectTimeout(4500); http.setTimeout(10000);
  if(!http.begin(red,String(ORIGEN)+ruta)) return false;
  http.addHeader("Accept-Encoding","identity");
  return true;
}
bool leerJson(const char* ruta,JsonDocument& doc) {
  WiFiClientSecure red; HTTPClient http;
  if (!abrir(http,red,ruta)) return false;
  const int st=http.GET(), n=http.getSize();
  if (st!=HTTP_CODE_OK || n>int(MAX_JSON)) {
    Serial.printf("%s HTTP %d, bytes %d\n",ruta,st,n); http.end(); return false;
  }
  RespuestaAcotada destino(rxBuffer,MAX_JSON);
  const int escritos=http.writeToStream(&destino);
  http.end();
  if(escritos<2 || size_t(escritos)!=destino.usado || (n>=0 && escritos!=n)) return false;
  const auto err=deserializeJson(doc,reinterpret_cast<const char*>(rxBuffer),destino.usado,DeserializationOption::NestingLimit(6));
  if(err) Serial.printf("%s JSON: %s\n",ruta,err.c_str());
  return !err;
}
bool traerResumen() {
  JsonDocument d;
  if(!leerJson("/api/resumen",d) || !d["productos"].is<JsonArray>() || !d["totalProductos"].is<int>()) return false;
  total=d["totalProductos"]|0; unidades=d["unidades"].as<int64_t>(); cantidad=0;
  for(JsonObject p:d["productos"].as<JsonArray>()) {
    if(cantidad==6) break;
    productos[cantidad++]={p["nombre"]|"Producto",p["stock"]|0L};
  }
  return hayResumen=true;
}
bool traerGaleria() {
  JsonDocument d;
  if(!leerJson("/api/galeria",d) || !d["fotos"].is<JsonArray>()) return false;
  int n=0;
  for(JsonObject f:d["fotos"].as<JsonArray>()) {
    String ruta=f["tft"]|"";
    if(!ruta.startsWith("/api/galeria/") || !ruta.endsWith("/tft.jpg")) continue;
    if(n==8) break;
    fotos[n++]={f["titulo"]|"Campus", ruta};
  }
  numFotos=n;
  if(fotoActual>=n) fotoActual=0;
  return n>0;
}
void pintarResumen() {
  tft.fillScreen(BG); arriba("INVENTARIO");
  if(!hayResumen) {
    escribir(10,52,"Sin datos de la API",WHITE,2);
    escribir(10,80,WiFi.status()==WL_CONNECTED?"Volviendo a intentar...":"Revisa la conexion WiFi",GREY);
    return;
  }
  escribir(10,39,String(total)+" productos",WHITE,2);
  escribir(10,61,String((long long)unidades)+" unidades",ACCENT,2);
  if(!cantidad) escribir(10,100,"No hay productos registrados.",GREY);
  for(int i=0;i<cantidad;i++) {
    const int y=89+i*20;
    tft.fillRect(8,y,304,18,i%2==0?STRIP:BG);
    escribir(15,y+5,recorta(productos[i].nombre,36));
    escribir(252,y+5,String(productos[i].stock),ACCENT);
  }
  escribir(10,223,resumenOk?"API PROPIA   |   Actualiza cada 10 s":"SIN ACTUALIZAR   |   Ultimos datos",resumenOk?GREY:ACCENT);
}
bool pintarFoto() {
  if(!numFotos) return false;
  Foto& f=fotos[fotoActual];
  WiFiClientSecure red; HTTPClient http;
  if(!abrir(http,red,f.ruta)) return false;
  const int st=http.GET(), n=http.getSize();
  if(st!=200 || n>int(MAX_JPEG)) { Serial.printf("Foto HTTP %d %d\n",st,n); http.end(); return false; }
  RespuestaAcotada destino(rxBuffer,sizeof(rxBuffer));
  const int bytes=http.writeToStream(&destino);
  http.end();
  if(bytes<4 || size_t(bytes)!=destino.usado || (n>=0 && bytes!=n) ||
     rxBuffer[0]!=0xff || rxBuffer[1]!=0xd8 || rxBuffer[bytes-2]!=0xff || rxBuffer[bytes-1]!=0xd9) return false;
  tft.fillScreen(BG); arriba("TECNM / ITMA II");
  if(!tft.drawJpg(rxBuffer,bytes,0,29)) return false;
  escribir(10,215,recorta(f.titulo,39),WHITE);
  escribir(286,215,String(fotoActual+1)+"/"+String(numFotos),ACCENT);
  escribir(10,229,"Fototeca oficial del campus",GREY);
  fotoActual=(fotoActual+1)%numFotos;
  return true;
}
void setup() {
  Serial.begin(115200);
  tft.init(); tft.setRotation(1);
  aviso("API DE INVENTARIO","Conectando a WiFi...");
  WiFi.mode(WIFI_STA); WiFi.setAutoReconnect(true);
  WiFiManager wm;
  wm.setConfigPortalTimeout(150); wm.setConnectTimeout(15);
  char clave[9]; snprintf(clave,sizeof(clave),"%08lX",(unsigned long)esp_random());
  wm.setAPCallback([&](WiFiManager*) {
    aviso("Configura WiFi","Red: ITMAII-SETUP");
    escribir(12,126,String("Clave: ")+clave,ACCENT,2);
    escribir(12,154,"Abre 192.168.4.1");
  });
  if(!wm.autoConnect("ITMAII-SETUP",clave)) {
    aviso("Sin WiFi","Reinicia para volver a configurar");
  } else {
    aviso("Conectado","Sincronizando hora para HTTPS...");
  }
  configTime(0,0,"time.cloudflare.com","pool.ntp.org");
  Serial.println("Comandos: i inventario, g galeria, a automatico, r actualizar");
  ultimoResumen=millis()-CADA_RESUMEN;
  ultimaGaleria=millis()-CADA_GALERIA;
  ultimoCambio=millis();
}
void loop() {
  while(Serial.available()) {
    const char c=Serial.read();
    if(c=='i'||c=='g'||c=='a') {
      modo=c=='i'?1:c=='g'?2:0;
      if(modo==2) {fotoVista=pintarFoto();if(!fotoVista) pintarResumen();}
      else {fotoVista=false;pintarResumen();}
      ultimoCambio=millis();
    } else if(c=='r') ultimoResumen=millis()-CADA_RESUMEN;
  }
  if(millis()-ultimoResumen>=CADA_RESUMEN) {
    if(listo() || hayResumen || millis()>22000) {
      resumenOk=traerResumen(); ultimoResumen=millis();
      if(!fotoVista) pintarResumen();
    }
  }
  if(listo() && millis()-ultimaGaleria>=CADA_GALERIA) {
    const bool ok=traerGaleria();
    ultimaGaleria=ok?millis():millis()-CADA_GALERIA+15000;
  }
  if(modo!=1 && millis()-ultimoCambio>=CADA_PANTALLA) {
    if(modo==2 || !fotoVista) {fotoVista=pintarFoto();if(!fotoVista) pintarResumen();}
    else {fotoVista=false;pintarResumen();}
    ultimoCambio=millis();
  }
  delay(12);
}

