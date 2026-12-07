# Modelo de datos · Mesa de Valor

[Portada](../../README.md) · [Documentación técnica](documentacion.md) · [Usuario de prueba local](../README.md#usuario-de-prueba-local)

## Almacenamiento que usa el proyecto

El backend guarda **un documento JSON**, no tablas SQL ni una colección de MongoDB. En Vercel el documento se guarda en **Vercel Blob privado**; en local se guarda en `data/mesa.json`, o en `data/demo.json` cuando usas `npm run demo`. React no lee esos archivos directamente: los consulta y modifica mediante la API de Express.

El documento tiene esta estructura inicial, sin clientes ni expedientes precargados:

```json
{
  "clientes": [],
  "operaciones": [],
  "sesiones": {}
}
```

`sesiones` se incorpora en el primer inicio de sesión. Guarda únicamente referencias firmadas y su vencimiento, no contraseñas ni el valor de la cookie en claro. La credencial de producción se configura fuera de GitHub.

## Relación lógica

```mermaid
erDiagram
    CLIENTE ||--o{ OPERACION : "registra"
    CLIENTE {
        string id PK
        string nombre
        string alias UK
        string creadoEn
        string actualizadoEn
    }
    OPERACION {
        string id PK
        string clienteId FK
        string tipo
        integer montoCentavos
        string estado
        object decision
    }
```

Un **cliente** puede tener cero o muchas **operaciones**. Cada operación conserva el ID de un solo cliente en `clienteId`. Las marcas PK, FK y UK muestran el papel lógico de los campos; las reglas de integridad las aplica Express, no un motor relacional.

## Campos principales

### Cliente (`clientes[]`)

| Campo | Tipo | Uso |
| --- | --- | --- |
| `id` | UUID | Identificador generado por el backend. |
| `nombre` | Texto | Nombre con el que se identifica al cliente. |
| `alias` | Texto | Referencia única, sin distinguir mayúsculas de minúsculas. |
| `creadoEn`, `actualizadoEn` | Fecha ISO 8601 | Alta y última edición; la segunda existe después de editar. |

`historialInterno` es un campo **calculado al consultar** al cliente. Cuenta sus operaciones totales, en revisión, aprobadas y rechazadas; no se duplica en el registro persistido del cliente.

### Operación (`operaciones[]`)

| Campo | Tipo | Uso |
| --- | --- | --- |
| `id`, `clienteId` | UUID | Identificador del expediente y referencia al cliente. |
| `cliente` | Texto | Nombre del cliente copiado al registrar el expediente. |
| `tipo` | Enumeración | `COMPRA`, `EMPENO` o `CREDITO`. |
| `articulo`, `condicion` | Texto o `null` | Se capturan en compra o empeño; se guardan como `null` en crédito. |
| `avaluoCentavos`, `montoCentavos` | Entero en centavos de MXN | El avalúo se omite en crédito (`null`); el monto se guarda en las tres operaciones. |
| `historialAlRegistro` | Objeto | Copia de los contadores de historial al momento de abrir el expediente. |
| `estado` | Enumeración | `EN_REVISION`, `APROBADA` o `RECHAZADA`. |
| `nota`, `operador`, `creadaEn` | Texto y fecha | Observación, operador que abre el expediente y fecha de alta. |
| `decision` | Objeto o `null` | Al resolver guarda `motivo`, `operador` y `fecha`. Empieza en `null`. |

## Reglas que mantiene el backend

- No puede existir un expediente sin un cliente registrado. Un cliente con expedientes no se puede eliminar.
- En compra o empeño, el monto de la propuesta no puede superar el avalúo. Es una validación del proyecto, no una regla comercial aplicable fuera de la demostración.
- Una operación inicia en revisión y admite una sola decisión. El historial cuenta resultados registrados, no genera un puntaje de crédito.
- En Vercel cada actualización usa la versión del documento (ETag), para evitar sobrescribir una escritura concurrente.
