#include <Arduino.h>
#include <Wire.h>
#include <U8g2lib.h>
#include <ESP8266WiFi.h>
#include <ESP8266HTTPClient.h>
#include <WiFiClientSecureBearSSL.h>
#include <WiFiManager.h>
#include <ArduinoJson.h>
#include <time.h>
#include <math.h>

// Set to 0 for SSD1306. Default: SH1106 128x64, I2C 0x3C.
#define USE_SH1106 1
#if USE_SH1106
U8G2_SH1106_128X64_NONAME_F_HW_I2C oled(U8G2_R0, U8X8_PIN_NONE);
#else
U8G2_SSD1306_128X64_NONAME_F_HW_I2C oled(U8G2_R0, U8X8_PIN_NONE);
#endif
const uint8_t A=D5, B=D6, PUSH=D7, BACK=D0, CONFIRM=D3;
const char BASE[]="https://api-propia-yvnpretty.onrender.com/api/productos";
// Trust anchors: ISRG Root X1 and GTS Root R4. Fail closed if chain differs.
static const char ROOTS[] PROGMEM=R"PEM(
-----BEGIN CERTIFICATE-----
MIIFazCCA1OgAwIBAgIRAIIQz7DSQONZRGPgu2OCiwAwDQYJKoZIhvcNAQELBQAw
TzELMAkGA1UEBhMCVVMxKTAnBgNVBAoTIEludGVybmV0IFNlY3VyaXR5IFJlc2Vh
cmNoIEdyb3VwMRUwEwYDVQQDEwxJU1JHIFJvb3QgWDEwHhcNMTUwNjA0MTEwNDM4
WhcNMzUwNjA0MTEwNDM4WjBPMQswCQYDVQQGEwJVUzEpMCcGA1UEChMgSW50ZXJu
ZXQgU2VjdXJpdHkgUmVzZWFyY2ggR3JvdXAxFTATBgNVBAMTDElTUkcgUm9vdCBY
MTCCAiIwDQYJKoZIhvcNAQEBBQADggIPADCCAgoCggIBAK3oJHP0FDfzm54rVygc
h77ct984kIxuPOZXoHj3dcKi/vVqbvYATyjb3miGbESTtrFj/RQSa78f0uoxmyF+
0TM8ukj13Xnfs7j/EvEhmkvBioZxaUpmZmyPfjxwv60pIgbz5MDmgK7iS4+3mX6U
A5/TR5d8mUgjU+g4rk8Kb4Mu0UlXjIB0ttov0DiNewNwIRt18jA8+o+u3dpjq+sW
T8KOEUt+zwvo/7V3LvSye0rgTBIlDHCNAymg4VMk7BPZ7hm/ELNKjD+Jo2FR3qyH
B5T0Y3HsLuJvW5iB4YlcNHlsdu87kGJ55tukmi8mxdAQ4Q7e2RCOFvu396j3x+UC
B5iPNgiV5+I3lg02dZ77DnKxHZu8A/lJBdiB3QW0KtZB6awBdpUKD9jf1b0SHzUv
KBds0pjBqAlkd25HN7rOrFleaJ1/ctaJxQZBKT5ZPt0m9STJEadao0xAH0ahmbWn
OlFuhjuefXKnEgV4We0+UXgVCwOPjdAvBbI+e0ocS3MFEvzG6uBQE3xDk3SzynTn
jh8BCNAw1FtxNrQHusEwMFxIt4I7mKZ9YIqioymCzLq9gwQbooMDQaHWBfEbwrbw
qHyGO0aoSCqI3Haadr8faqU9GY/rOPNk3sgrDQoo//fb4hVC1CLQJ13hef4Y53CI
rU7m2Ys6xt0nUW7/vGT1M0NPAgMBAAGjQjBAMA4GA1UdDwEB/wQEAwIBBjAPBgNV
HRMBAf8EBTADAQH/MB0GA1UdDgQWBBR5tFnme7bl5AFzgAiIyBpY9umbbjANBgkq
hkiG9w0BAQsFAAOCAgEAVR9YqbyyqFDQDLHYGmkgJykIrGF1XIpu+ILlaS/V9lZL
ubhzEFnTIZd+50xx+7LSYK05qAvqFyFWhfFQDlnrzuBZ6brJFe+GnY+EgPbk6ZGQ
3BebYhtF8GaV0nxvwuo77x/Py9auJ/GpsMiu/X1+mvoiBOv/2X/qkSsisRcOj/KK
NFtY2PwByVS5uCbMiogziUwthDyC3+6WVwW6LLv3xLfHTjuCvjHIInNzktHCgKQ5
ORAzI4JMPJ+GslWYHb4phowim57iaztXOoJwTdwJx4nLCgdNbOhdjsnvzqvHu7Ur
TkXWStAmzOVyyghqpZXjFaH3pO3JLF+l+/+sKAIuvtd7u+Nxe5AW0wdeRlN8NwdC
jNPElpzVmbUq4JUagEiuTDkHzsxHpFKVK7q4+63SM1N95R1NbdWhscdCb+ZAJzVc
oyi3B43njTOQ5yOf+1CceWxG1bQVs5ZufpsMljq4Ui0/1lvh+wjChP4kqKOJ2qxq
4RgqsahDYVvTH9w7jXbyLeiNdd8XM2w9U/t7y0Ff/9yi0GE44Za4rF2LN9d11TPA
mRGunUHBcnWEvgJBQl9nJEiU0Zsnvgc/ubhPgXRR4Xq37Z0j4r7g1SgEEzwxA57d
emyPxgcYxn/eR44/KJ4EBs+lVDR3veyJm+kXQ99b21/+jh5Xos1AnX5iItreGCc=
-----END CERTIFICATE-----
-----BEGIN CERTIFICATE-----
MIICCTCCAY6gAwIBAgINAgPlwGjvYxqccpBQUjAKBggqhkjOPQQDAzBHMQswCQYD
VQQGEwJVUzEiMCAGA1UEChMZR29vZ2xlIFRydXN0IFNlcnZpY2VzIExMQzEUMBIG
A1UEAxMLR1RTIFJvb3QgUjQwHhcNMTYwNjIyMDAwMDAwWhcNMzYwNjIyMDAwMDAw
WjBHMQswCQYDVQQGEwJVUzEiMCAGA1UEChMZR29vZ2xlIFRydXN0IFNlcnZpY2Vz
IExMQzEUMBIGA1UEAxMLR1RTIFJvb3QgUjQwdjAQBgcqhkjOPQIBBgUrgQQAIgNi
AATzdHOnaItgrkO4NcWBMHtLSZ37wWHO5t5GvWvVYRg1rkDdc/eJkTBa6zzuhXyi
QHY7qca4R9gq55KRanPpsXI5nymfopjTX15YhmUPoYRlBtHci8nHc8iMai/lxKvR
HYqjQjBAMA4GA1UdDwEB/wQEAwIBhjAPBgNVHRMBAf8EBTADAQH/MB0GA1UdDgQW
BBSATNbrdP9JNqPV2Py1PsVq8JQdjDAKBggqhkjOPQQDAwNpADBmAjEA6ED/g94D
9J+uHXqnLrmvT/aDHQ4thQEd0dlq7A/Cr8deVl5c1RxYIigL9zC2L7F8AjEA8GE8
p/SgguMh1YQdc4acLa/KNJvxn7kjNuK8YAOdgLOaVsjh4rsUecrNIdSUtUlD
-----END CERTIFICATE-----
)PEM";
BearSSL::X509List roots(ROOTS);
JsonDocument products;
enum View { MENU, LIST, DETAIL, FORM, EDIT, VERIFY, NOTICE };
View view=MENU, returnView=MENU;
int menu=0, indexP=0, field=0, charPos=0, operation=0;
bool updating=false;
String id, values[4], buffer, message;
const char* labels[]={"Nombre","Categoria","Precio MXN","Stock","Guardar"};
const char* entries[]={"Crear producto","Consultar","Actualizar","Eliminar"};
const char letters[]=" ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_.";
const char digits[]="0123456789.";
const char integers[]="0123456789";
uint8_t prevAB=0; int8_t accum=0;
struct Key { uint8_t pin; bool raw=true, stable=true; uint32_t changed=0;
  bool pressed(){ bool n=digitalRead(pin); if(n!=raw){raw=n;changed=millis();}
    if(n!=stable && millis()-changed>=35){stable=n;return !stable;}return false;}
};
Key push{PUSH}, back{BACK}, confirm{CONFIRM};
bool dirty=true;

