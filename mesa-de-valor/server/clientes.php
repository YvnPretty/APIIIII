<?php
declare(strict_types=1);

function historial(array $db,string $id): array {
    $h=['operaciones'=>0,'enRevision'=>0,'aprobadas'=>0,'rechazadas'=>0];
    foreach ($db['operaciones'] as $p) {
        if ($p['clienteId']!==$id) continue;
        $h['operaciones']++;
        if ($p['estado']==='EN_REVISION')$h['enRevision']++;
        if ($p['estado']==='APROBADA')$h['aprobadas']++;
        if ($p['estado']==='RECHAZADA')$h['rechazadas']++;
    }
    return $h;
}
function mostrarCliente(array $db,array $c): array { return $c+['historialInterno'=>historial($db,$c['id'])]; }
function indice(array $lista,string $id): ?int {
    foreach ($lista as $i=>$registro) if ($registro['id']===$id) return $i;
    return null;
}

function gestionarClientes(string $path,string $method,array $db,?string $tag): void {
    if ($path==='/api/clientes'&&$method==='GET') responder(200,array_map(static fn($c)=>mostrarCliente($db,$c),$db['clientes']));
    $clienteId=preg_match('~^/api/clientes/([a-zA-Z0-9-]+)$~D',$path??'',$m)?$m[1]:null;
    $nuevo=$path==='/api/clientes'&&$method==='POST';
    if ($clienteId!==null||$nuevo) {
        $i=$clienteId!==null?indice($db['clientes'],$clienteId):null;
        if (!$nuevo&&$i===null)errorApi(404,'Cliente no encontrado.');
        if ($method==='GET') responder(200,mostrarCliente($db,$db['clientes'][$i]));
        if ($method==='DELETE'){
            if (historial($db,$clienteId)['operaciones']>0)errorApi(409,'Este cliente tiene operaciones. No se puede borrar su historial.');
            array_splice($db['clientes'],$i,1);persistir($db,$tag);responder(204);
        }
        if ($nuevo||$method==='PUT'){
            $b=payload();
            if(!txt($b['nombre']??null,90,2)||!txt($b['alias']??null,30,2))errorApi(400,'Completa nombre y referencia del cliente.');
            if($nuevo&&count($db['clientes'])>=300)errorApi(409,'Se alcanzó el límite del proyecto académico.');
            $alias=trim($b['alias']);
            foreach ($db['clientes'] as $j=>$c) if($j!==$i&&mb_strtolower($c['alias'])===mb_strtolower($alias))errorApi(409,'Esa referencia ya está registrada.');
            $base=['nombre'=>trim($b['nombre']),'alias'=>$alias];
            $c=$nuevo?$base+['id'=>uid(),'creadoEn'=>iso()]:$base+['actualizadoEn'=>iso()]+$db['clientes'][$i];
            if($nuevo) array_unshift($db['clientes'],$c);else $db['clientes'][$i]=$c;
            persistir($db,$tag);responder($nuevo?201:200,mostrarCliente($db,$c));
        }
    }
}
