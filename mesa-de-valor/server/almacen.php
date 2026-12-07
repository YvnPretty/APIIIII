<?php
declare(strict_types=1);

final class Conflicto extends RuntimeException {}
function vacio(): array { return ['clientes'=>[], 'operaciones'=>[], 'sesiones'=>[]]; }
function empaqueta(array $db): string {
    if (isset($db['sesiones'])) $db['sesiones'] = (object)$db['sesiones'];
    return json_encode($db, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
}
function localArchivo(): string {
    return getenv('DEMO_DB') ?: dirname(__DIR__).'/data/mesa.json';
}
function localLectura(string $p): array {
    if (!is_file($p)) return [vacio(), null];
    $raw=file_get_contents($p);
    if ($raw===false) throw new RuntimeException('No se pudo leer el archivo.');
    return [json_decode($raw,true,512,JSON_THROW_ON_ERROR),hash('sha256',$raw)];
}
function guardadoLocal(array $db, ?string $etag): void {
    $p=localArchivo();
    if (!is_dir(dirname($p)) && !mkdir(dirname($p),0700,true) && !is_dir(dirname($p))) throw new RuntimeException('No hay directorio de datos.');
    $candado=fopen($p.'.lock','c');
    if (!$candado || !flock($candado,LOCK_EX)) throw new RuntimeException('No se obtuvo el bloqueo.');
    $tmp=null;
    try {
        [, $actual]=localLectura($p);
        if ($actual!==$etag) throw new Conflicto();
        $tmp=tempnam(dirname($p),'mesa-');
        if ($tmp===false || file_put_contents($tmp,empaqueta($db))===false || !rename($tmp,$p)) throw new RuntimeException('No se pudo guardar.');
    } finally {
        if (is_string($tmp)&&is_file($tmp)) unlink($tmp);
        flock($candado,LOCK_UN);
        fclose($candado);
    }
}
function enNube(): bool { return getenv('VERCEL')==='1'||getenv('MESA_STORAGE')==='blob'; }
function configNube(): array {
    $token=getenv('BLOB_READ_WRITE_TOKEN') ?: '';
    $id=getenv('MESA_STORE_ID') ?: (getenv('BLOB_STORE_ID') ?: '');
    if (!preg_match('/^(?:store_)?([a-zA-Z0-9]+)$/',$id,$m)||$token==='') throw new RuntimeException('Falta configurar Blob privado.');
    $path=(getenv('VERCEL_ENV')==='preview'||getenv('MESA_DATASET')==='prueba')?'mesa-de-valor/php-prueba-v1.json':'mesa-de-valor/expedientes-v1.json';
    return [$token,$m[1],$path];
}
function solicitudBlob(string $url,string $metodo,array $cabeceras,?string $cuerpo=null): array {
    $c=curl_init($url);
    $out=[];
    curl_setopt_array($c,[
        CURLOPT_CUSTOMREQUEST=>$metodo,CURLOPT_RETURNTRANSFER=>true,CURLOPT_TIMEOUT=>15,CURLOPT_CONNECTTIMEOUT=>5,
        CURLOPT_HTTPHEADER=>$cabeceras,CURLOPT_FOLLOWLOCATION=>false,
        CURLOPT_HEADERFUNCTION=>static function($ch,$line)use(&$out):int {
            $n=strlen($line);
            if (stripos($line,'HTTP/')===0) $out=[];
            $p=explode(':',$line,2);
            if (count($p)===2) $out[strtolower(trim($p[0]))]=trim($p[1]);
            return $n;
        }
    ]);
    if ($cuerpo!==null) curl_setopt($c,CURLOPT_POSTFIELDS,$cuerpo);
    $raw=curl_exec($c);
    $status=(int)curl_getinfo($c,CURLINFO_HTTP_CODE);
    curl_close($c);
    if ($raw===false) throw new RuntimeException('No se alcanzó el almacenamiento privado.');
    return [$status,$out,$raw];
}
function cargar(): array {
    if (!enNube()) return localLectura(localArchivo());
    [$token,$id,$path]=configNube();
    $url='https://'.$id.'.private.blob.vercel-storage.com/'.$path.'?cache=0';
    [$status,$headers,$raw]=solicitudBlob($url,'GET',['Authorization: Bearer '.$token]);
    if ($status===404) return [vacio(),null];
    if ($status!==200||empty($headers['etag'])) throw new RuntimeException('Error de lectura en Blob ('.$status.').');
    return [json_decode($raw,true,512,JSON_THROW_ON_ERROR),$headers['etag']];
}
function persistir(array $db, ?string $etag): void {
    if (!enNube()) { guardadoLocal($db,$etag);return; }
    [$token,$id,$path]=configNube();
    $h=['Authorization: Bearer '.$token,
        'x-vercel-blob-store-id: '.$id,'x-api-version: 13','x-vercel-blob-access: private',
        'x-add-random-suffix: 0','x-allow-overwrite: '.($etag?'1':'0'),
        'x-content-type: application/json','Content-Type: application/json'];
    if ($etag!==null) $h[]='x-if-match: '.$etag;
    [$code,,$raw]=solicitudBlob('https://vercel.com/api/blob/?'.http_build_query(['pathname'=>$path]),'PUT',$h,empaqueta($db));
    if ($code===409||$code===412||($code===400&&preg_match('/already.exists|precondition/i',$raw))) throw new Conflicto();
    if ($code<200||$code>=300) throw new RuntimeException('Error de guardado en Blob ('.$code.').');
}
