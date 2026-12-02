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
