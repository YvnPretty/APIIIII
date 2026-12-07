import express from 'express';
import { galeria } from './galeria.js';
import { reproducirMusica } from './musica.js';
import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync, renameSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const defaultFile = fileURLToPath(new URL('../data/productos.json', import.meta.url));

// Validación de los datos antes de escribir en el almacenamiento.
function validar(body) {
  const { nombre, categoria, precio, stock } = body ?? {};
  if (typeof nombre !== 'string' || !nombre.trim() || nombre.trim().length > 100 ||
      typeof categoria !== 'string' || !categoria.trim() || categoria.trim().length > 60 ||
      typeof precio !== 'number' || !Number.isFinite(precio) || precio < 0 ||
      !Number.isSafeInteger(stock) || stock < 0) {
    return null;
  }
  return { nombre: nombre.trim(), categoria: categoria.trim(), precio, stock };
}

export function createApp(file = defaultFile, { traerFotos } = {}) {
  mkdirSync(dirname(file), { recursive: true });
  if (!existsSync(file)) writeFileSync(file, '[]\n');
  let productos = JSON.parse(readFileSync(file, 'utf8'));
  if (!Array.isArray(productos)) throw new Error('Almacenamiento inválido');
  // Escritura atómica para que los datos sobrevivan al reinicio del servidor.
  const guardar = (next) => {
    writeFileSync(`${file}.tmp`, JSON.stringify(next, null, 2) + '\n');
    renameSync(`${file}.tmp`, file);
    productos = next;
  };
  const app = express();
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    const allowed = process.env.FRONTEND_ORIGIN;
    if (allowed && req.get('Origin') === allowed) {
      res.set('Access-Control-Allow-Origin', allowed);
      res.vary('Origin');
      res.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
      res.set('Access-Control-Allow-Headers', 'Content-Type');
      if (req.method === 'OPTIONS') return res.sendStatus(204);
    }
    next();
  });
  app.use(express.json({ limit: '32kb' }));
  const router = express.Router();
  router.get('/salud', (_, res) => res.json({ estado: 'ok', api: 'API Propia' }));
  router.get('/resumen', (_, res) => res.json({
    totalProductos: productos.length,
    unidades: productos.reduce((total, p) => total + p.stock, 0),
    productos: productos.slice(-6).reverse().map(({ nombre, stock }) => ({ nombre, stock })),
  }));
  router.use('/galeria', galeria(traerFotos));
  router.use(reproducirMusica(join(dirname(file),'pistas.json')));
  router.get('/productos', (_, res) => res.json(productos));
  router.get('/productos/:id', (req, res) => {
    const producto = productos.find(p => p.id === req.params.id);
    return producto ? res.json(producto) : res.status(404).json({ error: 'Producto no encontrado' });
  });
  router.post('/productos', (req, res) => {
    const datos = validar(req.body);
    if (!datos) return res.status(400).json({ error: 'Nombre, categoría, precio y stock válidos son obligatorios' });
    const producto = { id: randomUUID(), ...datos, creadoEn: new Date().toISOString() };
    guardar([...productos, producto]);
    res.location(`/api/productos/${producto.id}`).status(201).json(producto);
  });
  router.put('/productos/:id', (req, res) => {
    const anterior = productos.find(p => p.id === req.params.id);
    if (!anterior) return res.status(404).json({ error: 'Producto no encontrado' });
    const datos = validar(req.body);
    if (!datos) return res.status(400).json({ error: 'Datos del producto inválidos' });
    const producto = { ...anterior, ...datos, actualizadoEn: new Date().toISOString() };
    guardar(productos.map(p => p.id === producto.id ? producto : p));
    res.json(producto);
  });
  router.delete('/productos/:id', (req, res) => {
    if (!productos.some(p => p.id === req.params.id)) return res.status(404).json({ error: 'Producto no encontrado' });
    guardar(productos.filter(p => p.id !== req.params.id));
    res.status(204).end();
  });
  router.use((_, res) => res.status(404).json({ error: 'Endpoint no encontrado' }));
  app.use('/api', router);
  app.get('/galeria-campus', (_, res) => res.sendFile(fileURLToPath(new URL('../views/galeria.html', import.meta.url))));
  const dist = fileURLToPath(new URL('../../client/dist/', import.meta.url));
  if (existsSync(dist)) app.use(express.static(dist));
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'JSON inválido' });
    if (err.status === 413) return res.status(413).json({ error: 'Solicitud demasiado grande' });
    console.error(err);
    res.status(500).json({ error: 'Error interno del servidor' });
  });
  return app;
}
