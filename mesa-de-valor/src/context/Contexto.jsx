import { createContext } from 'react';
import useMesa from '../useMesa.js';

export const Contexto = createContext(null);

export function ProveedorMesa({ children }) {
  const mesa = useMesa();

  return (
    <Contexto.Provider value={mesa}>
      {children}
    </Contexto.Provider>
  );
}
