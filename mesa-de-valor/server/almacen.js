import {createHash} from 'node:crypto';
import {mkdirSync,existsSync,readFileSync,writeFileSync,renameSync} from 'node:fs';
import {dirname} from 'node:path';

const estadoVacio=()=>({clientes:[],operaciones:[]});
export class Conflicto extends Error{}
const version=d=>createHash('sha256').update(d).digest('hex');

export function archivoLocal(path){
  mkdirSync(dirname(path),{recursive:true,mode:0o700});
  const leer=()=>{
    if(!existsSync(path))return {db:estadoVacio(),etag:null};
    const data=readFileSync(path,'utf8');
    return {db:JSON.parse(data),etag:version(data)};
  };
  return {
    async leer(){return leer();},
    async guardar(proximo,etag){
      if(leer().etag!==etag)throw new Conflicto();
      writeFileSync(path+'.tmp',JSON.stringify(proximo,null,2)+'\n',{mode:0o600});
      renameSync(path+'.tmp',path);
    }
  };
}
