import {useEffect, useState} from 'react';
import {api} from './api.js';

export default function useMesa() {
  const [usuario, setUsuario] = useState(null);
  const [clientes, setClientes] = useState([]);
  const [operaciones, setOperaciones] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  useEffect(() => {
    let activo = true;
    api('/auth/sesion')
      .then(datos => { if (activo) setUsuario(datos.usuario); })
      .catch(() => {})
      .finally(() => { if (activo) setCargando(false); });
    return () => { activo = false; };
  }, []);

  useEffect(() => {
    if (!usuario) return;
    let activo = true;
    Promise.all([api('/clientes'), api('/operaciones')])
      .then(([c, o]) => {
        if (activo) { setClientes(c); setOperaciones(o); }
      })
      .catch(e => {
        if (activo) { setError(e.message); if (e.status === 401) setUsuario(null); }
      });
    return () => { activo = false; };
  }, [usuario]);

  function limpiarAvisos() { setError(''); setMensaje(''); }

  async function ejecutar(tarea, exito = '') {
    setOcupado(true);
    limpiarAvisos();
    try {
      const valor = await tarea();
      if (exito) setMensaje(exito);
      return valor ?? true;
    } catch (e) {
      setError(e.message);
      if (e.status === 401 && usuario) setUsuario(null);
      return null;
    } finally {
      setOcupado(false);
    }
  }

  const entrar = datos => ejecutar(async () => {
    const sesion = await api('/auth/login', 'POST', datos);
    setUsuario(sesion.usuario);
  });
  const salir = () => ejecutar(async () => {
    await api('/auth/logout', 'POST', {});
    setUsuario(null); setClientes([]); setOperaciones([]);
  });
  const guardarCliente = (id, datos) => ejecutar(async () => {
    const c = await api(id ? '/clientes/' + id : '/clientes', id ? 'PUT' : 'POST', datos);
    setClientes(xs => id ? xs.map(x => x.id === c.id ? c : x) : [c, ...xs]);
    return c;
  }, id ? 'Cliente actualizado.' : 'Cliente registrado.');
  const eliminar = id => ejecutar(async () => {
    await api('/clientes/' + id, 'DELETE');
    setClientes(xs => xs.filter(x => x.id !== id));
  }, 'Cliente eliminado.');
  const nuevaOperacion = datos => ejecutar(async () => {
    const o = await api('/operaciones', 'POST', datos);
    setOperaciones(xs => [o, ...xs]);
    setClientes(await api('/clientes'));
    return o;
  }, 'Operación enviada a revisión.');
  const guardarDecision = (id, datos) => ejecutar(async () => {
    const o = await api('/operaciones/' + id + '/decision', 'POST', datos);
    setOperaciones(xs => xs.map(x => x.id === o.id ? o : x));
    setClientes(await api('/clientes'));
    return o;
  }, 'Decisión guardada en el expediente.');

  return {usuario, clientes, operaciones, cargando, ocupado, error, mensaje,
    limpiarAvisos, entrar, salir, guardarCliente, eliminar, nuevaOperacion, guardarDecision};
}
