import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { createApp } from '../src/app.js';

test('CRUD, validación y persistencia', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'api-propia-'));
  const file = join(dir, 'productos.json');
  const servers = [];
  t.after(async () => { await Promise.all(servers.map(s => new Promise(resolve => s.close(resolve)))); rmSync(dir, { recursive: true, force: true }); });
  async function levantar() {
    const s = createApp(file).listen(0, '127.0.0.1'); servers.push(s); await once(s, 'listening');
    return `http://127.0.0.1:${s.address().port}/api/productos`;
  }
  let url = await levantar();
  const payload = { nombre: 'Teclado', categoria: 'Electrónica', precio: 250, stock: 3 };
  const enviar = (path, method, data) => fetch(url + path, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  assert.deepEqual(await (await fetch(url)).json(), []);
  assert.equal((await enviar('', 'POST', { ...payload, stock: -1 })).status, 400);
  const post = await enviar('', 'POST', payload); assert.equal(post.status, 201);
  const p = await post.json(); assert.ok(p.id); assert.equal(p.nombre, payload.nombre);
  assert.equal((await (await fetch(`${url}/${p.id}`)).json()).id, p.id);
  const put = await enviar(`/${p.id}`, 'PUT', { ...payload, stock: 8 }); assert.equal(put.status, 200); assert.equal((await put.json()).stock, 8);
  url = await levantar();
  assert.equal((await (await fetch(url)).json())[0].stock, 8);
  assert.equal((await fetch(`${url}/${p.id}`, { method: 'DELETE' })).status, 204);
  assert.equal((await fetch(`${url}/${p.id}`)).status, 404);
  assert.equal((await fetch(`${url}/${p.id}`, { method: 'DELETE' })).status, 404);
  assert.deepEqual(await (await fetch(url)).json(), []);
});
