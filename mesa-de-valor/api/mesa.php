<?php
declare(strict_types=1);
ini_set("display_errors", "0");

foreach (['almacen','http','sesion','clientes','operaciones'] as $modulo) {
    require_once dirname(__DIR__).'/server/'.$modulo.'.php';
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
    if ($path==='/api/salud'&&$method==='GET') responder(200,['estado'=>'ok','backend'=>'PHP','almacen'=>enNube()?'blob privado':'local']);
    [$db,$etag,$usuario]=revisarSesion($path??'',$method);
    gestionarClientes($path??'',$method,$db,$etag);
    gestionarOperaciones($path??'',$method,$db,$etag,$usuario);
    errorApi(404,'Ruta no encontrada.');
}
try { flujo(); }
catch (Conflicto) { errorApi(409,'Hubo otro cambio. Recarga e inténtalo de nuevo.'); }
catch (Throwable $e) { error_log($e->getMessage());errorApi(500,'No se pudo completar la operación.'); }
