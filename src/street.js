import anchors from "../data/anchors.json";
import lib from "../data/maplibre.json";
// Only the on-demand street layer contacts OpenFreeMap. Code is bundled, never downloaded at runtime.
export function streets(id, night, pin) {
  const [x, y] = anchors[id];
  const center = pin
    ? [pin.longitude, pin.latitude]
    : [x / 87000 - 18, 37 - y / 1e5];
  return `<!doctype html><html lang="fr"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
 <meta http-equiv="Content-Security-Policy" content="default-src 'none'; connect-src https://tiles.openfreemap.org; img-src data: blob: https://tiles.openfreemap.org; worker-src blob:; style-src 'unsafe-inline'; script-src 'unsafe-inline' blob:">
 <style>${lib.css}
 body,#map{position:absolute;inset:0;margin:0;font:12px sans-serif;color:#053b34}#msg,#tilt{position:absolute;left:10px;background:#fff;border-radius:10px;border:none;padding:10px}#msg{bottom:22px;max-width:70%}#tilt{top:10px;font-weight:bold}#map .maplibregl-ctrl-attrib{font-size:9px}</style>
 <div id="map"></div><div id="msg">Chargement des rues…</div><button id="tilt">Vue 3D</button>
 <script>${lib.js}
 </script><script>
 const box=document.querySelector('#msg'),tilt=document.querySelector('#tilt');
 const retry=()=>{box.style.display='block';box.textContent='Fond en ligne indisponible. Utilisez la couche Limites.'};
 const timeout=setTimeout(retry,15000);
 try{
 const m=new maplibregl.Map({container:'map',style:'https://tiles.openfreemap.org/styles/${night ? "dark" : "liberty"}',center:${JSON.stringify(center)},zoom:${pin ? 16 : 13},pitch:0,minZoom:9,attributionControl:false});
 m.addControl(new maplibregl.NavigationControl({visualizePitch:true}));
 m.addControl(new maplibregl.AttributionControl({compact:true}));
 m.on('load',()=>{
 clearTimeout(timeout);box.style.display='none';
 if(!m.getLayer('building-3d')&&m.getSource('openmaptiles'))m.addLayer({id:'building-3d',type:'fill-extrusion',source:'openmaptiles','source-layer':'building',minzoom:14,paint:{'fill-extrusion-color':'#819890','fill-extrusion-height':['coalesce',['get','render_height'],5],'fill-extrusion-opacity':0.85}});
 });
 tilt.onclick=()=>{const three=m.getPitch()<25;m.easeTo({pitch:three?58:0,zoom:three?Math.max(m.getZoom(),16):m.getZoom(),duration:500});tilt.textContent=three?'Vue 2D':'Vue 3D'};
 ${pin ? "new maplibregl.Marker({color:'#b43f27'}).setLngLat(" + JSON.stringify(center) + ").addTo(m);" : ""}
 m.on('click',e=>{const id='pin:'+e.lngLat.lat.toFixed(5)+','+e.lngLat.lng.toFixed(5);if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(id);else parent.postMessage({watani:id},'*')});
 }catch(e){clearTimeout(timeout);retry()}
 </script></html>`;
}
