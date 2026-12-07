import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync, renameSync } from 'node:fs';
import { dirname } from 'node:path';

const demos = [
  { id: 'demo-neon', titulo: 'Neón lento', artista: 'Laboratorio sonoro', genero: 'Ambient', audioUrl: '/api/audio/neon.wav' },
  { id: 'demo-pulso', titulo: 'Pulso de medianoche', artista: 'Laboratorio sonoro', genero: 'Electrónica', audioUrl: '/api/audio/pulso.wav' },
];
const reales = [
  { id:'cc-carefree', titulo:'Carefree', artista:'Kevin MacLeod', genero:'Instrumental', proveedor:'audio',
    audioUrl:'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Carefree.mp3',
    fuente:'https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1400037',
    licencia:'https://creativecommons.org/licenses/by/4.0/' },
  { id:'cc-cipher', titulo:'Cipher', artista:'Kevin MacLeod', genero:'Electrónica', proveedor:'audio',
    audioUrl:'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Cipher2.mp3',
    fuente:'https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100844',
    licencia:'https://creativecommons.org/licenses/by/4.0/' },
  { id:'yt-hasta-la-raiz', titulo:'Hasta la raíz', artista:'Natalia Lafourcade', genero:'Pop en español',
    proveedor:'youtube', videoId:'IKmPci5VXz0', audioUrl:'https://www.youtube.com/watch?v=IKmPci5VXz0' },
  { id:'yt-a-moment', titulo:'A Moment Apart', artista:'ODESZA', genero:'Electrónica',
    proveedor:'youtube', videoId:'xarC5jAiO7w', audioUrl:'https://www.youtube.com/watch?v=xarC5jAiO7w' },
];
const artistas = [
  ['nc-amor-tumbado','Amor Tumbado','Natanael Cano','Corridos tumbados','xh9ymx2bPjA'],
  ['pp-jh-lady-gaga','Lady Gaga','Peso Pluma, Junior H y Gabito Ballesteros','Corridos tumbados','3Wnso2A4PZE'],
  ['pp-jh-bipolar','Bipolar','Peso Pluma, Junior H y Jasiel Nuñez','Corridos tumbados','xjkeSrj-u-A'],
  ['bb-titi','Tití Me Preguntó','Bad Bunny','Reguetón','Cr8K88UcO0s'],
  ['drake-gods-plan','God’s Plan','Drake','Hip hop','xpVfcZ0ZcFM'],
  ['anuel-aa-ella','Ella Quiere Beber','Anuel AA','Reguetón','BTtBmo5EbEk'],
].map(([id,titulo,artista,genero,videoId])=>({
  id,titulo,artista,genero,videoId,proveedor:'youtube',audioUrl:'https://www.youtube.com/watch?v='+videoId,
}));
const audioRutas = new Set(demos.map(p => p.audioUrl));
function validar(body) {
  const {titulo, artista, genero, audioUrl} = body ?? {};
  const bien = (x,max) => typeof x==='string' && x.trim().length>0 && x.trim().length<=max;
  if (!bien(titulo,90) || !bien(artista,72) || !bien(genero,40) || !bien(audioUrl,768)) return null;
  const enl=audioUrl.trim();
  const meta={titulo:titulo.trim(),artista:artista.trim(),genero:genero.trim()};
  if(audioRutas.has(enl)) return {...meta,audioUrl:enl,proveedor:'audio'};
  try {
    const u=new URL(enl);
    if(u.protocol!=='https:'||u.username||u.password)return null;
    const host=u.hostname.toLowerCase();
    if(['youtube.com','www.youtube.com','m.youtube.com','youtu.be','www.youtube-nocookie.com'].includes(host)) {
      const id=host==='youtu.be'?u.pathname.split('/')[1]:
        u.pathname==='/watch'?u.searchParams.get('v'):
        /^\/(embed|shorts)\//.test(u.pathname)?u.pathname.split('/')[2]:null;
      if(!id||!/^[-_A-Za-z0-9]{11}$/.test(id))return null;
      return {...meta,audioUrl:'https://www.youtube.com/watch?v='+id,proveedor:'youtube',videoId:id};
    }
    if(/(^|\.)soundcloud\.com$/.test(host))return null;
    return {...meta,audioUrl:enl,proveedor:'audio'};
  }catch{return null;}
}
function wav(pulso = false) {
  const rate=22050, seconds=14, n=rate*seconds;
  const b=Buffer.alloc(44+n*2);
  b.write('RIFF'); b.writeUInt32LE(b.length-8,4); b.write('WAVEfmt ',8);
  b.writeUInt32LE(16,16); b.writeUInt16LE(1,20); b.writeUInt16LE(1,22);
  b.writeUInt32LE(rate,24); b.writeUInt32LE(rate*2,28); b.writeUInt16LE(2,32); b.writeUInt16LE(16,34);
  b.write('data',36); b.writeUInt32LE(n*2,40);
  const notas = pulso ? [130.81,164.81,196,261.63,146.83,174.61,220,293.66] : [261.63,329.63,392,523.25,220,277.18,329.63,440];
  for(let i=0;i<n;i++){
    const t=i/rate, dur=pulso?.29:.56, paso=Math.floor(t/dur), pos=t%dur;
    const nota=notas[paso%notas.length], env=Math.min(1,pos/.020)*Math.exp(-pos*(pulso?8:4));
    const fade=Math.min(1,t/.12,(seconds-t)/.45);
    const tono=Math.sin(2*Math.PI*nota*t)*.67+Math.sin(4*Math.PI*nota*t)*.12;
    const base=Math.sin(2*Math.PI*notas[Math.floor(paso/4)*4%notas.length]*.5*t)*.23;
    b.writeInt16LE(Math.round((tono*env+base*.55)*fade*14000),44+i*2);
  }
  return b;
}
export function reproducirMusica(archivo) {
  mkdirSync(dirname(archivo), {recursive:true});
  if(!existsSync(archivo)) writeFileSync(archivo,JSON.stringify(demos,null,2)+'\n');
  let pistas=JSON.parse(readFileSync(archivo,'utf8'));
  if(!Array.isArray(pistas)) throw Error('Catálogo de pistas inválido');
  const router=Router(), sonidos=new Map();
  let tocando={pistaId:null,estado:'detenido',actualizadoEn:null};
  const guardar=next=>{
    writeFileSync(archivo+'.tmp',JSON.stringify(next,null,2)+'\n');
    renameSync(archivo+'.tmp',archivo);pistas=next;
  };
  const find=id=>pistas.find(p=>p.id===id);
  const view=()=>{
    const p=find(tocando.pistaId);
    return {...tocando,pista:p?{id:p.id,titulo:p.titulo,artista:p.artista,genero:p.genero}:null};
  };
  const marca=archivo+'.reales-v1';
  if(!existsSync(marca)){
    const urls=new Set(pistas.map(p=>p.audioUrl));
    const ids=new Set(pistas.map(p=>p.id));
    guardar([...reales.filter(p=>!urls.has(p.audioUrl)&&!ids.has(p.id)),...pistas]);
    writeFileSync(marca,'1');
  }
  const marcaArtistas=archivo+'.artistas-v1';
  if(!existsSync(marcaArtistas)){
    const urls=new Set(pistas.map(p=>p.audioUrl));
    const ids=new Set(pistas.map(p=>p.id));
    guardar([...artistas.filter(p=>!urls.has(p.audioUrl)&&!ids.has(p.id)),...pistas]);
    writeFileSync(marcaArtistas,'1');
  }
  router.get('/pistas',(_q,r)=>r.json(pistas));
  router.get('/pistas/:id',(q,r)=>{
    const p=find(q.params.id);return p?r.json(p):r.status(404).json({error:'Pista no encontrada'});
  });
  router.post('/pistas',(q,r)=>{
    const data=validar(q.body);
    if(!data)return r.status(400).json({error:'Completa título, artista, género y un enlace a YouTube o a un audio directo HTTPS.'});
    if(pistas.length>=250)return r.status(409).json({error:'El catálogo admite hasta 250 pistas.'});
    const pista={id:randomUUID(),...data};
    guardar([...pistas,pista]);r.location('/api/pistas/'+pista.id).status(201).json(pista);
  });
  router.put('/pistas/:id',(q,r)=>{
    const p=find(q.params.id),data=validar(q.body);
    if(!p)return r.status(404).json({error:'Pista no encontrada'});
    if(!data)return r.status(400).json({error:'Datos de la pista inválidos.'});
    const pista={id:p.id,...data,...(p.audioUrl===data.audioUrl&&p.licencia?{licencia:p.licencia,fuente:p.fuente}:{} )};guardar(pistas.map(x=>x.id===p.id?pista:x));r.json(pista);
  });
  router.delete('/pistas/:id',(q,r)=>{
    if(!find(q.params.id))return r.status(404).json({error:'Pista no encontrada'});
    guardar(pistas.filter(x=>x.id!==q.params.id));
    if(tocando.pistaId===q.params.id)tocando={pistaId:null,estado:'detenido',actualizadoEn:new Date().toISOString()};
    r.sendStatus(204);
  });
  router.get('/reproduccion',(_q,r)=>r.set('Cache-Control','no-store').json(view()));
  router.put('/reproduccion',(q,r)=>{
    const {pistaId,estado}=q.body??{};
    if(estado==='detenido'&&pistaId===null){
      tocando={pistaId:null,estado,actualizadoEn:new Date().toISOString()};return r.json(view());
    }
    if(!['reproduciendo','pausado'].includes(estado)||typeof pistaId!=='string')return r.status(400).json({error:'Estado inválido'});
    if(!find(pistaId))return r.status(404).json({error:'Pista no encontrada'});
    tocando={pistaId,estado,actualizadoEn:new Date().toISOString()};r.json(view());
  });
  router.get('/audio/:archivo',(q,r)=>{
    if(!['neon.wav','pulso.wav'].includes(q.params.archivo))return r.sendStatus(404);
    if(!sonidos.has(q.params.archivo))sonidos.set(q.params.archivo,wav(q.params.archivo==='pulso.wav'));
    const data=sonidos.get(q.params.archivo), rango=q.get('Range');
    r.set({'Content-Type':'audio/wav','Accept-Ranges':'bytes','Cache-Control':'public,max-age=86400'});
    if(!rango)return r.send(data);
    const m=/^bytes=(\d*)-(\d*)$/.exec(rango);
    if(!m||(!m[1]&&!m[2]))return r.set('Content-Range','bytes */'+data.length).sendStatus(416);
    const start=m[1]?Number(m[1]):Math.max(0,data.length-Number(m[2]));
    const end=m[1]&&m[2]?Math.min(data.length-1,Number(m[2])):data.length-1;
    if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>=data.length||end<start)return r.set('Content-Range','bytes */'+data.length).sendStatus(416);
    r.status(206).set('Content-Range','bytes '+start+'-'+end+'/'+data.length).send(data.subarray(start,end+1));
  });
  return router;
}

