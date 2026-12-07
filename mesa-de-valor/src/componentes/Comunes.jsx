import { Link, NavLink } from 'react-router-dom';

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

export function Encabezado({ usuario, cambiar, salir }) {
  const enlaces = [
    ['/', 'Resumen'], ['/clientes', 'Clientes'],
    ['/checkout', 'Nueva operación'], ['/expedientes', 'Expedientes'],
  ];

  return <header>
    <Link className="brand" to="/" onClick={cambiar}>
      <span>◆</span> Mesa de Valor
    </Link>
    <nav aria-label="Principal">
      {enlaces.map(([ruta, nombre]) => (
        <NavLink key={ruta} to={ruta} end onClick={cambiar}
          className={({ isActive }) => isActive ? 'current' : undefined}>
          {nombre}
        </NavLink>
      ))}
    </nav>
    <div className="account"><small>{usuario}</small><button onClick={salir}>Salir</button></div>
  </header>;
}
