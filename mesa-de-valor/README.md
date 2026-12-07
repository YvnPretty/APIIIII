# Mesa de Valor

[Ficha académica](../README.md) · [Documentación técnica y demostración](docs/documentacion.md)

Proyecto de casa de empeños académico. Sesión de operador, CRUD de clientes y revisión de operaciones. **No inicia con datos precargados ni usa mocks**: React llama a Express vía HTTP y las altas quedan en el almacenamiento del backend: `data/mesa.json` en local o Vercel Blob privado en producción. El historial se calcula contando las operaciones registradas por cliente. El operador toma la decisión; no hay consultas de Buró, puntajes automáticos, pagos ni desembolsos.

## Ejecutar en tu computadora

Requiere Node.js 22.12 o posterior. El servidor escucha solo en loopback.

```sh
npm ci
npm test
npm run build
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

Frontend: React, Vite, useState, useEffect y fetch. Backend: Node.js y Express.

## Vercel y datos persistentes
El proyecto de Vercel usa este directorio como raíz. Vite sirve el frontend y
`api/mesa.js` recibe las rutas de Express. En Vercel el backend guarda los
registros en un Vercel Blob **privado**, con control de cambios simultáneos.
No hay base precargada ni se copian registros locales. No se almacenan
credenciales en GitHub: define `DEMO_USUARIO`, `DEMO_CLAVE` y
`MESA_SESSION_SECRET` como variables del proyecto y conecta el almacén privado.
El almacén local sigue disponible para desarrollo.
