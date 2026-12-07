import { useContext, useState } from 'react';
import { Contexto } from '../context/Contexto.jsx';
import { Avisos, Campo } from '../componentes/Comunes.jsx';

function Login() {
  const { entrar, ocupado, error } = useContext(Contexto);
  const [datos, setDatos] = useState({usuario: '', clave: ''});
  const cambiar = event => setDatos({...datos, [event.target.name]: event.target.value});

  function enviar(event) {
    event.preventDefault();
    entrar(datos);
  }

  return <main className="login">
    <section className="intro">
      <p className="eyebrow">MESA DE OPERACIONES / PROYECTO ACADÉMICO</p>
      <h1>Mesa<br />de Valor<span>.</span></h1>
      <p>Compra directa, empeño y revisión de crédito desde una sola sesión.</p>
      <div className="ticker">▰▰▱▰▱<span> ENTORNO ACADÉMICO</span></div>
    </section>
    <section className="panel loginbox">
      <p className="eyebrow">ACCESO DE EMPLEADO</p>
      <h2>Inicia sesión</h2>
      <Avisos error={error} />
      <form onSubmit={enviar}>
        <Campo label="Usuario">
          <input name="usuario" autoComplete="username" required value={datos.usuario} onChange={cambiar} />
        </Campo>
        <Campo label="Contraseña">
          <input name="clave" type="password" autoComplete="current-password" required
            value={datos.clave} onChange={cambiar} />
        </Campo>
        <button className="primary" disabled={ocupado}>
          {ocupado ? 'Validando…' : 'Entrar a la mesa'}
        </button>
      </form>
      <p className="tiny">No hay consultas a Buró ni pagos en línea.</p>
    </section>
  </main>;
}

export default Login;