void line(int y,const String& s){oled.drawUTF8(0,y,s.c_str());}
void header(const String& s){line(9,s);oled.drawHLine(0,12,128);}
void footer(const String& s){oled.drawHLine(0,53,128);line(63,s);}
void notice(const String& s,View v=MENU){message=s;returnView=v;view=NOTICE;dirty=true;Serial.println(s);}
void busy(const String& s){oled.clearBuffer();header("NEXUS | API");line(33,s);oled.sendBuffer();}
int wrap(int x,int n){return n?((x%n+n)%n):0;}
const char* alphabet(){return field==2?digits:field==3?integers:letters;}
String clipped(String s,unsigned n){if(s.length()>n)return s.substring(0,n-1)+"~";return s;}
int count(){return (int)products.size();}
JsonObjectConst current(){return products[indexP].as<JsonObjectConst>();}
String prop(JsonObjectConst o,const char* k){return String(o[k] | "");}

void render(){
  oled.clearBuffer();
  oled.setFont(u8g2_font_5x7_tf);
  if(view==MENU){
    header(WiFi.status()==WL_CONNECTED?"NEXUS | WIFI OK":"NEXUS | SIN WIFI");
    for(int i=0;i<4;i++)line(22+i*10,String(i==menu?"> ":"  ")+entries[i]);
    // Menu occupies the full display; no footer.
  }else if(view==LIST){
    header(String(entries[operation])+" "+String(count()));
    int first=max(0,indexP-1);
    for(int i=first;i<min(count(),first+3);i++)
      line(23+(i-first)*12,String(i==indexP?"> ":"  ")+clipped(prop(products[i].as<JsonObjectConst>(),"nombre"),21));
    footer("PSH elegir  BAK salir");
  }else if(view==DETAIL){
    auto p=current();header("GET | PRODUCTO");
    line(23,clipped(prop(p,"nombre"),25));line(33,clipped(prop(p,"categoria"),25));
    line(43,"$"+String(p["precio"].as<double>(),2)+"  Stock:"+String(p["stock"].as<long>()));
    footer("BAK regresar");
  }else if(view==FORM){
    header(updating?"PUT | EDITAR":"POST | NUEVO");
    int first=max(0,field-1);for(int i=first;i<min(5,first+3);i++)
      line(23+(i-first)*12,String(i==field?"> ":"  ")+labels[i]+(i<4?": "+clipped(values[i],9):""));
    footer("PSH editar  CON guardar");
  }else if(view==EDIT){
    header(labels[field]);line(25,buffer.substring(buffer.length()>24?buffer.length()-24:0));
    line(40,String("Caracter: [")+alphabet()[charPos]+"]");
    footer("PSH + BAK - CON listo");
  }else if(view==VERIFY){
    header(operation==3?"DELETE | CONFIRMAR":updating?"PUT | CONFIRMAR":"POST | CONFIRMAR");
    line(27,clipped(operation==3?prop(current(),"nombre"):values[0],25));
    line(42,operation==3?"Eliminar definitivamente?":"Guardar cambios?");
    footer("CON si  BAK cancelar");
  }else{
    header("NEXUS | RESULTADO");line(28,clipped(message,25));
    if(message.length()>25)line(40,clipped(message.substring(25),25));
    footer("PSH / CON / BAK");
  }
  oled.sendBuffer();dirty=false;
}

