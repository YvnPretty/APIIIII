import {Campo} from './Comunes.jsx';

export default function Articulo({datos, cambiar}) {
  return <>
    <Campo label="Artículo">
      <input name="articulo" required minLength="3" maxLength="100"
        value={datos.articulo} onChange={cambiar} />
    </Campo>
    <Campo label="Condición">
      <select name="condicion" value={datos.condicion} onChange={cambiar}>
        <option value="COMO_NUEVO">Como nuevo</option>
        <option value="BUENO">Bueno</option>
        <option value="REGULAR">Regular</option>
      </select>
    </Campo>
    <Campo label="Avalúo (MXN)">
      <input name="avaluo" type="number" required min="1" max="100000"
        step=".01" value={datos.avaluo} onChange={cambiar} />
    </Campo>
  </>;
}
