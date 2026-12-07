<?php
declare(strict_types=1);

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
function comprobarOrigen(string $method): void {
    if (!in_array($method,['POST','PUT','PATCH','DELETE'],true)||empty($_SERVER['HTTP_ORIGIN'])) return;
    $o=parse_url($_SERVER['HTTP_ORIGIN']);
    if (!$o||empty($o['host'])||!in_array($o['scheme']??'',['http','https'],true)) errorApi(403,'Origen no permitido.');
    $host=strtolower($o['host'].(isset($o['port'])?':'.$o['port']:''));
    if (!hash_equals(strtolower($_SERVER['HTTP_HOST']??''),$host)) errorApi(403,'Origen no permitido.');
}
