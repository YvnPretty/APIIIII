const SESION = 'mesa:sesion';

function leerRespuesta(respuesta, ruta) {
  if (respuesta.status === 204) {
    if (ruta === '/auth/logout') sessionStorage.removeItem(SESION);
    return null;
  }

  return respuesta.json().then(datos => {
    if (!respuesta.ok) {
      if (respuesta.status === 401) sessionStorage.removeItem(SESION);
      const error = new Error(datos.error || 'La API no pudo completar la solicitud.');
      error.status = respuesta.status;
      throw error;
    }

    if (ruta === '/auth/login' && datos.tokenSesion) {
      sessionStorage.setItem(SESION, datos.tokenSesion);
    }
    return datos;
  });
}

function api(ruta, metodo = 'GET', datos) {
  const headers = { Accept: 'application/json' };
  const opciones = { method: metodo, credentials: 'same-origin', headers };
  const token = sessionStorage.getItem(SESION);

  if (token) headers.Authorization = 'Bearer ' + token;
  if (datos !== undefined) {
    headers['Content-Type'] = 'application/json';
    opciones.body = JSON.stringify(datos);
  }

  return fetch('/api' + ruta, opciones)
    .then(respuesta => leerRespuesta(respuesta, ruta));
}

export { api };
