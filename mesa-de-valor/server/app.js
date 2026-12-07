import express from 'express';
import {randomBytes,randomUUID,scryptSync,timingSafeEqual,createHmac} from 'node:crypto';
import {archivoLocal,Conflicto} from './almacen.js';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const tipologias=['COMPRA','EMPENO','CREDITO'];
const condiciones=['COMO_NUEVO','BUENO','REGULAR'];
const claveOk=x=>typeof x==='string'&&x.length>=12&&x.length<=120;
const texto=(x,max,min=1)=>typeof x==='string'&&x.trim().length>=min&&x.trim().length<=max;
const dinero=x=>Number.isSafeInteger(x)&&x>=100&&x<=10_000_000;
const hora=()=>new Date().toISOString();

export function createApp({ archivo=process.env.DEMO_DB??fileURLToPath(new URL('../data/mesa.json',import.meta.url)), usuario, clave, almacen, secretoSesion, seguro=false, nombreCookie='mesa' }={}){
  if(!texto(usuario,64,3)||!claveOk(clave))throw Error('Configura DEMO_USUARIO y DEMO_CLAVE.');
  if(seguro&&(!secretoSesion||secretoSesion.length<32))throw Error('Configura MESA_SESSION_SECRET antes de publicar.');
  const guardarEn=almacen??archivoLocal(archivo);
  const llave=secretoSesion??randomBytes(32);
  const sign=data=>createHmac('sha256',llave).update(data).digest('base64url');
  const salt=randomBytes(16),hash=scryptSync(clave,salt,32);
  const intentos=new Map();
  const app=express(),api=express.Router();
  app.disable('x-powered-by');
  app.use(express.json({limit:'16kb'}));
  app.use('/api',(_q,r,n)=>{r.set('Cache-Control','no-store');n();});
  api.use((q,r,n)=>{
    const o=q.get('Origin');
    if(['POST','PUT','PATCH','DELETE'].includes(q.method)&&o){
      try{ if(new URL(o).host!==q.get('Host')) return r.status(403).json({error:'Origen no permitido.'}); }
      catch{return r.status(403).json({error:'Origen inválido.'});}
    }
    n();
  });
  function token(q){const prefijo=nombreCookie+'=';return (q.headers.cookie??'').split(';').map(v=>v.trim()).find(v=>v.startsWith(prefijo))?.slice(prefijo.length);}
  const ttl=4*60*60*1000;
  const opciones={httpOnly:true,sameSite:'strict',secure:seguro,path:'/',maxAge:ttl};
  const fail=(r,s,error)=>r.status(s).json({error});
  api.post('/auth/login',async(q,r)=>{
    const ip=q.ip;
    const ahora=Date.now();
    for(const [k,v] of intentos)if(v.hasta<ahora)intentos.delete(k);
    const ficha=intentos.get(ip)??{n:0,hasta:ahora+15*60*1000};
    if(ficha.n>=8)return fail(r,429,'Demasiados intentos. Vuelve a intentar más tarde.');
    if(q.body?.usuario!==usuario||!claveOk(q.body?.clave)||!timingSafeEqual(scryptSync(q.body.clave,salt,32),hash)){
      ficha.n++;intentos.set(ip,ficha);return fail(r,401,'Usuario o contraseña incorrectos.');
    }
    intentos.delete(ip);
    const data=String(ahora+ttl)+'-'+randomBytes(24).toString('hex');
    const t=data+'.'+sign(data);
    const snap=await guardarEn.leer();
    const sesiones=Object.fromEntries(Object.entries(snap.db.sesiones??{}).filter(([,vence])=>vence>ahora).slice(-30));
    if(token(q))delete sesiones[sign(token(q))];
    sesiones[sign(t)]=ahora+ttl;
    await guardarEn.guardar({...snap.db,sesiones},snap.etag);
    r.cookie(nombreCookie,t,opciones).json({usuario});
  });
  api.use(async(q,r,n)=>{
    const t=token(q)??'';
    const [d,f]=t.split('.');
    const m=/^([0-9]{13})-[0-9a-f]{48}$/.exec(d??'');
    const ver=Buffer.from(f??'','base64url');
    if(!m||Number(m[1])<Date.now()||ver.length!==32||!timingSafeEqual(ver,Buffer.from(sign(d),'base64url')))return fail(r,401,'Inicia sesión para continuar.');

    q.estado=await guardarEn.leer();
    if(!(q.estado.db.sesiones?.[sign(t)]>Date.now()))return fail(r,401,'Inicia sesión para continuar.');
    q.operador=usuario;n();
  });
  api.get('/auth/sesion',(_q,r)=>r.json({usuario}));
  api.post('/auth/logout',async(q,r)=>{
    const sesiones={...(q.estado.db.sesiones??{})};
    delete sesiones[sign(token(q))];
    await guardarEn.guardar({...q.estado.db,sesiones},q.estado.etag);
    r.clearCookie(nombreCookie,{...opciones,maxAge:undefined}).sendStatus(204);
  });
  const guardar=(q,proximo)=>guardarEn.guardar(proximo,q.estado.etag);
  function verCliente(c,db){
    const relacionadas=db.operaciones.filter(x=>x.clienteId===c.id);
    const historialInterno={
      operaciones:relacionadas.length, enRevision:relacionadas.filter(x=>x.estado==='EN_REVISION').length,
      aprobadas:relacionadas.filter(x=>x.estado==='APROBADA').length, rechazadas:relacionadas.filter(x=>x.estado==='RECHAZADA').length,
    };
    return {...c,historialInterno};
  }
  api.get('/clientes',(q,r)=>r.json(q.estado.db.clientes.map(c=>verCliente(c,q.estado.db))));
  api.get('/clientes/:id',(q,r)=>{const db=q.estado.db;const c=db.clientes.find(x=>x.id===q.params.id);if(!c)return fail(r,404,'Cliente no encontrado.');r.json(verCliente(c,db));});
  function cliente(b){
    if(!texto(b?.nombre,90,2)||!texto(b?.alias,30,2))return null;
    return {nombre:b.nombre.trim(),alias:b.alias.trim()};
  }
  api.post('/clientes',async(q,r)=>{
    const db=q.estado.db;
    const c=cliente(q.body);if(!c)return fail(r,400,'Completa nombre y referencia del cliente.');
    if(db.clientes.length>=300)return fail(r,409,'Se alcanzó el límite del proyecto académico.');
    if(db.clientes.some(x=>x.alias.toLowerCase()===c.alias.toLowerCase()))return fail(r,409,'Esa referencia ya está registrada.');
    const alta={id:randomUUID(),...c,creadoEn:hora()};
    await guardar(q,{...db,clientes:[alta,...db.clientes]});r.status(201).json(verCliente(alta,db));
  });
  api.put('/clientes/:id',async(q,r)=>{
    const db=q.estado.db;
    const prev=db.clientes.find(x=>x.id===q.params.id);if(!prev)return fail(r,404,'Cliente no encontrado.');
    const c=cliente(q.body);if(!c)return fail(r,400,'Datos inválidos.');
    if(db.clientes.some(x=>x.id!==prev.id&&x.alias.toLowerCase()===c.alias.toLowerCase()))return fail(r,409,'Esa referencia ya está registrada.');
    const actual={...prev,...c,actualizadoEn:hora()};
    await guardar(q,{...db,clientes:db.clientes.map(x=>x.id===actual.id?actual:x)});r.json(verCliente(actual,db));
  });
  api.delete('/clientes/:id',async(q,r)=>{
    const db=q.estado.db;
    if(!db.clientes.some(x=>x.id===q.params.id))return fail(r,404,'Cliente no encontrado.');
    if(db.operaciones.some(x=>x.clienteId===q.params.id))return fail(r,409,'Este cliente tiene operaciones. No se puede borrar su historial.');
    await guardar(q,{...db,clientes:db.clientes.filter(x=>x.id!==q.params.id)});r.sendStatus(204);
  });
  api.get('/operaciones',(q,r)=>r.json(q.estado.db.operaciones));
  api.post('/operaciones',async(q,r)=>{
    const db=q.estado.db;
    const b=q.body??{}, c=db.clientes.find(x=>x.id===b.clienteId), producto=b.tipo!=='CREDITO';
    if(!c||!tipologias.includes(b.tipo)||!dinero(b.montoCentavos)||!texto(b.nota,240,0))return fail(r,400,'Selecciona cliente y tipo; indica un monto válido.');
    if(producto&&(!texto(b.articulo,100,3)||!condiciones.includes(b.condicion)||!dinero(b.avaluoCentavos)))return fail(r,400,'Faltan artículo, condición y avalúo.');
    if(producto&&b.montoCentavos>b.avaluoCentavos)return fail(r,422,'En esta simulación, el monto no puede superar el avalúo.');
    if(db.operaciones.length>=1000)return fail(r,409,'Se alcanzó el límite del proyecto académico.');
    const op={id:randomUUID(),tipo:b.tipo,clienteId:c.id,cliente:c.nombre,historialAlRegistro:verCliente(c,db).historialInterno,
      montoCentavos:b.montoCentavos,articulo:producto?b.articulo.trim():null,condicion:producto?b.condicion:null,avaluoCentavos:producto?b.avaluoCentavos:null,
      nota:b.nota.trim(),estado:'EN_REVISION',creadaEn:hora(),operador:q.operador,decision:null};
    await guardar(q,{...db,operaciones:[op,...db.operaciones]});r.status(201).json(op);
  });
  api.post('/operaciones/:id/decision',async(q,r)=>{
    const db=q.estado.db;
    const op=db.operaciones.find(x=>x.id===q.params.id);
    if(!op)return fail(r,404,'Operación no encontrada.');
    if(op.estado!=='EN_REVISION')return fail(r,409,'Esta operación ya tiene una decisión.');
    const {resultado,motivo}=q.body??{};
    if(!['APROBADA','RECHAZADA'].includes(resultado)||!texto(motivo,240,5))return fail(r,400,'Escoge resultado y escribe un motivo de al menos cinco caracteres.');
    const final={...op,estado:resultado,decision:{motivo:motivo.trim(),operador:q.operador,fecha:hora()}};
    await guardar(q,{...db,operaciones:db.operaciones.map(x=>x.id===op.id?final:x)});r.json(final);
  });
  api.use((_q,r)=>fail(r,404,'Ruta no encontrada.'));
  app.use('/api',api);
  const dist=fileURLToPath(new URL('../dist/',import.meta.url));
  app.use(express.static(dist));
  app.get('/',(_q,r)=>r.sendFile(resolve(dist,'index.html')));
  app.use((e,_q,r,_n)=>{if(e instanceof Conflicto)return fail(r,409,'Hubo otro cambio. Recarga e inténtalo de nuevo.');if(e.type==='entity.parse.failed')return fail(r,400,'JSON inválido.');if(e.status===413)return fail(r,413,'Solicitud demasiado grande.');console.error(e.message);return fail(r,500,'No se pudo guardar el cambio.');});
  return app;
}

