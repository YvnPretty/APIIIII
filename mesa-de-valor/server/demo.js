import {fileURLToPath} from 'node:url';
import {createApp} from './app.js';

// Credenciales públicas de la práctica local: no se usan en Vercel.
if(process.env.VERCEL || process.env.NODE_ENV==='production'){
  throw Error('El modo de prueba solo puede ejecutarse en local.');
}
const port=Number(process.env.MESA_DEMO_PORT??3023);
if(!Number.isInteger(port)||port<0||port>65535)throw Error('MESA_DEMO_PORT no es un puerto válido.');
const server=createApp({
  archivo:fileURLToPath(new URL('../data/demo.json',import.meta.url)),
  usuario:'operador-demo',
  clave:'MesaDemo-2026',
  nombreCookie:'mesa_demo',
}).listen(port,'127.0.0.1',()=>console.log('Mesa de Valor · demo local: http://127.0.0.1:'+server.address().port+'/'));
