import { useContext } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Contexto } from '../context/Contexto.jsx';

function RutasPrivadas() {
  const { usuario, cargando } = useContext(Contexto);
  const { pathname } = useLocation();

  if (cargando) return <main className="login">Cargando Mesa de Valor…</main>;
  if (!usuario) return <Navigate to="/login" state={{ desde: pathname }} replace />;

  return <Outlet />;
}

export default RutasPrivadas;
