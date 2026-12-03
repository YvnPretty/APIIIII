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
