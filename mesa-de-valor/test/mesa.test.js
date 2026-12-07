import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createApp} from '../server/app.js';

test('acceso protegido, CRUD, compra, empeño, crédito y persistencia',async t=>{
 const d=await mkdtemp(join(tmpdir(),'mesa-prueba-'));
 const archivo=join(d,'mesa.json'),srv=createApp({archivo,usuario:'prueba',clave:'clave-de-prueba-2026'}).listen(0,'127.0.0.1');
 await new Promise(r=>srv.once('listening',r));
 t.after(async()=>{await new Promise(r=>srv.close(r));await rm(d,{recursive:true,force:true})});
 let cookie='';
 const req=(ruta,method='GET',body,origin)=>fetch('http://127.0.0.1:'+srv.address().port+'/api'+ruta,{method,headers:{Cookie:cookie,...(origin?{Origin:origin}:{}),...(body!==undefined?{'Content-Type':'application/json'}:{})},body:body===undefined?undefined:JSON.stringify(body)});
 assert.equal((await req('/clientes')).status,401);
 assert.equal((await req('/auth/login','POST',{usuario:'prueba',clave:'incorrecta-2026'})).status,401);
 const access=await req('/auth/login','POST',{usuario:'prueba',clave:'clave-de-prueba-2026'});
 assert.equal(access.status,200);
 const sc=access.headers.get('set-cookie');
 assert.match(sc,/HttpOnly/);assert.match(sc,/SameSite=Strict/i);cookie=sc.split(';')[0];
 assert.deepEqual(await (await req('/clientes')).json(),[]);
 assert.equal((await req('/clientes','POST',{nombre:'Prueba',alias:'NO'},'https://example.com')).status,403);
 const emp={nombre:'Cliente de prueba',alias:'P-001'};
 const a=await req('/clientes','POST',emp);assert.equal(a.status,201);
 const cli=await a.json();
 assert.deepEqual(cli.historialInterno,{operaciones:0,enRevision:0,aprobadas:0,rechazadas:0});
 assert.equal((await req('/clientes','POST',emp)).status,409);
 assert.equal((await req('/clientes/'+cli.id,'PUT',{...emp,nombre:'Cliente corregido'})).status,200);
 const extra=await (await req('/clientes','POST',{nombre:'Registro sin expediente',alias:'P-002'})).json();
 assert.equal((await req('/clientes/'+extra.id,'DELETE')).status,204);
 const base={clienteId:cli.id,montoCentavos:5000,nota:'',articulo:'Herramienta portátil',condicion:'BUENO',avaluoCentavos:9000};
 assert.equal((await req('/operaciones','POST',{...base,montoCentavos:9999,tipo:'EMPENO'})).status,422);
 for(const tipo of ['COMPRA','EMPENO','CREDITO']){
  const r=await req('/operaciones','POST',{...base,tipo});assert.equal(r.status,201);
  const op=await r.json();assert.equal(op.estado,'EN_REVISION');
  if(tipo==='CREDITO')assert.equal(op.articulo,null);
  const result=tipo==='CREDITO'?'RECHAZADA':'APROBADA';
  assert.equal((await req('/operaciones/'+op.id+'/decision','POST',{resultado:result,motivo:'Motivo de prueba registrado manualmente'})).status,200);
  assert.equal((await req('/operaciones/'+op.id+'/decision','POST',{resultado:result,motivo:'Esto no puede volver a ocurrir'})).status,409);
 }
 const ya=await (await req('/clientes/'+cli.id)).json();
 assert.deepEqual(ya.historialInterno,{operaciones:3,enRevision:0,aprobadas:2,rechazadas:1});
 assert.equal((await req('/clientes/'+cli.id,'DELETE')).status,409);
 assert.equal(JSON.parse(await readFile(archivo,'utf8')).operaciones.length,3);
 assert.equal((await req('/auth/logout','POST',{})).status,204);
 assert.equal((await req('/clientes')).status,401);
});
