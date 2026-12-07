import http.cookiejar
import json
import os
import time
import urllib.error
import urllib.request

base='http://127.0.0.1:'+os.environ['PORT']
a=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
def call(path,method='GET',obj=None):
    headers={'Accept':'application/json'}
    if obj is not None: headers['Content-Type']='application/json'
    q=urllib.request.Request(base+path,method=method,headers=headers,data=None if obj is None else json.dumps(obj).encode())
    try:
        with a.open(q,timeout=4) as r:return r.status,json.loads(r.read()) if r.status!=204 else None
    except urllib.error.HTTPError as e:
        return e.code,json.loads(e.read())
for i in range(30):
    try:
        assert call('/api/salud')==(200,{'estado':'ok','backend':'PHP','almacen':'local'});break
    except urllib.error.URLError:
        time.sleep(.1)
else: raise RuntimeError('No arrancó PHP')
assert call('/api/clientes')[0]==401
assert call('/api/auth/login','POST',{'usuario':'pruebas','clave':'incorrecta'})[0]==401
assert call('/api/auth/login','POST',{'usuario':'pruebas','clave':'Prueba-Mesa-2026'})[0]==200
assert call('/api/clientes')==(200,[])
s,cl=call('/api/clientes','POST',{'nombre':'Cliente de prueba','alias':'PR-001'})
assert s==201
url='/api/clientes/'+cl['id']
assert call(url)[0]==200
assert call(url,'PUT',{'nombre':'Cliente actualizado','alias':'PR-001'})[0]==200
assert call('/api/clientes','POST',{'nombre':'Duplicado','alias':'pr-001'})[0]==409
p={'clienteId':cl['id'],'tipo':'EMPENO','articulo':'Guitarra','condicion':'BUENO','avaluoCentavos':80000,'montoCentavos':90000,'nota':''}
assert call('/api/operaciones','POST',p)[0]==422
for t in ('COMPRA','EMPENO','CREDITO'):
    s,op=call('/api/operaciones','POST',p|{'tipo':t,'montoCentavos':50000})
    assert s==201 and op['estado']=='EN_REVISION'
    endpoint='/api/operaciones/'+op['id']+'/decision'
    data={'resultado':'APROBADA','motivo':'Se registró la revisión manual de prueba.'}
    assert call(endpoint,'POST',data)[0]==200
    assert call(endpoint,'POST',data)[0]==409
assert call(url)[1]['historialInterno']['aprobadas']==3
assert call(url,'DELETE')[0]==409
s,e=call('/api/clientes','POST',{'nombre':'Registro sin expediente','alias':'PR-002'})
assert s==201 and call('/api/clientes/'+e['id'],'DELETE')[0]==204
assert len(json.load(open(os.environ['DEMO_DB']))['operaciones'])==3
assert call('/api/auth/logout','POST',{})[0]==204
assert call('/api/clientes')[0]==401
print('PHP verificado: sesión, CRUD, tres operaciones, decisión, historial y persistencia.')
