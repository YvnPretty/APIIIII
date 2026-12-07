<?php
declare(strict_types=1);
require_once dirname(__DIR__).'/server/almacen.php';

function responder(int $status, mixed $value=null): never {
    http_response_code($status);
    header('Cache-Control: no-store');
    if ($status!==204) {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($value,JSON_UNESCAPED_UNICODE|JSON_INVALID_UTF8_SUBSTITUTE);
    }
    exit;
}
function errorApi(int $status, string $mensaje): never { responder($status,['error'=>$mensaje]); }
function ms(): int { return (int)floor(microtime(true)*1000); }
function iso(): string { return gmdate('Y-m-d\TH:i:s\Z'); }
function txt(mixed $x,int $max,int $min=1): bool {
    return is_string($x)&&preg_match('//u',$x)===1&&mb_strlen(trim($x))>=$min&&mb_strlen(trim($x))<=$max;
}
function dinero(mixed $v): bool { return is_int($v)&&$v>=100&&$v<=10000000; }
function uid(): string {
    $b=random_bytes(16); $b[6]=chr((ord($b[6])&15)|64);$b[8]=chr((ord($b[8])&63)|128);
    $h=bin2hex($b);return substr($h,0,8).'-'.substr($h,8,4).'-'.substr($h,12,4).'-'.substr($h,16,4).'-'.substr($h,20);
}
function firma(string $s): string {
    $llave=getenv('MESA_SESSION_SECRET') ?: '';
    if (strlen($llave)<32) throw new RuntimeException('Falta la clave de sesión.');
    return rtrim(strtr(base64_encode(hash_hmac('sha256',$s,$llave,true)),'+/','-_'),'=');
}
function nombreCookie(): string {return getenv('MESA_LOCAL_DEMO')==='1'&&!enNube()?'mesa_demo':'mesa';}
function cookie(string $v,int $exp): void {
    setcookie(nombreCookie(),$v,['expires'=>$exp,'path'=>'/','secure'=>enNube(),'httponly'=>true,'samesite'=>'Strict']);
}
function payload(): array {
    if ((int)($_SERVER['CONTENT_LENGTH']??0)>16384) errorApi(413,'Solicitud demasiado grande.');
    $r=file_get_contents('php://input',false,null,0,16385);
    if ($r===false||strlen($r)>16384) errorApi(413,'Solicitud demasiado grande.');
    if ($r==='') return [];
    try {$out=json_decode($r,true,32,JSON_THROW_ON_ERROR);}
    catch (JsonException) {errorApi(400,'JSON inválido.');}
    if (!is_array($out)) errorApi(400,'Envía un objeto JSON.');
    return $out;
}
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
function comprobarOrigen(string $method): void {
    if (!in_array($method,['POST','PUT','PATCH','DELETE'],true)||empty($_SERVER['HTTP_ORIGIN'])) return;
    $o=parse_url($_SERVER['HTTP_ORIGIN']);
    if (!$o||empty($o['host'])||!in_array($o['scheme']??'',['http','https'],true)) errorApi(403,'Origen no permitido.');
    $host=strtolower($o['host'].(isset($o['port'])?':'.$o['port']:''));
    if (!hash_equals(strtolower($_SERVER['HTTP_HOST']??''),$host)) errorApi(403,'Origen no permitido.');
}
function flujo(): never {
    $method=$_SERVER['REQUEST_METHOD']??'GET';
    comprobarOrigen($method);
    $path=parse_url($_SERVER['REQUEST_URI']??'',PHP_URL_PATH);
    if ($path==='/api/mesa'||$path==='/api/mesa.php') {
        $dest=$_GET['dest']??null;
        if (!is_string($dest)||!preg_match('~^[a-zA-Z0-9_/-]+$~D',$dest))errorApi(404,'Ruta no encontrada.');
        $path='/api/'.$dest;
    }
    if ($path==='/api/salud'&&$method==='GET') responder(200,['estado'=>'ok','backend'=>'PHP']);
    $usuario=getenv('DEMO_USUARIO') ?: '';
    $clave=getenv('DEMO_CLAVE') ?: '';
    if (!txt($usuario,64,3)||!txt($clave,120,12)) throw new RuntimeException('Configura las credenciales.');
    $prev=$_COOKIE[nombreCookie()]??'';
    $auth=$_SERVER['HTTP_AUTHORIZATION']??'';
    if(is_string($auth)&&preg_match('/^Bearer ([A-Za-z0-9.\-_]+)$/D',$auth,$authMatch))$prev=$authMatch[1];
    if (!is_string($prev)) $prev='';
    $ahora=ms();
    if ($path==='/api/auth/login'&&$method==='POST'){
        $b=payload();
        $u=is_string($b['usuario']??null)?$b['usuario']:'';
        $p=is_string($b['clave']??null)?$b['clave']:'';
        $uok=hash_equals($usuario,$u);$pok=hash_equals($clave,$p);
        if (!$uok||!$pok) errorApi(401,'Usuario o contraseña incorrectos.');
        [$db,$tag]=cargar();
        $exp=$ahora+14400000;
        $data=(string)$exp.'-'.bin2hex(random_bytes(24));
        $t=$data.'.'.firma($data);
        $s=array_slice(array_filter($db['sesiones']??[],static fn($v)=>$v>$ahora),-30,null,true);
        if ($prev!=='') unset($s[firma($prev)]);
        $s[firma($t)]=$exp;
        $db['sesiones']=$s;
        persistir($db,$tag);
        cookie($t,intdiv($exp,1000));
        $respuesta=['usuario'=>$usuario];
        if(enNube()&&($_SERVER['HTTP_X_MESA_SESION']??'')==='navegador')$respuesta['tokenSesion']=$t;
        responder(200,$respuesta);
    }
    if (!preg_match('/^([0-9]{13})-[0-9a-f]{48}\.[A-Za-z0-9_-]{43}$/D',$prev,$m)||((int)$m[1])<=$ahora) errorApi(401,'Inicia sesión para continuar.');
    [$data,$mac]=explode('.',$prev);
    if (!hash_equals(firma($data),$mac)) errorApi(401,'Inicia sesión para continuar.');
    [$db,$tag]=cargar();
    if (($db['sesiones'][firma($prev)]??0)<=$ahora)errorApi(401,'Inicia sesión para continuar.');
    if ($path==='/api/auth/sesion'&&$method==='GET') responder(200,['usuario'=>$usuario]);
    if ($path==='/api/auth/logout'&&$method==='POST'){
        unset($db['sesiones'][firma($prev)]);persistir($db,$tag);cookie('',time()-3600);responder(204);
    }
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
    errorApi(404,'Ruta no encontrada.');
}
try { flujo(); }
catch (Conflicto) { errorApi(409,'Hubo otro cambio. Recarga e inténtalo de nuevo.'); }
catch (Throwable $e) { error_log($e->getMessage());errorApi(500,'No se pudo completar la operación.'); }
