import { useEffect, useRef } from 'react';

let apiYouTube;
function cargarApi(){
  if(window.YT?.Player)return Promise.resolve(window.YT);
  if(apiYouTube)return apiYouTube;
  apiYouTube=new Promise((resolve,reject)=>{
    const previo=window.onYouTubeIframeAPIReady;
    const script=document.createElement('script');
    const timer=setTimeout(()=>{script.remove();reject(Error('YouTube no respondió'));},12000);
    window.onYouTubeIframeAPIReady=()=>{clearTimeout(timer);if(typeof previo==='function')previo();resolve(window.YT);};
    script.src='https://www.youtube.com/iframe_api';script.async=true;
    script.onerror=()=>{clearTimeout(timer);script.remove();reject(Error('No se pudo cargar YouTube'));};
    document.head.appendChild(script);
  }).catch(e=>{apiYouTube=undefined;throw e;});
  return apiYouTube;
}

export default function VideoYouTube({videoId, titulo, receptor, estado, listo, fallo, autoplayBloqueado}){
  const contenedor=useRef(null), callbacks=useRef({});
  callbacks.current={estado,listo,fallo,autoplayBloqueado};
  useEffect(()=>{
    let activo=true, player=null;
    const h=document.createElement('div');
    contenedor.current.replaceChildren(h);
    cargarApi().then(YT=>{
      if(!activo)return;
      player=new YT.Player(h,{
        width:640, height:360, videoId,
        playerVars:{playsinline:1,controls:1,origin:window.location.origin},
        events:{
          onReady:({target})=>{if(activo){receptor.current=target;callbacks.current.listo();target.playVideo();}},
          onStateChange:({data})=>{if(activo)callbacks.current.estado(data);},
          onError:({data})=>{if(activo)callbacks.current.fallo(data);},
          onAutoplayBlocked:()=>{if(activo)callbacks.current.autoplayBloqueado();}
        }
      });
      const frame=player.getIframe?.();
      if(frame){
        frame.title='YouTube: '+titulo;
        frame.setAttribute('referrerpolicy','strict-origin-when-cross-origin');
        frame.setAttribute('allow','accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share');
        frame.setAttribute('allowfullscreen','');
      }
    }).catch(()=>{if(activo)callbacks.current.fallo('red');});
    return ()=>{activo=false;if(receptor.current===player)receptor.current=null;try{player?.destroy();}catch{}};
  },[videoId,receptor,titulo]);
  return <div className="video-player" ref={contenedor}/>;
}

