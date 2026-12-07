import {useState} from 'react';
import {centavos, operacionVacia, tipos} from '../config.js';
import {Campo} from './Comunes.jsx';
import Articulo from './Articulo.jsx';
import Propuesta from './Propuesta.jsx';

export default function Checkout({clientes, inicial, guardar, aClientes, ocupado}) {
  const [datos, setDatos] = useState({...operacionVacia, ...inicial});
  const [listo, setListo] = useState(false);
  const [error, setError] = useState('');
  const cliente = clientes.find(c => c.id === datos.clienteId);
  const esArticulo = datos.tipo !== 'CREDITO';

  function cambiar(event) {
    setDatos({...datos, [event.target.name]: event.target.value});
    setListo(false);
    setError('');
  }
  function revisar(event) {
    event.preventDefault();
    if (esArticulo && centavos(datos.monto) > centavos(datos.avaluo)) {
      setError('El monto no puede superar el avalúo.');
      return;
    }
    setListo(true);
  }
  function enviar() {
    guardar({...datos, montoCentavos: centavos(datos.monto),
      avaluoCentavos: esArticulo ? centavos(datos.avaluo) : null});
  }

  return <>
    <h1>Checkout<span>.</span></h1>
    <p className="muted">01 Cliente → 02 Propuesta → 03 Revisión humana</p>
    {!clientes.length ? <section className="panel">
      <h2>Primero registra un cliente</h2>
      <button className="primary" onClick={aClientes}>Ir a clientes</button>
    </section> : <div className="dos">
      <section className="panel">
        <h2>Datos de la operación</h2>
        {error && <p className="err" role="alert">{error}</p>}
        <form onSubmit={revisar}>
          <Campo label="Cliente">
            <select required name="clienteId" value={datos.clienteId} onChange={cambiar}>
              <option value="">Seleccionar</option>
              {clientes.map(c => <option key={c.id} value={c.id}>{c.nombre} · {c.alias}</option>)}
            </select>
          </Campo>
          <Campo label="Tipo de operación">
            <select name="tipo" value={datos.tipo} onChange={cambiar}>
              {Object.entries(tipos).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </select>
          </Campo>
          {esArticulo && <Articulo datos={datos} cambiar={cambiar} />}
          <Campo label="Monto de la propuesta (MXN)">
            <input name="monto" type="number" required min="1" max="100000"
              step=".01" value={datos.monto} onChange={cambiar} />
          </Campo>
          <Campo label="Notas de la operación">
            <textarea name="nota" maxLength="240" value={datos.nota} onChange={cambiar} />
          </Campo>
          <button className="primary" disabled={ocupado}>Revisar propuesta</button>
        </form>
      </section>
      <Propuesta datos={datos} cliente={cliente} listo={listo} enviar={enviar} ocupado={ocupado} />
    </div>}
  </>;
}
