import { useContext } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Contexto } from '../context/Contexto.jsx';
import VistaInicio from '../componentes/Inicio.jsx';
import VistaClientes from '../componentes/Clientes.jsx';
import VistaCheckout from '../componentes/Checkout.jsx';
import VistaExpedientes from '../componentes/Expedientes.jsx';

export function Inicio() {
  const { clientes, operaciones, limpiarAvisos } = useContext(Contexto);
  const navegar = useNavigate();

  function abrir(datos = {}) {
    limpiarAvisos();
    navegar('/checkout', { state: datos });
  }

  return <VistaInicio clientes={clientes} operaciones={operaciones} abrir={abrir} />;
}

export function Clientes() {
  const { clientes, guardarCliente, eliminar, ocupado, limpiarAvisos } = useContext(Contexto);
  const navegar = useNavigate();

  function abrir(datos) {
    limpiarAvisos();
    navegar('/checkout', { state: datos });
  }

  return <VistaClientes clientes={clientes} guardar={guardarCliente}
    eliminar={eliminar} abrir={abrir} ocupado={ocupado} />;
}

export function Checkout() {
  const { clientes, nuevaOperacion, ocupado, limpiarAvisos } = useContext(Contexto);
  const { state, key } = useLocation();
  const navegar = useNavigate();

  function enviar(datos) {
    nuevaOperacion(datos).then(operacion => {
      if (operacion) navegar('/expedientes', { state: { id: operacion.id } });
    });
  }

  function aClientes() {
    limpiarAvisos();
    navegar('/clientes');
  }

  return <VistaCheckout key={key} clientes={clientes} inicial={state || {}}
    guardar={enviar} aClientes={aClientes} ocupado={ocupado} />;
}

export function Expedientes() {
  const { operaciones, guardarDecision, ocupado } = useContext(Contexto);
  const { state } = useLocation();

  return <VistaExpedientes operaciones={operaciones} inicial={state?.id ?? null}
    guardar={guardarDecision} ocupado={ocupado} />;
}
