import {get,put} from '@vercel/blob';
import {Conflicto} from './almacen.js';
const ruta='mesa-de-valor/expedientes-v1.json';
export const nube={
  async leer(){
    const b=await get(ruta,{access:'private',useCache:false});
    if(!b||b.statusCode===404)return {db:{clientes:[],operaciones:[]},etag:null};
    if(b.statusCode!==200||!b.stream||!b.blob?.etag)throw Error('Almacenamiento privado no disponible.');
    return {db:await new Response(b.stream).json(),etag:b.blob.etag};
  },
  async guardar(db,etag){
    try{
      await put(ruta,JSON.stringify(db),{access:'private',addRandomSuffix:false,contentType:'application/json',
        allowOverwrite:Boolean(etag),...(etag?{ifMatch:etag}:{})});
    }catch(e){
      if(/precondition|already.exists/i.test(e.name+' '+e.message))throw new Conflicto();
      throw e;
    }
  }
};
