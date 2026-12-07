import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProveedorMesa } from './context/Contexto.jsx';
import Login from './pages/Login.jsx';
import Panel from './pages/Panel.jsx';
import { Inicio, Clientes, Checkout, Expedientes } from './pages/Paginas.jsx';
import RutasPrivadas from './routes/RutasPrivadas.jsx';
import RutasPublicas from './routes/RutasPublicas.jsx';

function App() {
  return (
    <BrowserRouter>
      <ProveedorMesa>
        <Routes>
          <Route element={<RutasPublicas />}>
            <Route path="/login" element={<Login />} />
          </Route>
          <Route element={<RutasPrivadas />}>
            <Route element={<Panel />}>
              <Route index element={<Inicio />} />
              <Route path="/clientes" element={<Clientes />} />
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/expedientes" element={<Expedientes />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </ProveedorMesa>
    </BrowserRouter>
  );
}

export default App;
