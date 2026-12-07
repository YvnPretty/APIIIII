import { useState, useEffect, useCallback, useMemo } from 'react';
import { api, BASE } from './api.js';
const VACIO = { nombre: '', categoria: '', precio: '', stock: '' };
const moneda = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });

export default function App() {
  const [productos, setProductos] = useState([]);
  const [form, setForm] = useState(VACIO);
  const [editando, setEditando] = useState(null);
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [ultimo, setUltimo] = useState('GET /api/productos');
  const [confirmar, setConfirmar] = useState(null);
  const [conectado, setConectado] = useState(false);

  // GET: sincroniza el estado de React con nuestra API.
  const cargar = useCallback(async (signal) => {
    setCargando(true); setError('');
    try {
      const datos = await api.listar(signal);
      if (!signal?.aborted) { setProductos(datos); setConectado(true); }
    } catch (e) {
      if (!signal?.aborted) { setError(e.message); setConectado(false); }
    } finally { if (!signal?.aborted) setCargando(false); }
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    cargar(controller.signal);
    return () => controller.abort();
  }, [cargar]);

  // Refresca cambios de otros clientes (incluida la terminal ESP8266).
  // No interrumpe edición, confirmación ni mutaciones en curso.
  useEffect(() => {
    if (ocupado || cargando || editando || confirmar) return;
    let controller = null;
    const sincronizar = async () => {
      if (controller || document.visibilityState !== 'visible') return;
      const actual = new AbortController();
      controller = actual;
      try {
        const datos = await api.listar(actual.signal);
        if (!actual.signal.aborted) {
          setProductos(datos);
          setConectado(true);
        }
      } catch {
        if (!actual.signal.aborted) setConectado(false);
      } finally {
        if (controller === actual) controller = null;
      }
    };
    const timer = setInterval(sincronizar, 10000);
    document.addEventListener('visibilitychange', sincronizar);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', sincronizar);
      controller?.abort();
    };
  }, [ocupado, cargando, editando, confirmar]);

  const filtrados = useMemo(() => productos.filter(p => (p.nombre + ' ' + p.categoria).toLowerCase().includes(busqueda.toLowerCase())), [productos, busqueda]);
  const unidades = productos.reduce((total, p) => total + p.stock, 0);
  const valor = productos.reduce((total, p) => total + p.stock * p.precio, 0);
  const cambiar = ({ target: { name, value } }) => setForm(prev => ({ ...prev, [name]: value }));
  const limpiar = () => { setForm(VACIO); setEditando(null); };
  const editar = p => { setEditando(p.id); setForm({ nombre: p.nombre, categoria: p.categoria, precio: String(p.precio), stock: String(p.stock) }); setMensaje(''); setError(''); };

  // POST y PUT: los cambios se hacen en el servidor, no solo en React.
  const guardar = async e => {
    e.preventDefault(); setOcupado(true); setError(''); setMensaje('');
    try {
      const datos = { ...form, precio: Number(form.precio), stock: Number(form.stock) };
      const resultado = editando ? await api.actualizar(editando, datos) : await api.crear(datos);
      setProductos(prev => editando ? prev.map(p => p.id === resultado.id ? resultado : p) : [...prev, resultado]);
      setUltimo(editando ? 'PUT /api/productos/' + editando : 'POST /api/productos');
      setMensaje(editando ? 'Producto actualizado.' : 'Producto registrado.'); setConectado(true); limpiar();
    } catch (e) { setError(e.message); } finally { setOcupado(false); }
  };
  // DELETE: solo retiramos el producto de la interfaz si la API confirma el borrado.
  const eliminar = async () => {
    const id = confirmar.id; setOcupado(true); setError(''); setMensaje('');
    try {
      await api.eliminar(id); setProductos(prev => prev.filter(p => p.id !== id));
      if (editando === id) limpiar();
      setUltimo('DELETE /api/productos/' + id); setMensaje('Producto eliminado.'); setConectado(true); setConfirmar(null);
    } catch (e) { setError(e.message); } finally { setOcupado(false); }
  };
  const bloqueado = ocupado || cargando;
  return <main className="shell">
    <header className="header"><div className="brand"><div className="logo">AP</div><div><b>API PROPIA</b><small>Laboratorio de desarrollo web</small></div></div><div className={'status ' + (conectado ? 'online' : '')}><span/> {cargando ? 'Conectando' : conectado ? 'API conectada' : 'API no disponible'}</div></header>
    <section className="hero"><div><p className="eyebrow">FULL STACK / CRUD</p><h1>Gestión de inventario</h1><p>Registra y administra productos mediante tu propia API REST. Compatible con la terminal NEXUS ESP8266; sincronización automática cada 10 segundos fuera de la edición.</p></div><button className="secondary" disabled={bloqueado || !!confirmar} onClick={() => { setUltimo('GET /api/productos'); cargar(); }}>Actualizar datos</button></section>
    <section className="stats"><article><span>Productos registrados</span><strong>{productos.length}</strong></article><article><span>Unidades en inventario</span><strong>{unidades}</strong></article><article><span>Valor total · MXN</span><strong>{moneda.format(valor)}</strong></article></section>
    <div aria-live="polite">{error && <p className="notice error" role="alert">{error}</p>}{mensaje && <p className="notice success">{mensaje}</p>}</div>
    <section className="workspace"><article className="panel"><p className="eyebrow">{editando ? '02 / PUT' : '01 / POST'}</p><h2>{editando ? 'Editar producto' : 'Nuevo producto'}</h2><form onSubmit={guardar}><fieldset disabled={bloqueado || !!confirmar}><label>Nombre<input name="nombre" value={form.nombre} onChange={cambiar} placeholder="Ej. Teclado mecánico" maxLength={100} required /></label><label>Categoría<input name="categoria" value={form.categoria} onChange={cambiar} placeholder="Ej. Electrónica" maxLength={60} required /></label><div className="two"><label>Precio (MXN)<input name="precio" type="number" min="0" step="0.01" required value={form.precio} onChange={cambiar} placeholder="0.00" /></label><label>Stock<input name="stock" type="number" min="0" step="1" required value={form.stock} onChange={cambiar} placeholder="0" /></label></div><button className="primary" type="submit">{ocupado ? 'Procesando…' : editando ? 'Guardar cambios' : 'Registrar producto'}</button>{editando && <button className="secondary" type="button" onClick={limpiar}>Cancelar edición</button>}</fieldset></form></article>
    <article className="panel inventory"><div className="section-head"><div><p className="eyebrow">03 / GET · DELETE</p><h2>Productos</h2></div><label className="search">Buscar<input type="search" placeholder="Nombre o categoría" value={busqueda} onChange={e => setBusqueda(e.target.value)} /></label></div>
    <div className="table-wrap"><table><thead><tr><th>Producto</th><th>Precio</th><th>Stock</th><th>Acciones</th></tr></thead><tbody>{filtrados.map(p => <tr key={p.id}><td><b>{p.nombre}</b><small>{p.categoria}</small></td><td>{moneda.format(p.precio)}</td><td><span className="stock">{p.stock}</span></td><td><div className="actions"><button disabled={bloqueado || !!confirmar} onClick={() => editar(p)}>Editar</button><button className="danger" disabled={bloqueado || !!confirmar} onClick={() => {setError('');setConfirmar(p);}}>Eliminar</button></div></td></tr>)}</tbody></table>{!filtrados.length && <p className="empty">{cargando ? 'Consultando API…' : busqueda ? 'No hay coincidencias.' : 'Aún no hay productos. Registra el primero.'}</p>}</div></article></section>
    {confirmar && <section className="panel confirmation" aria-label="Confirmar eliminación"><div><h2>¿Eliminar {confirmar.nombre}?</h2><p>Esta operación elimina el registro del servidor de forma permanente.</p></div><div className="actions"><button disabled={ocupado} className="secondary" onClick={() => setConfirmar(null)}>Cancelar</button><button disabled={ocupado} className="danger solid" onClick={eliminar}>Confirmar eliminación</button></div></section>}
    <footer><div><span>ÚLTIMA OPERACIÓN EXITOSA O CONSULTA SOLICITADA</span><code>{ultimo}</code></div><div className="actions"><a href={BASE} target="_blank" rel="noreferrer">Ver JSON de la API ↗</a><a href={BASE.replace(/\/api\/productos$/, "") + "/galeria-campus"}>Galería del campus ↗</a></div></footer>
  </main>;
}
