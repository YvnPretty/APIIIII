export function Campo({label, children}) {
  return <label className="campo">
    <span>{label}</span>
    {children}
  </label>;
}

export function Avisos({error, mensaje}) {
  return <div className="avisos" aria-live="polite">
    {error && <p className="err" role="alert">{error}</p>}
    {mensaje && <p className="ok">{mensaje}</p>}
  </div>;
}

export function Encabezado({usuario, tab, cambiar, salir}) {
  const enlaces = [
    ['inicio', 'Resumen'], ['clientes', 'Clientes'],
    ['checkout', 'Nueva operación'], ['expedientes', 'Expedientes'],
  ];

  return <header>
    <button className="brand" onClick={() => cambiar('inicio')}>
      <span>◆</span> Mesa de Valor
    </button>
    <nav aria-label="Principal">
      {enlaces.map(([id, nombre]) => (
        <button key={id} className={tab === id ? 'current' : ''} onClick={() => cambiar(id)}>
          {nombre}
        </button>
      ))}
    </nav>
    <div className="account"><small>{usuario}</small><button onClick={salir}>Salir</button></div>
  </header>;
}
