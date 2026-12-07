import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import sharp from 'sharp';
import { createApp } from '../src/app.js';

test('TFT: resumen refleja CRUD y galería sirve JPEG 320×180 en caché', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'api-campus-'));
  const png = await sharp({ create: { width: 576, height: 266, channels: 3, background: '#256333' } }).png().toBuffer();
  let llamadas = 0;
  const app = createApp(join(dir, 'productos.json'), { traerFotos: async url => {
    llamadas++;
    assert.equal(new URL(url).hostname, 'milpaalta2.tecnm.mx');
    return new Response(png, { headers: { 'content-type': 'image/png' } });
  }});
  const server = app.listen(0, '127.0.0.1');
  await new Promise(r => server.once('listening', r));
  t.after(async () => {
    await new Promise(r => server.close(r));
    await rm(dir, { recursive: true, force: true });
  });
  const get = (path, init) => fetch('http://127.0.0.1:'+server.address().port+path, init);
  const json = async path => (await get(path)).json();
  assert.deepEqual(await json('/api/resumen'), {totalProductos:0,unidades:0,productos:[]});
  const producto = {nombre:'Equipo de prueba',categoria:'Aula',precio:1,stock:3};
  const write = (path,method,body) => get(path,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const alta = await write('/api/productos','POST',producto);
  assert.equal(alta.status,201);
  const {id} = await alta.json();
  assert.equal((await json('/api/resumen')).unidades,3);
  assert.equal((await write('/api/productos/'+id,'PUT',{...producto,stock:5})).status,200);
  assert.deepEqual(await json('/api/resumen'),{totalProductos:1,unidades:5,productos:[{nombre:'Equipo de prueba',stock:5}]});
  assert.equal((await get('/api/productos/'+id,{method:'DELETE'})).status,204);
  assert.equal((await json('/api/resumen')).totalProductos,0);

  const {fotos} = await json('/api/galeria');
  assert.ok(fotos.length>=3);
  const img = await get(fotos[0].tft);
  assert.equal(img.status,200);
  assert.equal(img.headers.get('content-type'),'image/jpeg');
  const bytes = Buffer.from(await img.arrayBuffer());
  const meta = await sharp(bytes).metadata();
  assert.ok(bytes.length<65536);
  assert.deepEqual([meta.width,meta.height,meta.isProgressive],[320,180,false]);
  await (await get(fotos[0].tft)).arrayBuffer();
  assert.equal(llamadas,1);
  assert.equal((await get('/api/galeria/no-existe/tft.jpg')).status,404);
  assert.equal((await get('/galeria-campus')).status,200);
});
