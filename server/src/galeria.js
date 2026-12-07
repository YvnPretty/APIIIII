import sharp from 'sharp';
import { Router } from 'express';

const fuente = 'https://milpaalta2.tecnm.mx/fototeca/';
const fotos = [
  ['laboratorios', 'Edificio de laboratorios', '004'],
  ['regreso', 'Regreso a clases', '001'],
  ['deportes', 'Actividades deportivas', '002'],
  ['inauguracion', 'Inauguración del edificio', '011'],
].map(([id, titulo, n]) => ({
  id, titulo, fuente,
  original: 'https://milpaalta2.tecnm.mx/img/fototeca/SomosLinces'+n+'.png',
  tft: '/api/galeria/'+id+'/tft.jpg',
}));

export function galeria(traer = fetch) {
  const router = Router();
  const cache = new Map();
  const pendientes = new Map();
  router.get('/', (_req, res) => {
    res.set('Cache-Control', 'public, max-age=300').json({ campus: 'TecNM · Milpa Alta II', fotos });
  });
  async function convertir(foto) {
    const respuesta = await traer(foto.original, { signal: AbortSignal.timeout(8000), redirect: 'error' });
    if (!respuesta.ok || !respuesta.body || !/^image\//i.test(respuesta.headers.get('content-type') || '')) {
      throw Error('Fuente no disponible');
    }
    const max = 1024 * 1024;
    if (Number(respuesta.headers.get('content-length')) > max) throw Error('Foto demasiado grande');
    const partes = [];
    let bytes = 0;
    for await (const parte of respuesta.body) {
      bytes += parte.length;
      if (bytes > max) throw Error('Foto demasiado grande');
      partes.push(parte);
    }
    const jpg = await sharp(Buffer.concat(partes), { limitInputPixels: 6_000_000 })
      .rotate().resize(320, 180, { fit: 'contain', background: '#111c2d' })
      .flatten({ background: '#111c2d' })
      .jpeg({ quality: 82, progressive: false, chromaSubsampling: '4:2:0' }).toBuffer();
    if (jpg.length > 65_535) throw Error('JPEG excede el límite de la TFT');
    cache.set(foto.id, { jpg, vence: Date.now() + 86_400_000 });
    return jpg;
  }
  router.get('/:id/tft.jpg', async (req, res) => {
    const foto = fotos.find(f => f.id === req.params.id);
    if (!foto) return res.status(404).json({ error: 'Foto no encontrada' });
    let item = cache.get(foto.id);
    try {
      if (!item || item.vence <= Date.now()) {
        let pendiente = pendientes.get(foto.id);
        if (!pendiente) {
          pendiente = convertir(foto).finally(() => pendientes.delete(foto.id));
          pendientes.set(foto.id, pendiente);
        }
        item = { jpg: await pendiente };
      }
    } catch {
      if (!item) return res.status(502).json({ error: 'La fototeca no respondió' });
    }
    res.set('Cache-Control', 'public, max-age=3600').type('image/jpeg').send(item.jpg);
  });
  return router;
}

