import { useContext } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Contexto } from '../context/Contexto.jsx';

function RutasPublicas() {
  const { usuario, cargando } = useContext(Contexto);
  const { state } = useLocation();

  if (cargando) return <main className="login">Cargando Mesa de Valor…</main>;
  return usuario ? <Navigate to={state?.desde || '/'} replace /> : <Outlet />;
}

export default RutasPublicas;
