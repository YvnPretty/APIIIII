const ClienteFila = ({ cliente, editar, abrir, borrar, ocupado }) => (
  <article className="fila">
    <div>
      <b>{cliente.nombre}</b>
      <small>{cliente.alias} · {cliente.historialInterno?.operaciones ?? 0} operación(es)</small>
    </div>
    <div className="botones">
      <button onClick={() => editar(cliente)}>Editar</button>
      <button onClick={() => abrir({ clienteId: cliente.id })}>Operación</button>
      <button onClick={() => borrar(cliente)} disabled={ocupado}>Eliminar</button>
    </div>
  </article>
);

export default ClienteFila;
