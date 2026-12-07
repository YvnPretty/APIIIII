import { useContext } from 'react';
import { Outlet } from 'react-router-dom';
import { Contexto } from '../context/Contexto.jsx';
import { Avisos, Encabezado } from '../componentes/Comunes.jsx';

function Panel() {
  const { usuario, salir, limpiarAvisos, error, mensaje } = useContext(Contexto);

  return (
    <div className="app">
      <Encabezado usuario={usuario} cambiar={limpiarAvisos} salir={salir} />
      <main className="content">
        <p className="eyebrow">MESA DE OPERACIONES / SIMULACIÓN ACADÉMICA</p>
        <Avisos error={error} mensaje={mensaje} />
        <Outlet />
      </main>
      <footer>React, Vite y PHP</footer>
    </div>
  );
}

export default Panel;
