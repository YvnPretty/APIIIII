<?php
declare(strict_types=1);

function gestionarOperaciones(string $path,string $method,array $db,?string $tag,string $usuario): void {
    if ($path==='/api/operaciones'&&$method==='GET') responder(200,$db['operaciones']);
    if ($path==='/api/operaciones'&&$method==='POST'){
        $b=payload();$tipo=$b['tipo']??null;
        $ci=is_string($b['clienteId']??null)?indice($db['clientes'],$b['clienteId']):null;
        if ($ci===null||!in_array($tipo,['COMPRA','EMPENO','CREDITO'],true)||!dinero($b['montoCentavos']??null)||!txt($b['nota']??null,240,0)) errorApi(400,'Selecciona cliente y tipo; indica un monto válido.');
        $prod=$tipo!=='CREDITO';
        if ($prod&&(!txt($b['articulo']??null,100,3)||!in_array($b['condicion']??null,['COMO_NUEVO','BUENO','REGULAR'],true)||!dinero($b['avaluoCentavos']??null)))errorApi(400,'Faltan artículo, condición y avalúo.');
        if ($prod&&$b['montoCentavos']>$b['avaluoCentavos'])errorApi(422,'En esta simulación, el monto no puede superar el avalúo.');
        if (count($db['operaciones'])>=1000)errorApi(409,'Se alcanzó el límite del proyecto académico.');
        $c=$db['clientes'][$ci];
        $o=['id'=>uid(),'tipo'=>$tipo,'clienteId'=>$c['id'],'cliente'=>$c['nombre'],'historialAlRegistro'=>historial($db,$c['id']),
            'montoCentavos'=>$b['montoCentavos'],'articulo'=>$prod?trim($b['articulo']):null,'condicion'=>$prod?$b['condicion']:null,
            'avaluoCentavos'=>$prod?$b['avaluoCentavos']:null,'nota'=>trim($b['nota']),'estado'=>'EN_REVISION',
            'creadaEn'=>iso(),'operador'=>$usuario,'decision'=>null];
        array_unshift($db['operaciones'],$o);persistir($db,$tag);responder(201,$o);
    }
    if ($method==='POST'&&preg_match('~^/api/operaciones/([a-zA-Z0-9-]+)/decision$~D',$path??'',$m)){
        $i=indice($db['operaciones'],$m[1]);
        if ($i===null)errorApi(404,'Operación no encontrada.');
        $o=$db['operaciones'][$i];
        if ($o['estado']!=='EN_REVISION')errorApi(409,'Esta operación ya tiene una decisión.');
        $b=payload();
        if (!in_array($b['resultado']??null,['APROBADA','RECHAZADA'],true)||!txt($b['motivo']??null,240,5))errorApi(400,'Escoge resultado y escribe un motivo de al menos cinco caracteres.');
        $o['estado']=$b['resultado'];$o['decision']=['motivo'=>trim($b['motivo']),'operador'=>$usuario,'fecha'=>iso()];
        $db['operaciones'][$i]=$o;persistir($db,$tag);responder(200,$o);
    }
}
