const BASE = '/api/productos';
async function request(path = '', { method = 'GET', body, signal } = {}) {
  const response = await fetch(`${BASE}${path}`, {
    method, signal, ...(body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
  });
  if (response.status === 204) return null;
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error ?? `Error HTTP ${response.status}`);
  if (data === null) throw new Error('Respuesta inválida de la API');
  return data;
}
export const api = {
  listar: signal => request('', { signal }),
  crear: body => request('', { method: 'POST', body }),
  actualizar: (id, body) => request(`/${encodeURIComponent(id)}`, { method: 'PUT', body }),
  eliminar: id => request(`/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};
