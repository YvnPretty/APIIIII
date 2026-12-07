import { useEffect, useRef, useState } from 'react';
import VideoYouTube from './VideoYouTube.jsx';
import { BASE } from './api.js';

const ORIGEN = BASE.replace(/\/api\/productos$/, '');
const VACIO = { titulo:'', artista:'', genero:'', audioUrl:'' };
const urlAudio = url => url.startsWith('/') ? ORIGEN + url : url;
const fmt = segundos => Number.isFinite(segundos) ? Math.floor(segundos/60)+':'+String(Math.floor(segundos%60)).padStart(2,'0') : '0:00';

async function api(ruta, method='GET', datos, signal) {
  const r=await fetch(ORIGEN+'/api'+ruta,{method,signal,cache:'no-store',...(datos===undefined?{}:{headers:{'Content-Type':'application/json'},body:JSON.stringify(datos)})});
  if(r.status===204)return null;
  const j=await r.json();
  if(!r.ok)throw Error(j.error||'No se pudo completar la operación');
  return j;
}

export default function App() {
  const [pistas, setPistas] = useState([]);
  const [form, setForm] = useState(VACIO);
  const [editando, setEditando] = useState(null);
  const [actual, setActual] = useState(null);
  const [suena, setSuena] = useState(false);
  const [progreso, setProgreso] = useState(0);
  const [duracion, setDuracion] = useState(0);
  const [buscar, setBuscar] = useState('');
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [videoAviso,setVideoAviso]=useState('');
  const video=useRef(null), formato=useRef('audio');
  const [tft, setTft] = useState('En espera');
  const audio=useRef(null), activa=useRef(null), enCambio=useRef(false), cola=useRef(Promise.resolve());
  const pista=pistas.find(x=>x.id===actual);
  const visibles=pistas.filter(x=>[x.titulo,x.artista,x.genero].some(v=>v.toLowerCase().includes(buscar.trim().toLowerCase())));

  useEffect(()=>{
    const control=new AbortController();
    api('/pistas','GET',undefined,control.signal).then(setPistas).catch(e=>{
      if(!control.signal.aborted)setError(e.message);
    }).finally(()=>{if(!control.signal.aborted)setCargando(false);});
    return ()=>control.abort();
  },[]);

  useEffect(()=>{
    if(!pista?.videoId)return;
    const token=requestAnimationFrame(()=>document.querySelector('#video-oficial')?.scrollIntoView({
      block:'nearest',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'
    }));
    return ()=>cancelAnimationFrame(token);
  },[pista?.videoId]);

  function sincronizar(pistaId,estado){
    setTft('Sincronizando…');
    cola.current=cola.current.then(()=>api('/reproduccion','PUT',{pistaId,estado}))
      .then(()=>setTft('Estado disponible para la TFT'),()=>setTft('Sin conexión con la API'));
  }
  function iniciar(p){
    if(!p)return;
    setError('');setVideoAviso('');
    const a=audio.current;
    if(p.proveedor==='youtube'){
      formato.current='youtube';
      a.pause();
      if(activa.current!==p.id){
        activa.current=p.id;setActual(p.id);setSuena(false);setProgreso(0);setDuracion(0);
        sincronizar(p.id,'pausado');
      }else video.current?.playVideo();
      return;
    }
    if(formato.current==='youtube')video.current?.pauseVideo();
    formato.current='audio';
    if(activa.current!==p.id) {
      enCambio.current=true;activa.current=p.id;setActual(p.id);
      setProgreso(0);setDuracion(0);setSuena(false);
      a.src=urlAudio(p.audioUrl);
    }
    a.play().catch(()=>{
      if(activa.current===p.id && a.paused){
        enCambio.current=false;
        setError('No se pudo reproducir el audio. Verifica que el enlace sea directo.');
        sincronizar(p.id,'pausado');
      }
    });
  }
  function alternar(){
    if(suena){if(formato.current==='youtube')video.current?.pauseVideo();else audio.current.pause();}
    else iniciar(pista??pistas[0]);
  }
  function mover(delta){
    if(!pistas.length)return;
    const i=pistas.findIndex(p=>p.id===activa.current);
    iniciar(i<0?pistas[0]:pistas[(i+delta+pistas.length)%pistas.length]);
  }
  function fin(){
    if(pistas.length>1)mover(1);
    else {setSuena(false);sincronizar(activa.current,'pausado');}
  }
  function nuevo(){setEditando(null);setForm(VACIO);}
  function editar(p){setEditando(p.id);setForm({titulo:p.titulo,artista:p.artista,genero:p.genero,audioUrl:p.audioUrl});}
  async function guardar(e){
    e.preventDefault();setGuardando(true);setError('');setMensaje('');
    const id=editando, anterior=pistas.find(p=>p.id===id);
    try{
      const p=await api(id?'/pistas/'+id:'/pistas',id?'PUT':'POST',form);
      setPistas(prev=>id?prev.map(x=>x.id===p.id?p:x):[...prev,p]);
      if(id===activa.current&&anterior?.audioUrl!==p.audioUrl){
        if(formato.current==='youtube')video.current?.pauseVideo();
        activa.current=null;setActual(null);audio.current.pause();audio.current.removeAttribute('src');audio.current.load();
        setSuena(false);setProgreso(0);setDuracion(0);sincronizar(null,'detenido');
      }
      setMensaje(id?'Pista actualizada.':'Pista agregada.');nuevo();
    }catch(e){setError(e.message);}
    finally{setGuardando(false);}
  }
  async function quitar(p){
    if(!window.confirm('¿Quitar “'+p.titulo+'” de tu biblioteca?'))return;
    setGuardando(true);setError('');setMensaje('');
    try{
      await api('/pistas/'+p.id,'DELETE');setPistas(prev=>prev.filter(x=>x.id!==p.id));
      if(activa.current===p.id){
        activa.current=null;setActual(null);video.current?.pauseVideo();audio.current.pause();audio.current.removeAttribute('src');audio.current.load();setSuena(false);setProgreso(0);setDuracion(0);sincronizar(null,'detenido');
      }
      if(editando===p.id)nuevo();setMensaje('Pista eliminada.');
    }catch(e){setError(e.message);}finally{setGuardando(false);}
  }
  return <main className="marco">
    <header className="mast"><div className="marca"><b>◉</b><span>API PROPIA <small>ESTUDIO SONORO</small></span></div><a href={ORIGEN+'/api/pistas'} target="_blank" rel="noreferrer">Ver API JSON ↗</a></header>
    <section className="hero"><div><p className="sobre">AUDIO / CRUD / ESP32</p><h1>Tu biblioteca.<br/>Tu reproductor.</h1><p className="bajada">Organiza tus pistas y escúchalas desde el navegador. La TFT recibe solo el estado de reproducción.</p></div><div className={'vinilo'+(suena?' gira':'')} aria-hidden="true"><span>AP</span></div></section>
    <section className="player" aria-label="Reproductor"><div className="info"><span className="sobre">{suena?'REPRODUCIENDO':'REPRODUCTOR'}</span><b>{pista?.titulo??'Elige una pista'}</b><small>{pista?.artista??'Tu biblioteca está lista'}</small></div><div className="playbox"><div className="keys"><button type="button" aria-label="Anterior" disabled={!pistas.length} onClick={()=>mover(-1)}>⏮</button><button className="play" type="button" onClick={alternar} disabled={!pistas.length}>{suena?'Pausar':'Reproducir'}</button><button type="button" aria-label="Siguiente" disabled={!pistas.length} onClick={()=>mover(1)}>⏭</button></div>{pista?.proveedor==='youtube'?<p className="video-hint">Usa la barra del video para adelantar.</p>:<label className="seek"><span>{fmt(progreso)}</span><input aria-label="Posición de reproducción" type="range" min="0" max={duracion||1} step=".05" value={Math.min(progreso,duracion||1)} disabled={!duracion} onChange={e=>{audio.current.currentTime=+e.target.value;setProgreso(+e.target.value);}}/><span>{fmt(duracion)}</span></label>}</div><div className="indicador"><span>TFT</span><small>{tft}</small></div></section>
    <audio ref={audio} preload="metadata" onLoadedMetadata={e=>setDuracion(e.currentTarget.duration)} onTimeUpdate={e=>setProgreso(e.currentTarget.currentTime)} onPlaying={()=>{if(formato.current!=='audio')return;enCambio.current=false;setSuena(true);if(activa.current)sincronizar(activa.current,'reproduciendo');}} onPause={e=>{if(formato.current==='audio'&&!enCambio.current&&!e.currentTarget.ended&&activa.current){setSuena(false);sincronizar(activa.current,'pausado');}}} onEnded={()=>{if(formato.current==='audio')fin();}}/>
    {pista?.proveedor==='youtube'&&<section id="video-oficial" className="video-panel" aria-label="Reproductor oficial de YouTube">
      <div className="video-top"><b>Reproductor oficial de YouTube</b><a href={pista.audioUrl} target="_blank" rel="noreferrer">Abrir en YouTube ↗</a></div>
      <VideoYouTube key={pista.videoId} videoId={pista.videoId} titulo={pista.titulo} receptor={video}
        listo={()=>setVideoAviso('')} autoplayBloqueado={()=>setVideoAviso('Pulsa reproducir dentro del video.')}
        fallo={()=>{setSuena(false);setVideoAviso('YouTube no pudo reproducirlo aquí. Prueba «Abrir en YouTube».');if(activa.current===pista.id)sincronizar(pista.id,'pausado');}}
        estado={code=>{
          if(activa.current!==pista.id)return;
          if(code===1){setSuena(true);setVideoAviso('');sincronizar(pista.id,'reproduciendo');}
          else if(code===2){setSuena(false);sincronizar(pista.id,'pausado');}
          else if(code===0)fin();
        }}/>
      {videoAviso&&<p className="video-hint" role="status">{videoAviso}</p>}
    </section>}
    {pista?.fuente&&pista?.licencia&&<p className="video-hint">Audio: <a href={pista.fuente} target="_blank" rel="noreferrer">{pista.artista}</a> · <a href={pista.licencia} target="_blank" rel="noreferrer">CC BY 4.0</a></p>}
    <div className="avisos" aria-live="polite">{error&&<p className="err" role="alert">{error}</p>}{mensaje&&<p>{mensaje}</p>}</div>
    <div className="dos">
      <section className="panel" aria-labelledby="t-bib"><div className="cabeza"><div><p className="sobre">01 / BIBLIOTECA</p><h2 id="t-bib">Tus pistas</h2></div><label className="busca"><span>Buscar</span><input value={buscar} onChange={e=>setBuscar(e.target.value)} placeholder="Título, artista o género"/></label></div>
        <ol>{visibles.map(p=><li key={p.id} className={p.id===actual?'active':''}><button type="button" className="play-icon" aria-label={'Reproducir '+p.titulo} onClick={()=>iniciar(p)}>▶</button><div><b>{p.titulo}</b><small>{p.artista} · {p.genero}{p.proveedor==='youtube'?' · YouTube':p.licencia?' · CC BY 4.0':''}</small></div><div className="acciones"><button type="button" onClick={()=>editar(p)}>Editar</button><button type="button" className="del" disabled={guardando} onClick={()=>quitar(p)}>Eliminar</button></div></li>)}</ol>
        {!visibles.length&&<p className="empty">{cargando?'Consultando API…':buscar?'No hay coincidencias.':'Todavía no hay pistas.'}</p>}</section>
      <section className="panel" aria-labelledby="formtitle"><p className="sobre">02 / CATÁLOGO</p><h2 id="formtitle">{editando?'Editar pista':'Agregar pista'}</h2>
        <form onSubmit={guardar}>{[['titulo','Título',90],['artista','Artista',72],['genero','Género',40],['audioUrl','URL del audio',768]].map(([key,label,max])=><label key={key}>{label}<input maxLength={max} autoComplete="off" required name={key} value={form[key]} placeholder={key==='audioUrl'?'https://…/audio.mp3 o YouTube':''} onChange={e=>setForm({...form,[key]:e.target.value})}/></label>)}<p className="hint">Acepta videos públicos de YouTube o enlaces directos a audios autorizados.</p><button type="submit" className="play" disabled={guardando}>{guardando?'Guardando…':editando?'Guardar cambios':'Agregar a la biblioteca'}</button>{editando&&<button type="button" onClick={nuevo}>Cancelar</button>}</form></section>
    </div>
    <footer>React + Vite en el cliente · Node.js + Express en la API <a href={ORIGEN+'/api/reproduccion'} target="_blank" rel="noreferrer">Ver estado para ESP32 ↗</a></footer>
  </main>;
}

