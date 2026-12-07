from pathlib import Path

carpetas = ('src', 'api', 'server', 'test')
archivos = [p for d in carpetas for p in Path(d).rglob('*') if p.is_file()]
archivos += [Path(p) for p in ('index.html', 'package.json', 'vercel.json', 'vite.config.js')]
excedidos = []
for archivo in archivos:
    total = len(archivo.read_text().splitlines())
    if total > 100:
        excedidos.append(f'{archivo}: {total} líneas')
if excedidos:
    raise SystemExit('\n'.join(excedidos))
print('Todos los archivos de código escritos a mano tienen 100 líneas o menos.')