// Do not retry mutations automatically: a timed-out request may have succeeded.
int request(const char* method,const String& suffix="",const String& body="",bool list=false){
  if(WiFi.status()!=WL_CONNECTED)return -100;
  if(time(nullptr)<1700000000)return -101;
  busy("Consultando API...");
  BearSSL::WiFiClientSecure tls;
  tls.setTrustAnchors(&roots);
  HTTPClient http;
  http.useHTTP10(true);
  http.setTimeout(60000);
  if(!http.begin(tls,String(BASE)+suffix))return -102;
  int code;
  if(strcmp(method,"GET")==0)code=http.GET();
  else if(strcmp(method,"DELETE")==0)code=http.sendRequest("DELETE");
  else{http.addHeader("Content-Type","application/json");code=http.sendRequest(method,body);}
  if(list && code==200){
    JsonDocument next;
    JsonDocument filter;
    filter[0]["id"]=true;filter[0]["nombre"]=true;filter[0]["categoria"]=true;
    filter[0]["precio"]=true;filter[0]["stock"]=true;
    auto err=deserializeJson(next,http.getStream(),DeserializationOption::Filter(filter));
    if(err || !next.is<JsonArray>())code=-103;
    else products=std::move(next);
  }
  Serial.printf("%s -> %d\n",method,code);
  http.end();return code;
}
void failure(int code,View v){
  if(code==-100)notice("WiFi desconectado",v);
  else if(code==-101)notice("Hora NTP no disponible",v);
  else if(code==-103)notice("JSON invalido o sin RAM",v);
  else if(code<0)notice("Red/TLS: "+String(code)+"; revisar GET",v);
  else notice("Error HTTP "+String(code),v);
}
void openList(){
  int c=request("GET","","",true);
  if(c!=200){failure(c,MENU);return;}
  if(!count()){notice("Inventario vacio");return;}
  indexP=0;view=LIST;
}
void openForm(bool edit){
  updating=edit;field=0;
  if(edit){auto p=current();id=prop(p,"id");values[0]=prop(p,"nombre");values[1]=prop(p,"categoria");
    values[2]=String(p["precio"].as<double>(),2);values[3]=String(p["stock"].as<long>());}
  else{id="";values[0]="";values[1]="Electronica";values[2]="0";values[3]="1";}
  view=FORM;
}
bool valid(){
  String n=values[0], c=values[1];n.trim();c.trim();
  if(!n.length()||!c.length()||!values[2].length()||!values[3].length())return false;
  char* end;double price=strtod(values[2].c_str(),&end);
  if(*end||!isfinite(price)||price<0)return false;
  long stock=strtol(values[3].c_str(),&end,10);
  return !*end&&stock>=0;
}
void commit(){
  int c;
  if(operation==3){
    c=request("DELETE","/"+prop(current(),"id"));
    if(c==204){notice("204 | Eliminado");return;}
  }else{
    if(!valid()){notice("Completa los 4 campos",FORM);return;}
    JsonDocument doc;doc["nombre"]=values[0];doc["categoria"]=values[1];
    doc["precio"]=values[2].toDouble();doc["stock"]=values[3].toInt();
    String payload;serializeJson(doc,payload);
    c=request(updating?"PUT":"POST",updating?"/"+id:"",payload);
    if(c==(updating?200:201)){notice(updating?"200 | Actualizado":"201 | Creado");return;}
  }
  // A new explicit confirmation is required after any failure.
  failure(c,operation==3?MENU:FORM);
}
void rotate(int d){
  if(view==MENU)menu=wrap(menu+d,4);
  else if(view==LIST)indexP=wrap(indexP+d,count());
  else if(view==FORM)field=wrap(field+d,5);
  else if(view==EDIT)charPos=wrap(charPos+d,strlen(alphabet()));
  dirty=true;
}
void select(){
  if(view==MENU){operation=menu;if(menu==0)openForm(false);else openList();}
  else if(view==LIST){if(operation==1)view=DETAIL;else if(operation==2)openForm(true);else view=VERIFY;}
  else if(view==FORM){if(field==4){if(valid())view=VERIFY;else notice("Completa los 4 campos",FORM);}
    else{buffer=values[field];charPos=0;view=EDIT;}}
  else if(view==EDIT){unsigned limit=field==0?100:field==1?60:field==2?12:9;
    if(buffer.length()<limit)buffer+=alphabet()[charPos];}
  else if(view==NOTICE)view=returnView;
  dirty=true;
}
void accept(){
  if(view==EDIT){values[field]=buffer;view=FORM;}
  else if(view==FORM){if(valid())view=VERIFY;else notice("Completa los 4 campos",FORM);}
  else if(view==VERIFY)commit();
  else select();
  dirty=true;
}
void goBack(){
  if(view==EDIT){if(buffer.length())buffer.remove(buffer.length()-1);else view=FORM;}
  else if(view==VERIFY)view=operation==3?LIST:FORM;
  else if(view==DETAIL)view=LIST;
  else if(view==NOTICE)view=returnView;
  else view=MENU;
  dirty=true;
}
void setup(){
  Serial.begin(115200);
  Wire.begin(D2,D1);oled.setI2CAddress(0x3C*2);oled.begin();oled.enableUTF8Print();
  oled.setFont(u8g2_font_5x7_tf);
  pinMode(A,INPUT_PULLUP);pinMode(B,INPUT_PULLUP);pinMode(PUSH,INPUT_PULLUP);
  pinMode(CONFIRM,INPUT_PULLUP);pinMode(BACK,INPUT); // External 10k pull-up required if absent.
  WiFi.mode(WIFI_STA);WiFi.setAutoReconnect(true);
  busy("WiFi: NEXUS-SETUP");
  WiFiManager wm;wm.setConfigPortalTimeout(180);
  if(!wm.autoConnect("NEXUS-SETUP","Nexus8266"))Serial.println("WiFi not configured; reset to retry");
  configTime(0,0,"pool.ntp.org","time.google.com");
  uint32_t start=millis();while(WiFi.status()==WL_CONNECTED && time(nullptr)<1700000000 && millis()-start<15000){delay(100);}
  prevAB=(digitalRead(A)<<1)|digitalRead(B);
  dirty=true;
}
void loop(){
  static const int8_t transition[]={0,-1,1,0,1,0,0,-1,-1,0,0,1,0,1,-1,0};
  uint8_t ab=(digitalRead(A)<<1)|digitalRead(B);
  if(ab!=prevAB){accum+=transition[(prevAB<<2)|ab];prevAB=ab;
    if(accum>=4){rotate(1);accum=0;}else if(accum<=-4){rotate(-1);accum=0;}}
  if(back.pressed())goBack();
  else if(confirm.pressed())accept();
  else if(push.pressed())select();
  if(dirty)render();
  delay(1);
}
