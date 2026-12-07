import { useState } from 'react';
import { clienteVacio } from '../config.js';
import { Campo } from './Comunes.jsx';
import ClienteFila from './ClienteFila.jsx';

function Clientes({ clientes, guardar, eliminar, abrir, ocupado }) {
  const [datos, setDatos] = useState(clienteVacio);
  const [id, setId] = useState(null);
  const [busqueda, setBusqueda] = useState('');
  const filtrados = clientes.filter(c =>
    `${c.nombre} ${c.alias}`.toLowerCase().includes(busqueda.trim().toLowerCase())
  );
  const cambiar = e => setDatos({...datos, [e.target.name]: e.target.value});

  function limpio() {
    setId(null);
    setDatos(clienteVacio);
  }
  function editar(cliente) {
    setId(cliente.id);
    setDatos({nombre: cliente.nombre, alias: cliente.alias});
  }
  function enviar(event) {
    event.preventDefault();
    guardar(id, datos).then(cliente => {
      if (cliente) limpio();
    });
  }
  function borrar(cliente) {
    if (!confirm('¿Eliminar el registro de ' + cliente.nombre + '?')) return;
    eliminar(cliente.id).then(eliminado => {
      if (eliminado && cliente.id === id) limpio();
    });
  }

  return (
    <>
      <h1>Clientes<span>.</span></h1>
      <div className="dos">
        <section className="panel">
          <h2>{id ? 'Editar cliente' : 'Registrar cliente'}</h2>
          <form onSubmit={enviar}>
            <Campo label="Nombre del cliente">
              <input name="nombre" required maxLength="90" value={datos.nombre} onChange={cambiar} />
            </Campo>
            <Campo label="Referencia">
              <input name="alias" required maxLength="30" value={datos.alias} onChange={cambiar} placeholder="CL-001" />
            </Campo>
            <p className="tiny">El historial se forma con las operaciones registradas desde esta mesa.</p>
            <div className="botones">
              <button className="primary" disabled={ocupado}>{id ? 'Guardar cambios' : 'Registrar cliente'}</button>
              {id && <button type="button" onClick={limpio}>Cancelar</button>}
            </div>
          </form>
        </section>
        <section className="panel">
          <h2>Directorio</h2>
          <Campo label="Buscar">
            <input type="search" value={busqueda} onChange={e => setBusqueda(e.target.value)} />
          </Campo>
          {filtrados.map(cliente => (
            <ClienteFila
              key={cliente.id}
              cliente={cliente}
              editar={editar}
              abrir={abrir}
              borrar={borrar}
              ocupado={ocupado}
            />
          ))}
          {!filtrados.length && <p className="muted">{busqueda ? 'No hay coincidencias.' : 'Registra a tu primer cliente.'}</p>}
        </section>
      </div>
    </>
  );
}

export default Clientes;
