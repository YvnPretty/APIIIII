const SESION = 'mesa:sesion';

export async function api(path, method = 'GET', body) {
  const headers = {Accept: 'application/json'};
  const token = sessionStorage.getItem(SESION);
  if (token) headers.Authorization = 'Bearer ' + token;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const respuesta = await fetch('/api' + path, {
    method, credentials: 'same-origin', headers,
    ...(body !== undefined ? {body: JSON.stringify(body)} : {}),
  });
  if (respuesta.status === 204) {
    if (path === '/auth/logout') sessionStorage.removeItem(SESION);
    return null;
  }

  const datos = await respuesta.json();
  if (!respuesta.ok) {
    if (respuesta.status === 401) sessionStorage.removeItem(SESION);
    const error = new Error(datos.error || 'La API no pudo completar la solicitud.');
    error.status = respuesta.status;
    throw error;
  }
  if (path === '/auth/login' && datos.tokenSesion) {
    sessionStorage.setItem(SESION, datos.tokenSesion);
  }
  return datos;
}
