import {detalles, tipos} from '../config.js';

export default function Inicio({clientes, operaciones, abrir}) {
  const datos = [
    ['Clientes', clientes.length],
    ['En revisión', operaciones.filter(o => o.estado === 'EN_REVISION').length],
    ['Aprobadas en revisión', operaciones.filter(o => o.estado === 'APROBADA').length],
  ];

  return <>
    <section className="portada">
      <h1>Mesa de operaciones<span>.</span></h1>
      <p>Registra al cliente, revisa una propuesta y guarda la decisión del operador.</p>
      <button className="primary" onClick={() => abrir()}>Nueva operación</button>
    </section>
    <div className="metricas">
      {datos.map(([etiqueta, valor]) => (
        <div className="panel" key={etiqueta}><small>{etiqueta}</small><strong>{valor}</strong></div>
      ))}
    </div>
    <div className="trio">
      {Object.entries(tipos).map(([tipo, etiqueta]) => (
        <button className="panel tarjeta" key={tipo} onClick={() => abrir({tipo})}>
          <span>{etiqueta}</span><small>{detalles[tipo]}</small><b>Iniciar →</b>
        </button>
      ))}
    </div>
  </>;
}
