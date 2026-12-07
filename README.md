# Estudio Sonoro | API Propia

Alumno: Meza Corella César  
Profesor: Diego Alberto Bollas (Yakumo Prof)

## Prototipo musical (rama `reproductor-tft`)

La portada de esta rama es Estudio Sonoro. El navegador reproduce; el ESP32
únicamente muestra la pista (título, artista, género y estado). No descarga audio.
El inventario de la rama principal no se sustituye al usar el prototipo.

| Método | Ruta | Función |
| --- | --- | --- |
| GET / POST | /api/pistas | Listar / agregar metadatos |
| GET / PUT / DELETE | /api/pistas/:id | Consultar / editar / borrar |
| GET / PUT | /api/reproduccion | Leer / publicar estado del reproductor |
| GET | /api/audio/neon.wav | Audio WAV de demostración generado |
| GET | /api/audio/pulso.wav | Segunda muestra generada |

Se guardan las pistas en `server/data/pistas.json`. La pista que suena es un estado
compartido en memoria (último reproductor que envía su estado). Si borras la pista activa,
el estado pasa a detenido. La primera prueba usa audios generados; para tus pistas
utiliza enlaces HTTPS directos a MP3, WAV u OGG que estés autorizado a usar. No se
descarga música de terceros desde el backend ni se aceptan páginas de YouTube.

**Prueba en tu LAN:** `npm install && npm run build`, después `HOST=0.0.0.0 npm start`.
Abre `http://localhost:3000` para la web. Cambia `API_ORIGIN` del sketch por
`http://IP_DE_TU_PC:3000`, conecta ambos a la misma red y no abras el puerto al exterior.
El repositorio todavía no incluye sesión o autenticación para uso público.
La TFT consulta cada ~3 s (más el tiempo de red) y no cambia la pista por sí sola.

**ESP32:** abre `firmware/ReproductorTFT/ReproductorTFT.ino`, selecciona ESP32 Dev
Module, Huge APP e instala ArduinoJson 7, WiFiManager y LovyanGFX. Usa la misma
TFT paralela ILI9341 horizontal y pines que el visor anterior. Si no hay red guardada,
selecciona la red temporal `MUSICA-TFT` con la clave de la pantalla y abre `192.168.4.1`.
