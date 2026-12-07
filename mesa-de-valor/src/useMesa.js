import { useEffect, useState } from 'react';
import { api } from './api.js';

function useMesa() {
  const [usuario, setUsuario] = useState(null);
  const [clientes, setClientes] = useState([]);
  const [operaciones, setOperaciones] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  // Cargar la sesión al abrir la página.
  useEffect(() => {
    let activo = true;
    api('/auth/sesion')
      .then(datos => { if (activo) setUsuario(datos.usuario); })
      .catch(() => {})
      .finally(() => { if (activo) setCargando(false); });
    return () => { activo = false; };
  }, []);
  // Consultar los registros cuando hay un usuario conectado.
  useEffect(() => {
    if (!usuario) return;
    let activo = true;
    Promise.all([api('/clientes'), api('/operaciones')])
      .then(([clientes, operaciones]) => {
        if (!activo) return;
        setClientes(clientes);
        setOperaciones(operaciones);
      })
      .catch(err => {
        if (!activo) return;
        setError(err.message);
        if (err.status === 401) setUsuario(null);
      });
    return () => { activo = false; };
  }, [usuario]);

  function limpiarAvisos() {
    setError('');
    setMensaje('');
  }

  function ejecutar(tarea, aviso = '') {
    setOcupado(true);
    limpiarAvisos();
    return Promise.resolve().then(tarea)
      .then(resultado => {
        if (aviso) setMensaje(aviso);
        return resultado ?? true;
      })
      .catch(err => {
        setError(err.message);
        if (err.status === 401) setUsuario(null);
        return null;
      })
      .finally(() => setOcupado(false));
  }

  const entrar = datos => ejecutar(() => api('/auth/login', 'POST', datos)
    .then(sesion => setUsuario(sesion.usuario)));
  const salir = () => ejecutar(() => api('/auth/logout', 'POST', {})
    .then(() => {
      setUsuario(null);
      setClientes([]);
      setOperaciones([]);
    }));

  function guardarCliente(id, datos) {
    const ruta = id ? '/clientes/' + id : '/clientes';
    const metodo = id ? 'PUT' : 'POST';
    const aviso = id ? 'Cliente actualizado.' : 'Cliente registrado.';
    return ejecutar(() => api(ruta, metodo, datos).then(cliente => {
      setClientes(lista => id ? lista.map(c => c.id === id ? cliente : c) : [cliente, ...lista]);
      return cliente;
    }), aviso);
  }

  const eliminar = id => ejecutar(() => api('/clientes/' + id, 'DELETE')
    .then(() => setClientes(lista => lista.filter(c => c.id !== id))), 'Cliente eliminado.');
  function guardarOperacion(ruta, datos, actualizar, aviso) {
    return ejecutar(() => api(ruta, 'POST', datos).then(operacion => {
      setOperaciones(lista => actualizar(lista, operacion));
      return api('/clientes')
        .then(setClientes)
        .then(() => operacion);
    }), aviso);
  }

  const nuevaOperacion = datos => guardarOperacion('/operaciones', datos,
    (lista, operacion) => [operacion, ...lista], 'Operación enviada a revisión.');
  const guardarDecision = (id, datos) => guardarOperacion('/operaciones/' + id + '/decision', datos,
    (lista, operacion) => lista.map(o => o.id === id ? operacion : o), 'Decisión guardada en el expediente.');

  return { usuario, clientes, operaciones, cargando, ocupado, error, mensaje,
    limpiarAvisos, entrar, salir, guardarCliente, eliminar, nuevaOperacion, guardarDecision };
}

export default useMesa;
