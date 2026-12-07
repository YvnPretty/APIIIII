# Documentación · Mesa de Valor | Proyecto React + API

| Ficha académica | |
| --- | --- |
| Institución | Tecnológico Nacional de México · Instituto Tecnológico de Milpa Alta II (ITMA II) |
| Materia | Aplicaciones Web Frontend |
| Alumno | Meza Corella César |
| Docente | Diego Alberto Bollas (Yakumo Prof) |

[Aplicación desplegada en Vercel](https://mesa-de-valor-yvnpretty.vercel.app/) · [Instalación local y pruebas](../README.md) · [Modelo de datos](modelo-de-datos.md) · [Portada del repositorio](../../README.md)

## 1. Objetivo y alcance

Construir una API REST y consumirla desde React para gestionar clientes y expedientes de una casa de empeños. El proyecto aplica JavaScript moderno, formularios controlados, hooks de React, peticiones HTTP, persistencia, sesiones y validaciones de servidor.

- **Clientes:** registrar, buscar en el directorio, consultar, editar y eliminar cuando no tienen expedientes.
- **Compra:** capturar artículo, condición, avalúo y propuesta de compra. No genera un préstamo.
- **Empeño:** capturar artículo, condición, avalúo y propuesta de préstamo con garantía.
- **Crédito:** capturar la solicitud y mostrar el historial de operaciones que ya existe dentro del sistema. El operador revisa y documenta la decisión.

La base de la demostración inicia sin registros precargados. Los registros se crean desde el formulario y se guardan mediante peticiones reales. No se consulta Buró de Crédito, no se calcula elegibilidad automáticamente y no hay pagos ni desembolsos. Usa datos no sensibles en la exposición.

## 2. Arquitectura

```text
Formulario en React (useState)
        ↓ fetch con JSON
API REST de PHP en Vercel (sesión y validaciones)
        ↓
Almacenamiento privado (Vercel Blob)
        ↓
Respuesta HTTP y actualización de la interfaz
```

| Parte | Responsabilidad y archivos |
| --- | --- |
| Frontend | React con JavaScript y Vite. `useState` administra formularios, filtros y selección. `useEffect` consulta la sesión y carga los datos. [Estado y efectos](../src/useMesa.js) · [Cliente HTTP](../src/api.js) |
| API | PHP valida y aplica el flujo de revisión. [Entrada](../api/mesa.php) · [Clientes](../server/clientes.php) · [Operaciones](../server/operaciones.php) · [Sesión](../server/sesion.php) |
| Entrada de Vercel | La función recibe las rutas `/api/*` mediante la configuración de Vercel. [Función](../api/mesa.php) · [Configuración](../vercel.json) |
| Persistencia | JSON privado en Vercel Blob; archivo local en desarrollo. La versión del archivo evita sobrescribir cambios simultáneos. [Adaptador local y Vercel Blob](../server/almacen.php) |

## 3. Contrato de la API

Las solicitudes con cuerpo usan `Content-Type: application/json`. El login local usa una cookie HTTP-only. En Vercel, PHP también devuelve un token firmado que React guarda solo en la pestaña (`sessionStorage`) y envía como `Authorization: Bearer`. El servidor comprueba su vigencia y lo revoca al cerrar sesión. Las rutas de datos requieren sesión; no se publican las credenciales en GitHub.

| Método y ruta | Acción | Respuesta correcta |
| --- | --- | --- |
| `POST /api/auth/login` | Iniciar sesión con `usuario` y `clave` | `200` |
| `GET /api/auth/sesion` | Confirmar sesión | `200` |
| `POST /api/auth/logout` | Cerrar sesión | `204` |
| `GET /api/clientes` | Listar clientes e historial interno | `200` |
| `POST /api/clientes` | Registrar un cliente | `201` |
| `GET /api/clientes/:id` | Consultar un cliente | `200` |
| `PUT /api/clientes/:id` | Actualizar nombre y referencia | `200` |
| `DELETE /api/clientes/:id` | Eliminar un cliente sin expedientes | `204` |
| `GET /api/operaciones` | Listar expedientes | `200` |
| `POST /api/operaciones` | Crear expediente en revisión | `201` |
| `POST /api/operaciones/:id/decision` | Registrar la decisión y el motivo | `200` |

**Ejemplo de alta de cliente** (`POST /api/clientes`):

```json
{"nombre":"Cliente de demostración","alias":"CL-001"}
```

**Ejemplo de solicitud de empeño** (`POST /api/operaciones`): usa el ID devuelto por el alta. Los montos son enteros en centavos de MXN; `80000` equivale a $800.00.

```json
{
  "clienteId": "<id-del-cliente>",
  "tipo": "EMPENO",
  "articulo": "Guitarra acústica",
  "condicion": "BUENO",
  "avaluoCentavos": 180000,
  "montoCentavos": 80000,
  "nota": "El artículo fue revisado en mostrador."
}
```

Para la decisión envía `{"resultado":"APROBADA","motivo":"Artículo revisado y propuesta aceptada."}` a `POST /api/operaciones/:id/decision`. El servidor guarda también el operador y la fecha.

### Reglas y respuestas de error

- `400`: faltan datos obligatorios o el formato no es válido.
- `401`: sesión ausente o vencida, o credenciales incorrectas.
- `404`: cliente, expediente o ruta no encontrados.
- `409`: referencia de cliente duplicada, expediente ya decidido, cliente con expedientes o escritura simultánea.
- `422`: en compra o empeño, el monto supera el avalúo del ejemplo.
- Flujo del expediente: `EN_REVISION → APROBADA` o `EN_REVISION → RECHAZADA`. La decisión se registra una sola vez.

## 4. Guion para demostrar frontend, backend y persistencia

1. Entra a la aplicación y abre **DevTools → Red**. Para la prueba local puedes usar la [cuenta de demostración](../README.md#usuario-de-prueba-local). Filtra solicitudes por `/api/`.
2. Registra un cliente y muestra el cuerpo JSON de `POST /api/clientes` y el código `201`.
3. Recarga. Muestra `GET /api/clientes → 200` devolviendo el mismo ID: los datos no se guardaron solamente en el estado de React.
4. Edita ese registro y muestra el `PUT → 200`. Para mostrar `DELETE → 204`, usa un cliente sin expedientes.
5. Crea un expediente, muestra `EN_REVISION` y luego guarda una decisión con motivo. Recarga y abre de nuevo el expediente para comprobar que quedó guardado.
6. Cierra la sesión. Si consultas una ruta protegida, el servidor responde `401`.

## 5. Pruebas y conclusión

La [suite automatizada](../test/php-smoke.py) comprueba el acceso, el CRUD de clientes, los tres tipos de operación, las validaciones y la persistencia. Ejecuta `npm ci`, `npm run build` y `npm test` dentro de `mesa-de-valor/` (PHP y Python 3 para las pruebas).

La interfaz administra el formulario y presenta resultados; el servidor decide qué datos son válidos y guarda cada cambio. Esa separación permite comprobar el flujo HTTP y que el estado de la aplicación se conserva al cerrar o recargar el navegador.
