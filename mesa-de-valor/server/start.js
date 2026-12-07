import {createApp} from './app.js';
const port=Number(process.env.PORT||3022);
createApp({usuario:process.env.DEMO_USUARIO,clave:process.env.DEMO_CLAVE}).listen(port,'127.0.0.1',()=>console.log('Mesa de Valor disponible en http://localhost:'+port));
