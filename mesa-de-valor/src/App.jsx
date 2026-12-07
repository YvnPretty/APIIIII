import { useState } from 'react';
import { Avisos, Encabezado } from './componentes/Comunes.jsx';
import Login from './componentes/Login.jsx';
import Inicio from './componentes/Inicio.jsx';
import Clientes from './componentes/Clientes.jsx';
import Checkout from './componentes/Checkout.jsx';
import Expedientes from './componentes/Expedientes.jsx';
import useMesa from './useMesa.js';

function App() {
  const mesa = useMesa();
  const [tab, setTab] = useState('inicio');
  const [inicial, setInicial] = useState({});
  const [enRevision, setEnRevision] = useState(null);

  function cambiar(vista) {
    if (vista === 'checkout') setInicial({});
    if (vista !== 'expedientes') setEnRevision(null);
    setTab(vista);
    mesa.limpiarAvisos();
  }
  function abrir(datos = {}) {
    cambiar('checkout');
    setInicial(datos);
  }
  function enviar(datos) {
    mesa.nuevaOperacion(datos).then(operacion => {
      if (!operacion) return;
      setEnRevision(operacion.id);
      setTab('expedientes');
    });
  }

  if (mesa.cargando) return <main className="login">Cargando Mesa de Valor…</main>;
  if (!mesa.usuario) {
    return <Login entrar={mesa.entrar} ocupado={mesa.ocupado} error={mesa.error} />;
  }

  return (
    <div className="app">
      <Encabezado usuario={mesa.usuario} tab={tab} cambiar={cambiar} salir={mesa.salir} />
      <main className="content">
        <p className="eyebrow">MESA DE OPERACIONES / SIMULACIÓN ACADÉMICA</p>
        <Avisos error={mesa.error} mensaje={mesa.mensaje} />
        {tab === 'inicio' && <Inicio clientes={mesa.clientes} operaciones={mesa.operaciones} abrir={abrir} />}
        {tab === 'clientes' && <Clientes clientes={mesa.clientes} guardar={mesa.guardarCliente}
          eliminar={mesa.eliminar} abrir={abrir} ocupado={mesa.ocupado} />}
        {tab === 'checkout' && <Checkout clientes={mesa.clientes} inicial={inicial}
          guardar={enviar} aClientes={() => cambiar('clientes')} ocupado={mesa.ocupado} />}
        {tab === 'expedientes' && <Expedientes operaciones={mesa.operaciones} inicial={enRevision}
          guardar={mesa.guardarDecision} ocupado={mesa.ocupado} />}
      </main>
      <footer>React, Vite y PHP</footer>
    </div>
  );
}

export default App;
