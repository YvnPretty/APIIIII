# Mesa de Valor | Proyecto React + API

[Ficha académica](../README.md) · [Documentación técnica y demostración](docs/documentacion.md) · [Modelo de datos](docs/modelo-de-datos.md)

Proyecto de casa de empeños académico. Sesión de operador, CRUD de clientes y revisión de operaciones. **No inicia con datos precargados ni usa mocks**: React llama a PHP vía HTTP y las altas quedan en el almacenamiento del backend: `data/mesa.json` en local o Vercel Blob privado en producción. El historial se calcula contando las operaciones registradas por cliente. El operador toma la decisión; no hay consultas de Buró, puntajes automáticos, pagos ni desembolsos.

## Usuario de prueba local

Desde la raíz del repositorio:

```sh
cd mesa-de-valor
npm ci
npm run demo
```

Abre [http://127.0.0.1:3023](http://127.0.0.1:3023) y entra con:

| Usuario | Contraseña |
| --- | --- |
| `operador-demo` | `MesaDemo-2026` |

La cuenta es solo para la práctica en tu computadora. `npm run demo` compila React y sirve el frontend y la API en la misma dirección. Los registros se guardan en `data/demo.json`, un archivo local separado e ignorado por Git. La primera vez, la lista empieza vacía. Este usuario **no funciona** en Vercel ni tiene acceso a los datos de producción.

## Ejecutar localmente con credenciales propias

Requiere PHP 8.2+ con cURL y mbstring, Node.js 22.12+ y Python 3 para las pruebas. El servidor escucha solo en loopback.

```sh
npm ci
npm run build
npm test
export DEMO_USUARIO=operador
read -rsp 'Contraseña local (mínimo 12 caracteres): ' DEMO_CLAVE; echo
export DEMO_CLAVE
npm start
```

Abre http://localhost:3022 e inicia sesión. Define `PORT` si el puerto está en uso y `DEMO_DB` si quieres otro archivo de datos. El despliegue es académico; no ingreses documentos de identidad ni datos bancarios.

## Cómo demostrar la conexión

1. Abre DevTools → Red. Inicia sesión y registra un cliente desde el formulario: busca `POST /api/clientes` con estado 201.
2. Recarga y observa `GET /api/clientes` con el mismo cliente. No hay registros al iniciar por primera vez.
3. Abre una operación de compra, empeño o crédito. Comprueba que `POST /api/operaciones` guarda el registro `EN_REVISION`.
4. Selecciona aprobar o rechazar y escribe un motivo. Recarga para comprobar que queda en el historial.
5. En compra y empeño, intenta poner un monto mayor al avalúo. La API rechaza esa regla (422); no es una regla comercial ni una recomendación, solo una validación del prototipo.

## Rutas

| Método | Ruta | Uso |
|---|---|---|
| POST | /api/auth/login | Iniciar sesión |
| GET | /api/auth/sesion | Consultar sesión |
| POST | /api/auth/logout | Cerrar sesión |
| GET / POST | /api/clientes | Listar / registrar |
| GET / PUT / DELETE | /api/clientes/:id | Consultar / editar / borrar si no tiene operaciones |
| GET / POST | /api/operaciones | Listar / enviar propuesta a revisión |
| POST | /api/operaciones/:id/decision | Guardar la decisión manual una única vez |

Frontend: React, Vite, useState, useEffect y fetch. Backend: PHP. Node.js únicamente construye el frontend con Vite.

## Vercel y datos persistentes
El proyecto de Vercel usa este directorio como raíz. Vite sirve el frontend y
`api/mesa.php` recibe las rutas de la API con el runtime comunitario de PHP. En Vercel el backend guarda los
registros en un Vercel Blob **privado**, con control de cambios simultáneos.
No hay base precargada ni se copian registros locales. No se almacenan
credenciales en GitHub: define `DEMO_USUARIO`, `DEMO_CLAVE` y
`MESA_SESSION_SECRET` como variables del proyecto y conecta el almacén privado. También se usan `MESA_STORAGE=blob` y `MESA_STORE_ID` para apuntar al almacén existente. Vercel inyecta el token de acceso como variable privada.
El almacén local sigue disponible para desarrollo.

## Organización del código

- `src/App.jsx`: `BrowserRouter`, `Routes` y `Route` organizan las páginas.
- `src/context/` comparte la sesión con `useContext`; `src/routes/` separa el acceso público del privado.
- `src/pages/` conecta las pantallas con la sesión y `src/componentes/` contiene el contenido de cada pantalla. PHP valida cada petición protegida.
- `src/useMesa.js`: `useState` y `useEffect` para sesión, registros y avisos.
- `src/api.js`: `fetch`, promesas y promesas (`.then()` y `.catch()`) para consumir la API.
- `api/mesa.php`: entrada de la API. `server/` separa sesión, clientes, operaciones y persistencia.
- `npm test` verifica la API y comprueba que ningún archivo de código escrito a mano supere 100 líneas.
