export const tipos = {
  COMPRA: 'Compra directa',
  EMPENO: 'Empeño con garantía',
  CREDITO: 'Solicitud de crédito',
};

export const detalles = {
  COMPRA: 'La tienda compra el artículo. No se registra un préstamo.',
  EMPENO: 'El cliente deja un artículo como garantía de un préstamo.',
  CREDITO: 'Revisión manual basada en el historial registrado aquí.',
};

export const estados = {
  EN_REVISION: 'En revisión',
  APROBADA: 'Aprobada en revisión',
  RECHAZADA: 'Rechazada en revisión',
};

export const clienteVacio = {nombre: '', alias: ''};
export const operacionVacia = {
  clienteId: '', tipo: 'EMPENO', articulo: '', condicion: 'BUENO',
  avaluo: '', monto: '', nota: '',
};

const moneda = new Intl.NumberFormat('es-MX', {style: 'currency', currency: 'MXN'});
export const centavos = valor => Math.round(Number(valor) * 100);
export const monto = valor => moneda.format(valor / 100);
