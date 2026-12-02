const origin = (import.meta.env.VITE_API_URL || (import.meta.env.VITE_PAGES === 'true' ? 'https://api-propia-yvnpretty.onrender.com' : '')).replace(/\/$/, '');
export const BASE = origin + '/api/productos';
async function request(path = '', { method = 'GET', body, signal } = {}) {
  if (import.meta.env.VITE_PAGES === 'true' && !origin) throw new Error('Falta configurar la URL del backend (VITE_API_URL).');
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
