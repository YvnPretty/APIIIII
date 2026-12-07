import {createApp} from '../server/app.js';
import {nube} from '../server/blob.js';
const app=createApp({
  usuario:process.env.DEMO_USUARIO,
  clave:process.env.DEMO_CLAVE,
  secretoSesion:process.env.MESA_SESSION_SECRET,
  seguro:true,
  almacen:nube,
});
export default function handler(req,res){
  const url=new URL(req.url,'http://internal.invalid');
  if(url.pathname==='/api/mesa'){
    const destino=url.searchParams.get('dest');
    if(!destino||!(/^[a-zA-Z0-9_/-]+$/.test(destino)))return res.status(404).json({error:'Ruta no encontrada.'});
    req.url='/api/'+destino;
  }
  return app(req,res);
}
