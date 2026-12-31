import { mapTools, handlers } from "./mapTools";
import { slide, activityLayer } from "./overlays";
import rtl from "../data/rtl.json";
import shapes from "../data/shapes.json";
import anchors from "../data/anchors.json";
import lib from "../data/maplibre.json";
// Project the offline atlas back to WGS84 for MapLibre.
const ll = (x, y) => [x / 87000 - 18, 37 - y / 1e5];
function frame(id) {
  const rows = id
    ? [shapes[id]]
    : Object.keys(shapes)
        .filter((k) => k.length === 2)
        .map((k) => shapes[k]);
  const edge = (n, fn) => fn(...rows.map((r) => r[n]));
  return [
    ll(edge(1, Math.min), edge(4, Math.max)),
    ll(edge(3, Math.max), edge(2, Math.min)),
  ];
}
function outline(id) {
  const paths = [];
  let x, y;
  for (const [, cmd, a, b] of shapes[id][0].matchAll(
    /([Ml])(-?\d+),(-?\d+)/g,
  )) {
    if (cmd === "M") {
      paths.push([]);
      x = +a;
      y = +b;
    } else {
      x += Number(a);
      y += Number(b);
    }
    paths[paths.length - 1].push(ll(x, y).map((v) => +v.toFixed(5)));
  }
  return paths.filter((p) => p.length > 1);
}
let borders;
function boundaries(id) {
  if (id) return outline(id);
  return (borders ??= Object.keys(shapes)
    .filter((k) => k.length === 2)
    .flatMap(outline));
}
export function streets(
  id,
  night,
  pin,
  year,
  features = [],
  compare = false,
  focus = null,
) {
  const [x, y] = anchors[id] || [0, 0];
  const local = id.length > 6;
  const center = pin
    ? [pin.longitude, pin.latitude]
    : [x / 87000 - 18, 37 - y / 1e5];
  // EOX supplies 256 px tiles through z14. MapLibre uses 512 px at camera z13.
  const maxZoom = year ? 13 : 19;
  const points = features.filter((f) => f.numbered).map((f) => f.point);
  const bounds = [Math.min, Math.max].map((fn) =>
    [0, 1].map((i) => fn(...points.map((p) => p[i]))),
  );
  const camera =
    !pin && local && points.length
      ? { bounds, fitBoundsOptions: { padding: 42, maxZoom: 14 } }
      : focus
        ? { center: focus, zoom: Math.min(16, maxZoom) }
        : pin || local
          ? { center, zoom: pin ? Math.min(16, maxZoom) : 13 }
          : {
              bounds: frame(id),
              fitBoundsOptions: { padding: 24, maxZoom: 12 },
            };
  return `<!doctype html><html lang="fr"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
 <meta http-equiv="Content-Security-Policy" content="default-src 'none'; connect-src https://tiles.maps.eox.at https://tiles.openfreemap.org; img-src https://tiles.maps.eox.at data: blob: https://tiles.openfreemap.org; worker-src blob:; style-src 'unsafe-inline'; script-src 'unsafe-inline' 'wasm-unsafe-eval' blob:">
 <style>${lib.css}
 body,#map{position:absolute;inset:0;margin:0;font:12px sans-serif;color:#053b34}#msg,#tilt{position:absolute;left:10px;background:#fff;border-radius:10px;border:none;padding:10px}#msg{bottom:22px;max-width:70%}#tilt{top:10px;font-weight:bold}#map .maplibregl-ctrl-attrib{font-size:9px}</style>
 <div id="map"></div><div id="msg">Chargement de la carte…</div><button id="tilt">Vue 3D</button>
 ${
   year
     ? `<style>
 #detail{position:absolute;left:50%;transform:translateX(-50%);bottom:${compare ? 77 : 32}px;background:white;padding:5px;border-radius:14px;box-shadow:0 3px 14px #0003;white-space:nowrap;text-align:center}
 #detail strong{display:block;margin:3px 0 6px;font-size:11px}
 #detail button{background:#e3f2ed;border:none;padding:11px 9px;border-radius:10px;color:#094539;font:bold 12px sans-serif;cursor:pointer}
 #detail button:last-child{background:#076451;color:white}
 #msg:not([style*="display: none"]) ~ #detail{display:none}
 </style><div id="detail" hidden><strong>Limite satellite · 10 m par pixel</strong>
 <button id="streetView">Plan des rues</button> <button id="external" aria-label="Vue satellite dans Google Maps">Google Maps ↗</button></div>`
     : ""
 }
 ${mapTools}
 <script>${lib.js}
 </script><script>
 const box=document.querySelector('#msg'),tilt=document.querySelector('#tilt');
 const retry=()=>{box.style.display='block';box.textContent='Fond en ligne indisponible. Utilisez la couche Limites.'};
 const timeout=setTimeout(retry,15000);
 try{
 // Register ICU shaping and bidirectional layout before MapLibre starts its workers.
 const rtlURL=URL.createObjectURL(new Blob([${JSON.stringify(rtl.js)}],{type:'text/javascript'}));
 maplibregl.setRTLTextPlugin(rtlURL,false).catch(e=>console.error('RTL',e));
 const m=new maplibregl.Map({container:'map',style:'https://tiles.openfreemap.org/styles/${night ? "dark" : "liberty"}',...${JSON.stringify(camera)},pitch:0,minZoom:3,maxZoom:${maxZoom},renderWorldCopies:false,attributionControl:false});
 m.addControl(new maplibregl.NavigationControl({visualizePitch:true}));
 m.addControl(new maplibregl.AttributionControl({compact:true}));
 ${handlers}
 ${
   year
     ? `const detail=document.querySelector('#detail');
 const syncDetail=()=>{detail.hidden=m.getZoom()<12.8};
 m.on('zoom',syncDetail);syncDetail();
 for(const id of ['streetView','external']){
   document.getElementById(id).onclick=()=>{
     const {lat,lng}=m.getCenter();
     notify(id+':'+lat.toFixed(6)+','+lng.toFixed(6));
   }
 }`
     : ""
 }
 m.on('load',()=>{
 clearTimeout(timeout);box.style.display='none';
 ${
   year
     ? `m.addSource('eox',{type:'raster',tileSize:256,maxzoom:14,tiles:['https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-${year}_3857/default/g/{z}/{y}/{x}.jpg']});
 for(const l of m.getStyle().layers)if(l.type!=='symbol')m.setLayoutProperty(l.id,'visibility','none');
 m.addLayer({id:'summer',type:'raster',source:'eox'},m.getStyle().layers.find(l=>l.type==='symbol')?.id);
 m.on('error',e=>{if(e.sourceId==='eox')message('Satellite indisponible · choisissez Plan')});`
     : ""
 }
 ${compare ? slide : ""}
 ${activityLayer(features)}
 m.addSource('territoire',{type:'geojson',data:{type:'Feature',properties:{},geometry:{type:'MultiLineString',coordinates:${JSON.stringify(boundaries(id))}}}});
 m.addLayer({id:'contours',type:'line',source:'territoire',paint:{'line-color':'${night ? "#65e6c2" : "#08785e"}','line-width':1.5,'line-opacity':['interpolate',['linear'],['zoom'],5,0.8,10,0.45,15,0.2]}});

 if(${!year}&&!m.getLayer('building-3d')&&m.getSource('openmaptiles'))m.addLayer({id:'building-3d',type:'fill-extrusion',source:'openmaptiles','source-layer':'building',minzoom:14,paint:{'fill-extrusion-color':'#819890','fill-extrusion-height':['coalesce',['get','render_height'],5],'fill-extrusion-opacity':0.85}});
 });
 tilt.onclick=()=>{const three=m.getPitch()<25;m.easeTo({pitch:three?58:0,zoom:three&&${!year}&&m.getZoom()>=12?Math.max(m.getZoom(),16):m.getZoom(),duration:500});tilt.textContent=three?'Vue 2D':'Vue 3D'};
 ${pin ? "new maplibregl.Marker({color:'#b43f27'}).setLngLat(" + JSON.stringify(center) + ").addTo(m);" : ""}
 m.on('click',e=>{if(measuring){measure(e.lngLat);return}
 if(m.getLayer('tasks')){
 const hits=m.queryRenderedFeatures(e.point,{layers:['tasks']});
 if(hits.length){const group=document.createElement('div');const ids=[...new Set(hits.map(f=>f.properties.id))];ids.forEach(id=>btn(group,'WT–'+id,()=>notify('case:'+id)));new maplibregl.Popup().setLngLat(e.lngLat).setDOMContent(group).addTo(m);return}
 }
 const id='geo:'+m.getZoom().toFixed(2)+','+e.lngLat.lat.toFixed(5)+','+e.lngLat.lng.toFixed(5);if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(id);else parent.postMessage({watani:id},'*')});
 }catch(e){clearTimeout(timeout);retry()}
 </script></html>`;
}
