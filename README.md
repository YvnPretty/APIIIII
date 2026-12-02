# API Propia | Gestión de inventario

Proyecto académico full stack: API REST en Node.js y Express, consumida por React con JavaScript moderno. Sin servicios externos.

## Ejecución

Requisitos: Node.js 22.12+ y npm.

```bash
git clone https://github.com/YvnPretty/APIIIII.git
cd APIIIII
npm install
npm run dev
```

- React: http://localhost:5173
- API: http://localhost:3000/api/productos
- Salud: http://localhost:3000/api/salud

Vite redirige `/api` al backend. Los datos persisten en `server/data/productos.json`, excluido de Git. El proyecto inicia vacío.

## Contrato REST

| Método | Ruta | Éxito |
|---|---|---|
| GET | /api/productos | 200 |
| GET | /api/productos/:id | 200 |
| POST | /api/productos | 201 |
| PUT | /api/productos/:id | 200 |
| DELETE | /api/productos/:id | 204 |

400 para datos inválidos y 404 para recursos inexistentes. PUT requiere todos los campos editables.

```bash
curl -X POST http://localhost:3000/api/productos -H 'Content-Type: application/json' -d '{"nombre":"Teclado","categoria":"Electrónica","precio":450,"stock":5}'
```

## Código

- `server/src/app.js`: rutas REST, validación y persistencia JSON.
- `server/src/index.js`: arranque HTTP.
- `client/src/api.js`: consumo con fetch y async/await.
- `client/src/App.jsx`: componentes funcionales, formularios controlados y Hooks (useState, useEffect, useCallback, useMemo).
- `client/src/styles.css`: estilos responsivos.
- `server/test/crud.test.js`: pruebas de integración.

## Pruebas y compilación

```bash
npm test
npm run build
npm start
```

La compilación local se sirve en http://localhost:3000. Las pruebas usan almacenamiento temporal. Proyecto educativo local, sin autenticación ni base de datos multiusuario: no exponer a Internet sin controles de seguridad adicionales.
