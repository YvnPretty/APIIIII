import {centavos, detalles, monto, tipos} from '../config.js';

export default function Propuesta({datos, cliente, listo, enviar, ocupado}) {
  const categoria = datos.tipo === 'CREDITO'
    ? ['Historial interno', (cliente?.historialInterno?.operaciones ?? 0) + ' operación(es) registradas']
    : ['Artículo', datos.articulo || 'No capturado'];
  return <section className="panel detalle">
    <p className="eyebrow">{listo ? 'PROPUESTA LISTA PARA REVISIÓN' : 'VISTA PREVIA'}</p>
    <h2>{tipos[datos.tipo]}</h2><p>{detalles[datos.tipo]}</p>
    <dl>
      <div><dt>Cliente</dt><dd>{cliente?.nombre ?? 'Sin seleccionar'}</dd></div>
      <div><dt>{categoria[0]}</dt><dd>{categoria[1]}</dd></div>
      <div><dt>Monto de la propuesta</dt><dd>{monto(centavos(datos.monto) || 0)}</dd></div>
    </dl>
    <p className="tiny">El operador registra la decisión; el sistema no desembolsa dinero.</p>
    {listo && <button className="primary" onClick={enviar} disabled={ocupado}>Enviar a revisión</button>}
  </section>;
}
