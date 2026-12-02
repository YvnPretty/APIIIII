import { createApp } from './app.js';
const port = process.env.PORT || 3000;
createApp().listen(port, process.env.HOST || '127.0.0.1', () => console.log(`API disponible en http://localhost:${port}/api/productos`));
