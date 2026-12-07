<?php
declare(strict_types=1);

function firma(string $s): string {
    $llave=getenv('MESA_SESSION_SECRET') ?: '';
    if (strlen($llave)<32) throw new RuntimeException('Falta la clave de sesión.');
    return rtrim(strtr(base64_encode(hash_hmac('sha256',$s,$llave,true)),'+/','-_'),'=');
}
function nombreCookie(): string {return getenv('MESA_LOCAL_DEMO')==='1'&&!enNube()?'mesa_demo':'mesa';}
function cookie(string $v,int $exp): void {
    setcookie(nombreCookie(),$v,['expires'=>$exp,'path'=>'/','secure'=>enNube(),'httponly'=>true,'samesite'=>'Strict']);
}

function revisarSesion(string $path, string $method): array {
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
        if(enNube())$respuesta['tokenSesion']=$t;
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
    return [$db,$tag,$usuario];
}
