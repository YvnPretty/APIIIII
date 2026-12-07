import {useEffect, useState} from 'react';
import {estados, monto, tipos} from '../config.js';
import {Campo} from './Comunes.jsx';

export default function Expedientes({operaciones, inicial, guardar, ocupado}) {
  const [filtrado, setFiltrado] = useState('TODAS');
  const [actual, setActual] = useState(inicial);
  const [resultado, setResultado] = useState('APROBADA');
  const [motivo, setMotivo] = useState('');

  useEffect(() => setActual(inicial), [inicial]);

  const vistas = operaciones.filter(o => filtrado === 'TODAS' || o.estado === filtrado);
  function abrir(id) {
    setActual(id);
    setResultado('APROBADA');
    setMotivo('');
  }
  async function enviar(e, id) {
    e.preventDefault();
    if (await guardar(id, {resultado, motivo})) setActual(null);
  }

  return <>
    <h1>Expedientes<span>.</span></h1>
    <div className="filtro">
      <Campo label="Estado">
        <select value={filtrado} onChange={e => setFiltrado(e.target.value)}>
          <option value="TODAS">Todas</option>
          {Object.entries(estados).map(([id, nombre]) => <option key={id} value={id}>{nombre}</option>)}
        </select>
      </Campo>
    </div>
    {!vistas.length && <p className="muted">No hay operaciones en este estado.</p>}
    <div className="expedientes">
      {vistas.map(o => (
        <article key={o.id} className="panel expediente">
          <div className="enc">
            <div><p className="eyebrow">{tipos[o.tipo]} / {o.id.slice(0, 8).toUpperCase()}</p><h2>{o.cliente}</h2></div>
            <span className={'chip ' + o.estado}>{estados[o.estado]}</span>
          </div>
          <p>{o.articulo ?? 'Crédito sin artículo'} · <b>{monto(o.montoCentavos)}</b></p>
          {o.tipo === 'CREDITO' && <p className="tiny">{o.historialAlRegistro?.operaciones ?? 0} operación(es) al solicitar.</p>}
          {o.nota && <p className="muted">{o.nota}</p>}
          {o.decision && <p className="motivo"><b>Motivo:</b> {o.decision.motivo} · {o.decision.operador}</p>}
          {o.estado === 'EN_REVISION' && (actual !== o.id
            ? <button onClick={() => abrir(o.id)}>Revisar expediente</button>
            : <form onSubmit={e => enviar(e, o.id)}>
              <Campo label="Decisión de revisión">
                <select value={resultado} onChange={e => setResultado(e.target.value)}>
                  <option value="APROBADA">Aprobar propuesta</option>
                  <option value="RECHAZADA">Rechazar propuesta</option>
                </select>
              </Campo>
              <Campo label="Motivo">
                <textarea required minLength="5" maxLength="240" value={motivo}
                  onChange={e => setMotivo(e.target.value)} />
              </Campo>
              <button className="primary" disabled={ocupado}>Guardar decisión</button>
            </form>)}
        </article>
      ))}
    </div>
  </>;
}
