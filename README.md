# Mesa de Valor | Proyecto React + API

**Institución:** Tecnológico Nacional de México · Instituto Tecnológico de Milpa Alta II (ITMA II)  
**Materia:** Aplicaciones Web Frontend  
**Alumno:** Meza Corella César  
**Docente:** Diego Alberto Bollas (*Yakumo Prof*)

Mesa de Valor es un proyecto académico de casa de empeños. Un operador inicia sesión, registra clientes y tramita propuestas de compra, empeño o crédito. El sistema registra la decisión del operador; no consulta Buró ni mueve dinero.

## Proyecto

- [Abrir aplicación en Vercel](https://mesa-de-valor-yvnpretty.vercel.app/)
- [Documentación técnica y demostración](mesa-de-valor/docs/documentacion.md)
- [Usuario de prueba y arranque local](mesa-de-valor/README.md#usuario-de-prueba-local)
- [Modelo de datos](mesa-de-valor/docs/modelo-de-datos.md)

**Demostración del CRUD:** registra un cliente desde React y observa `POST /api/clientes → 201` en la pestaña **Red** del navegador. Recarga la aplicación: `GET /api/clientes → 200` devuelve el mismo registro desde el almacenamiento privado.

El código escrito a mano se organiza en módulos de hasta 100 líneas por archivo. `package-lock.json` lo genera npm.
