<?php
declare(strict_types=1);

$path=parse_url($_SERVER['REQUEST_URI']??'/',PHP_URL_PATH);
if (is_string($path)&&str_starts_with($path,'/api/')) {
    require dirname(__DIR__).'/api/mesa.php';
    return true;
}

$dist=dirname(__DIR__).'/dist';
if (is_string($path)&&preg_match('~^/assets/[a-zA-Z0-9._-]+$~D',$path)&&is_file($dist.$path)) return false;

$documento=preg_match('~^/(?:[a-zA-Z0-9_-]+/)*[a-zA-Z0-9_-]*$~D',(string)$path);
if (($_SERVER['REQUEST_METHOD']??'GET')==='GET'&&$documento) {
    header('Content-Type: text/html; charset=utf-8');
    if (!is_file($dist.'/index.html')) {
        http_response_code(503);
        echo 'Ejecuta npm run build primero.';
        return true;
    }
    readfile($dist.'/index.html');
    return true;
}

http_response_code(404);
echo 'No encontrado';
return true;
