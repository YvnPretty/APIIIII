import React,{useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import './ui.css';

const tipo={COMPRA:'Compra directa',EMPENO:'Empeño con garantía',CREDITO:'Solicitud de crédito'};
const estado={EN_REVISION:'En revisión',APROBADA:'Aprobada en revisión',RECHAZADA:'Rechazada en revisión'};
const detalle={COMPRA:'La tienda compra el artículo. No se registra un préstamo.',EMPENO:'El cliente deja un artículo como garantía de un préstamo.',CREDITO:'Revisión manual con el historial que se ha registrado aquí. No se consulta Buró ni se calcula elegibilidad.'};
const MXN=new Intl.NumberFormat('es-MX',{style:'currency',currency:'MXN'});
const monto=x=>MXN.format(x/100);
const nuevoCliente={nombre:'',alias:''};
const nuevaOp={clienteId:'',tipo:'EMPENO',articulo:'',condicion:'BUENO',avaluo:'',monto:'',nota:''};
const nuevoDictamen={resultado:'APROBADA',motivo:''};
function centavos(v){return Math.round(Number(v)*100);}
const SESION='mesa:sesion';
async function api(path,method='GET',body){
 const headers={};
 const token=sessionStorage.getItem(SESION);
 if(token)headers.Authorization='Bearer '+token;
 if(path==='/auth/login')headers['X-Mesa-Sesion']='navegador';
 if(body!==undefined)headers['Content-Type']='application/json';
 const r=await fetch('/api'+path,{method,credentials:'same-origin',headers,...(body!==undefined?{body:JSON.stringify(body)}:{})});
 if(r.status===204){if(path==='/auth/logout')sessionStorage.removeItem(SESION);return null;}
 const j=await r.json();
 if(!r.ok){
   if(r.status===401)sessionStorage.removeItem(SESION);
   const e=Error(j.error);e.status=r.status;throw e;
 }
 if(path==='/auth/login'&&j.tokenSesion)sessionStorage.setItem(SESION,j.tokenSesion);
 return j;
}
function Campo({label,children}){return <label className="campo"><span>{label}</span>{children}</label>}
function App(){
 const [usuario,setUsuario]=useState(null),[cargando,setCargando]=useState(true),[tab,setTab]=useState('inicio');
 const [login,setLogin]=useState({usuario:'',clave:''});
 const [clientes,setClientes]=useState([]),[operaciones,setOperaciones]=useState([]);
 const [cliente,setCliente]=useState(nuevoCliente),[editando,setEditando]=useState(null),[busqueda,setBusqueda]=useState('');
 const [operacion,setOperacion]=useState(nuevaOp),[resumen,setResumen]=useState(false);
 const [decidiendo,setDecidiendo]=useState(null),[decision,setDecision]=useState(nuevoDictamen);
 const [ocupado,setOcupado]=useState(false),[error,setError]=useState(''),[ok,setOk]=useState('');
 const [filtro,setFiltro]=useState('TODAS');
 const clienteActual=clientes.find(c=>c.id===operacion.clienteId);
 const visibles=clientes.filter(c=>(c.nombre+' '+c.alias).toLowerCase().includes(busqueda.toLowerCase()));
 const vistas=operaciones.filter(o=>filtro==='TODAS'||o.estado===filtro);
 const enRevision=operaciones.filter(o=>o.estado==='EN_REVISION').length;
 const aprobadas=operaciones.filter(o=>o.estado==='APROBADA').length;

 useEffect(()=>{let activo=true;api('/auth/sesion').then(x=>{if(activo)setUsuario(x.usuario)}).catch(()=>{}).finally(()=>{if(activo)setCargando(false)});return()=>{activo=false}},[]);
 useEffect(()=>{if(!usuario)return;let activo=true;Promise.all([api('/clientes'),api('/operaciones')]).then(([c,o])=>{if(activo){setClientes(c);setOperaciones(o)}}).catch(e=>{if(activo){setError(e.message);if(e.status===401)setUsuario(null)}});return()=>{activo=false}},[usuario]);
 const cp=(k,v)=>setCliente({...cliente,[k]:v});
 const op=(k,v)=>{setOperacion({...operacion,[k]:v});setResumen(false)};
 const cambio=t=>{setTab(t);setError('');setOk('');setResumen(false)};
 async function accion(f){setOcupado(true);setError('');setOk('');try{await f()}catch(e){setError(e.message||'No se pudo completar.');if(e.status===401&&usuario)setUsuario(null)}finally{setOcupado(false)}}
 function entrar(e){e.preventDefault();accion(async()=>{const a=await api('/auth/login','POST',login);setLogin({usuario:'',clave:''});setUsuario(a.usuario);cambio('inicio')});}
 function salir(){accion(async()=>{await api('/auth/logout','POST',{});setUsuario(null);setClientes([]);setOperaciones([])});}
 function alta(e){e.preventDefault();accion(async()=>{
  const a=await api(editando?'/clientes/'+editando:'/clientes',editando?'PUT':'POST',cliente);
  setClientes(xs=>editando?xs.map(x=>x.id===a.id?a:x):[a,...xs]);
  setOk(editando?'Cliente actualizado.':'Cliente registrado.');setEditando(null);setCliente(nuevoCliente);
 });}
 function borra(c){if(!confirm('¿Eliminar el registro de '+c.nombre+'?'))return;accion(async()=>{await api('/clientes/'+c.id,'DELETE');setClientes(xs=>xs.filter(x=>x.id!==c.id));if(editando===c.id){setEditando(null);setCliente(nuevoCliente)}setOk('Cliente eliminado.')});}
 function abrirCon(c){setOperacion({...nuevaOp,clienteId:c.id});cambio('checkout')}
 function validarOp(e){
  e.preventDefault();setError('');
  if(!clienteActual){setError('Selecciona un cliente.');return;}
  if(operacion.tipo!=='CREDITO'&&centavos(operacion.monto)>centavos(operacion.avaluo)){setError('El monto no puede superar el avalúo de demostración.');return;}
  setResumen(true);
 }
 function enviarOp(){accion(async()=>{
  const a=await api('/operaciones','POST',{...operacion,montoCentavos:centavos(operacion.monto),avaluoCentavos:operacion.tipo==='CREDITO'?null:centavos(operacion.avaluo)});
  setOperaciones(xs=>[a,...xs]);setClientes(await api('/clientes'));setOperacion(nuevaOp);setResumen(false);setFiltro('TODAS');setTab('expedientes');setDecidiendo(a.id);setDecision(nuevoDictamen);setOk('Operación enviada a revisión. No se movió dinero.');
 });}
 function dictaminar(e,o){e.preventDefault();accion(async()=>{
  const a=await api('/operaciones/'+o.id+'/decision','POST',decision);
  setOperaciones(xs=>xs.map(x=>x.id===a.id?a:x));setClientes(await api('/clientes'));setDecidiendo(null);setDecision(nuevoDictamen);setOk('Decisión guardada en el expediente.');
 });}

 if(cargando)return <main className="login">Cargando Mesa de Valor…</main>;
 if(!usuario)return <main className="login">
    <section className="intro"><p className="eyebrow">SIMULADOR / MESA DE OPERACIONES</p><h1>Mesa<br/>de Valor<span>.</span></h1><p>Compra directa, empeño y revisión de crédito desde una sola sesión.</p><div className="ticker">▰▰▱▰▱<span> ENTORNO ACADÉMICO</span></div></section>
    <section className="panel loginbox"><p className="eyebrow">ACCESO DE EMPLEADO</p><h2>Inicia sesión</h2><p className="muted">Usa tu cuenta de operador.</p>
      {error&&<p className="err" role="alert">{error}</p>}
      <form onSubmit={entrar}><Campo label="Usuario"><input autoComplete="username" required value={login.usuario} onChange={e=>setLogin({...login,usuario:e.target.value})}/></Campo>
        <Campo label="Contraseña"><input autoComplete="current-password" type="password" required value={login.clave} onChange={e=>setLogin({...login,clave:e.target.value})}/></Campo>
        <button className="primary" disabled={ocupado}>{ocupado?'Validando…':'Entrar a la mesa'}</button>
      </form>
      <p className="tiny">No hay conexión a Buró ni pagos en línea.</p>
    </section>
 </main>;

 return <div className="app"><header><a className="brand" href="#" onClick={e=>{e.preventDefault();cambio('inicio')}}><span>◆</span> Mesa de Valor</a><nav aria-label="Principal">
   {[['inicio','Resumen'],['clientes','Clientes'],['checkout','Nueva operación'],['expedientes','Expedientes']].map(([id,label])=><button key={id} className={tab===id?'current':''} onClick={()=>cambio(id)}>{label}</button>)}
 </nav><div className="account"><small>{usuario}</small><button onClick={salir}>Salir</button></div></header>
 <main className="content">
 <p className="eyebrow">MESA DE OPERACIONES / SIMULACIÓN ACADÉMICA</p>
 <div className="avisos" aria-live="polite">{error&&<p className="err" role="alert">{error}</p>}{ok&&<p className="ok">{ok}</p>}</div>
 {tab==='inicio'&&<>
  <section className="portada"><h1>Mesa de operaciones<span>.</span></h1><p>Registra al cliente, revisa una propuesta y guarda la decisión del operador.</p><button className="primary" onClick={()=>cambio('checkout')}>Nueva operación</button></section>
  <div className="metricas">{[['Clientes',clientes.length],['En revisión',enRevision],['Aprobadas (demo)',aprobadas]].map(([s,n])=><div key={s} className="panel"><small>{s}</small><strong>{n}</strong></div>)}</div>
  <div className="trio">{Object.keys(tipo).map(t=><button className="panel tarjeta" key={t} onClick={()=>{setOperacion({...nuevaOp,tipo:t});cambio('checkout')}}><span>{tipo[t]}</span><small>{detalle[t]}</small><b>Iniciar →</b></button>)}</div></>}
 {tab==='clientes'&&<><h1>Clientes<span>.</span></h1><div className="dos">
  <section className="panel"><h2>{editando?'Editar cliente':'Registrar cliente'}</h2><form onSubmit={alta}>
   <Campo label="Nombre del cliente"><input required maxLength="90" value={cliente.nombre} onChange={e=>cp('nombre',e.target.value)} placeholder="Nombre y apellido"/></Campo>
   <Campo label="Referencia"><input required maxLength="30" value={cliente.alias} onChange={e=>cp('alias',e.target.value)} placeholder="Ej. CL-001"/></Campo>
   <p className="tiny">El historial se forma con las operaciones que registres desde esta mesa.</p>
   <div className="botones"><button className="primary" disabled={ocupado}>{editando?'Guardar cambios':'Registrar cliente'}</button>{editando&&<button type="button" onClick={()=>{setEditando(null);setCliente(nuevoCliente)}}>Cancelar</button>}</div>
  </form></section>
  <section className="panel"><h2>Directorio</h2><Campo label="Buscar"><input type="search" value={busqueda} onChange={e=>setBusqueda(e.target.value)} placeholder="Nombre o referencia"/></Campo>
  {visibles.map(c=><article className="fila" key={c.id}><div><b>{c.nombre}</b><small>{c.alias} · {c.historialInterno?.operaciones??0} operación(es)</small></div>
  <div className="botones"><button onClick={()=>{setCliente({nombre:c.nombre,alias:c.alias});setEditando(c.id)}}>Editar</button><button onClick={()=>abrirCon(c)}>Operación</button><button onClick={()=>borra(c)} disabled={ocupado}>Eliminar</button></div></article>)}
  {!visibles.length&&<p className="muted">{busqueda?'No hay coincidencias.':'Registra a tu primer cliente.'}</p>}</section></div></>}
 {tab==='checkout'&&<><h1>Checkout<span>.</span></h1><p className="muted">01 Cliente → 02 Propuesta → 03 Revisión humana</p>
  {clientes.length===0?<section className="panel"><h2>Primero registra un cliente</h2><button className="primary" onClick={()=>cambio('clientes')}>Ir a clientes</button></section>:<div className="dos">
   <section className="panel"><h2>Datos de la operación</h2><form onSubmit={validarOp}>
    <Campo label="Cliente"><select required value={operacion.clienteId} onChange={e=>op('clienteId',e.target.value)}><option value="">Seleccionar</option>{clientes.map(c=><option value={c.id} key={c.id}>{c.nombre} · {c.alias}</option>)}</select></Campo>
    <Campo label="Tipo de operación"><select value={operacion.tipo} onChange={e=>op('tipo',e.target.value)}>{Object.entries(tipo).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></Campo>
    {operacion.tipo!=='CREDITO'&&<><Campo label="Artículo"><input required minLength="3" maxLength="100" value={operacion.articulo} onChange={e=>op('articulo',e.target.value)}/></Campo>
    <Campo label="Condición"><select value={operacion.condicion} onChange={e=>op('condicion',e.target.value)}><option value="COMO_NUEVO">Como nuevo</option><option value="BUENO">Bueno</option><option value="REGULAR">Regular</option></select></Campo>
    <Campo label="Avalúo (MXN)"><input required type="number" min="1" max="100000" step=".01" value={operacion.avaluo} onChange={e=>op('avaluo',e.target.value)}/></Campo></>}
    <Campo label="Monto de la propuesta (MXN)"><input required type="number" min="1" max="100000" step=".01" value={operacion.monto} onChange={e=>op('monto',e.target.value)}/></Campo>
    <Campo label="Notas de la operación"><textarea maxLength="240" value={operacion.nota} onChange={e=>op('nota',e.target.value)}/></Campo>
    <button className="primary" disabled={ocupado}>Revisar propuesta</button>
   </form></section>
   <section className="panel detalle"><p className="eyebrow">{resumen?'PROPUESTA LISTA PARA REVISIÓN':'VISTA PREVIA'}</p><h2>{tipo[operacion.tipo]}</h2><p>{detalle[operacion.tipo]}</p>
     <dl><div><dt>Cliente</dt><dd>{clienteActual?.nombre??'Sin seleccionar'}</dd></div>{operacion.tipo==='CREDITO'?<div><dt>Historial interno</dt><dd>{clienteActual?(clienteActual.historialInterno?.operaciones??0)+' operación(es) registradas':'No disponible'}</dd></div>:<div><dt>Artículo</dt><dd>{operacion.articulo||'No capturado'}</dd></div>}<div><dt>Monto de la propuesta</dt><dd>{monto(centavos(operacion.monto)||0)}</dd></div></dl>
     <p className="tiny">La plataforma no autoriza por sí sola. El operador registra una decisión de revisión; no se desembolsa dinero.</p>
     {resumen&&<button className="primary" onClick={enviarOp} disabled={ocupado}>Enviar a revisión</button>}
   </section></div>}</>}
 {tab==='expedientes'&&<><h1>Expedientes<span>.</span></h1><div className="filtro"><Campo label="Estado"><select value={filtro} onChange={e=>setFiltro(e.target.value)}><option value="TODAS">Todas</option>{Object.entries(estado).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></Campo></div>
  {!vistas.length&&<p className="muted">No hay operaciones en este estado.</p>}
  <div className="expedientes">{vistas.map(o=><article key={o.id} className="panel expediente">
   <div className="enc"><div><p className="eyebrow">{tipo[o.tipo]} / {o.id.slice(0,8).toUpperCase()}</p><h2>{o.cliente}</h2></div><span className={'chip '+o.estado}>{estado[o.estado]}</span></div>
   <p>{o.articulo??((o.historialAlRegistro?.operaciones??0)+' operación(es) al solicitar')} · <b>{monto(o.montoCentavos)}</b></p>
   {o.nota&&<p className="muted">{o.nota}</p>}
   {o.decision&&<p className="motivo"><b>Motivo:</b> {o.decision.motivo} · {o.decision.operador}</p>}
   {o.estado==='EN_REVISION'&&decidiendo!==o.id&&<button onClick={()=>{setDecidiendo(o.id);setDecision(nuevoDictamen)}}>Revisar expediente</button>}
   {o.estado==='EN_REVISION'&&decidiendo===o.id&&<form onSubmit={e=>dictaminar(e,o)}><Campo label="Decisión de revisión"><select value={decision.resultado} onChange={e=>setDecision({...decision,resultado:e.target.value})}><option value="APROBADA">Aprobar propuesta</option><option value="RECHAZADA">Rechazar propuesta</option></select></Campo>
   <Campo label="Motivo"><textarea required minLength="5" maxLength="240" value={decision.motivo} onChange={e=>setDecision({...decision,motivo:e.target.value})}/></Campo><button className="primary" disabled={ocupado}>Guardar decisión</button></form>}
  </article>)}</div></>}
 </main><footer>Simulación sin operaciones financieras reales · React, Vite y PHP</footer></div>;
}
createRoot(document.getElementById('root')).render(<App/>);

