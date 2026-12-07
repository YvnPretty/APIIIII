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
utiliza enlaces HTTPS directos a MP3, WAV u OGG que estés autorizado a usar. No se descarga música de terceros desde el backend; los videos públicos de YouTube usan su reproductor oficial.

**Prueba en tu LAN:** `npm install && npm run build`, después `HOST=0.0.0.0 npm start`.
Abre `http://localhost:3000` para la web. Cambia `API_ORIGIN` del sketch por
`http://IP_DE_TU_PC:3000`, conecta ambos a la misma red y no abras el puerto al exterior.
El repositorio todavía no incluye sesión o autenticación para uso público.
La TFT consulta cada ~3 s (más el tiempo de red) y no cambia la pista por sí sola.

**ESP32:** abre `firmware/ReproductorTFT/ReproductorTFT.ino`, selecciona ESP32 Dev
Module, Huge APP e instala ArduinoJson 7, WiFiManager y LovyanGFX. Usa la misma
TFT paralela ILI9341 horizontal y pines que el visor anterior. Si no hay red guardada,
selecciona la red temporal `MUSICA-TFT` con la clave de la pantalla y abre `192.168.4.1`.

### Fuentes de música

- Pega el enlace a un video público de YouTube. La web usa el reproductor oficial insertado cuando el dueño del video permite insertarlo; no descarga el audio.
- Para enlaces directos HTTPS de audio, la web utiliza el elemento HTML Audio. Los ejemplos «Carefree» y «Cipher» son grabaciones de Kevin MacLeod disponibles en [Incompetech](https://incompetech.com/music/royalty-free/music.html), con licencia [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- La biblioteca publica el estado de reproducción a la API solo cuando el reproductor confirma la acción. La TFT no distingue el proveedor: muestra los metadatos y el estado.
- Si YouTube bloquea el inicio automático, pulsa el botón en el video. Si restringe el inserto en tu región o contexto, sigue el enlace «Abrir en YouTube».

La selección de video inicial incluye Natanael Cano, Peso Pluma con Junior H,
Bad Bunny, Drake y Anuel AA a través de sus videos oficiales insertados. No se
almacenan copias de audio o video de YouTube ni se reproducen en el ESP32.
