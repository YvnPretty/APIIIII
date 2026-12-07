# API Propia | Gestión de inventario

**Alumno:** Meza Corella César  
**Profesor:** Diego Alberto Bollas (Yakumo Prof)

## Despliegue

[![Abrir aplicación](https://img.shields.io/badge/Render-Abrir%20aplicaci%C3%B3n-46E3B7?style=for-the-badge&logo=render)](https://api-propia-yvnpretty.onrender.com/)

- [Aplicación web](https://api-propia-yvnpretty.onrender.com/)
- [API REST — JSON](https://api-propia-yvnpretty.onrender.com/api/productos)
- [Estado del servidor](https://api-propia-yvnpretty.onrender.com/api/salud)

## Tecnologías

React · JavaScript ES6+ · Node.js · Express · Vite

## Operaciones CRUD

| Método | Ruta | Operación |
|---|---|---|
| GET | /api/productos | Consultar productos |
| GET | /api/productos/:id | Consultar producto |
| POST | /api/productos | Crear producto |
| PUT | /api/productos/:id | Actualizar producto |
| DELETE | /api/productos/:id | Eliminar producto |

## Ejecución local

```bash
git clone https://github.com/YvnPretty/APIIIII.git
cd APIIIII
npm install
npm run dev
```

Requisitos: Node.js 22.12+ y npm.

## Pruebas

```bash
npm test
```

## NEXUS Terminal — ESP8266

[Firmware Arduino](firmware/NexusTerminal/NexusTerminal.ino). Utiliza los mismos endpoints de productos que React. La interfaz web consulta cambios cada 10 segundos cuando está visible y no hay edición ni operaciones pendientes.

| OLED con encoder | NodeMCU ESP8266 |
|---|---|
| VCC | 3V3 |
| GND | GND |
| SDA | D2 |
| SCL | D1 |
| TRA | D5 |
| TRB | D6 |
| PSH | D7 |
| BAK | D0 |
| CON | D3 |

D0 necesita pull-up de 10 kΩ a 3V3 si el módulo no lo incorpora. No mantener CON presionado durante el arranque. Los botones se asumen activos en LOW.

**Instalación:** Arduino IDE, placa NodeMCU 1.0 (ESP-12E Module), core ESP8266 3.x, librerías U8g2, ArduinoJson 7 y WiFiManager. El controlador OLED predeterminado es SH1106; cambiar USE_SH1106 a 0 para SSD1306. Dirección I2C 0x3C.

**Primer arranque:** conectar al punto de acceso NEXUS-SETUP (clave temporal Nexus8266) y configurar la red WiFi de 2.4 GHz en el portal. Las credenciales WiFi no se incluyen en el repositorio. La terminal requiere Internet, NTP y una cadena TLS compatible con las raíces incluidas (ISRG X1, GTS R4). Si falla TLS, revisar la cadena de certificados del servidor; no desactivar la verificación.

**Controles:** girar para navegar, PSH para seleccionar o añadir un carácter, BAK para regresar o borrar el último carácter, CON para aceptar el campo y confirmar operaciones. Crear y actualizar requieren nombre, categoría, precio y stock. El borrado y las escrituras requieren confirmación explícita.

**Limitaciones:** firmware pendiente de compilación y prueba física; la API actual no tiene autenticación, por lo que es un prototipo y no debe manejar inventario sensible. El almacenamiento JSON de Render puede perderse si el servicio no usa disco persistente. No se reintentan escrituras automáticamente.

## Visor ESP32 TFT · Inventario y galería del campus

La TFT alterna entre el inventario existente y fotografías oficiales del TecNM, Campus Milpa Alta II. No se duplican ni se reasignan productos. El visor consulta el resumen cada 10 s cuando hay red.

- `GET /api/resumen`: totales y hasta seis productos recientes, para que el ESP32 no descargue el inventario completo.
- `GET /api/galeria`: catálogo de fotos con enlace al original y ruta optimizada.
- `GET /api/galeria/:id/tft.jpg`: JPEG de 320 × 180, adaptado sin recortar.
- `GET /galeria-campus`: vista web de la galería. Fuente: [fototeca oficial](https://milpaalta2.tecnm.mx/fototeca/). La API obtiene las fotos de esa fuente; no incorpora sus archivos originales al repositorio.

**Firmware:** `firmware/InventarioCampusTFT/InventarioCampusTFT.ino`. Arduino IDE: ESP32 Dev Module, partición Huge APP, bibliotecas LovyanGFX, ArduinoJson 7 y WiFiManager. Usa la TFT paralela ILI9341 del montaje OrbitTouch (320 × 240 horizontal); no es el mapeo de una TFT SPI ni de una ILI9486 480 × 320.

| Señal TFT | GPIO |
| --- | --- |
| D0, D1, D2, D3 | 13, 14, 16, 17 |
| D4, D5, D6, D7 | 18, 19, 21, 22 |
| WR, RD, RS/DC | 23, 25, 26 |
| CS, RESET | 27, 32 |

Sin red guardada, la pantalla muestra una clave temporal para el punto de acceso `ITMAII-SETUP`. En esa red abre `192.168.4.1` y configura tu Wi-Fi de 2.4 GHz. No hay contraseña de tu red en el sketch. Serial 115200: `i` inventario, `g` galería, `a` alternar, `r` refrescar. El touch no se usa en este build: el panel resistivo del OrbitTouch usa ADC2 del ESP32 clásico, que entra en conflicto con Wi-Fi.

Al cargar este sketch reemplazas el firmware existente de esa placa. No se necesita cargarlo para probar los endpoints desde un navegador.

## Mesa de Valor

La aplicación académica de compra, empeño y revisión de crédito está en [`mesa-de-valor/`](mesa-de-valor/README.md), con frontend React, API Express y configuración de Vercel.
