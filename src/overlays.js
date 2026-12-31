// No free text or user names are passed to the embedded map.
export function activityLayer(points) {
  if (!points.length) return "";
  const data = {
    type: "FeatureCollection",
    features: points.map((p) => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: p.point },
      properties: { id: Number(p.id), exact: !!p.exact },
    })),
  };
  return `
 for(const item of ${JSON.stringify(points.filter(p=>p.numbered).map(({id,point})=>({id,point})))}) {
 const pin=document.createElement('button');
 pin.textContent=String(item.id);
 pin.setAttribute('aria-label','Ouvrir le dossier '+item.id);
 pin.style.cssText='cursor:pointer;width:32px;height:32px;border:2px solid white;border-radius:50%;box-shadow:0 2px 5px #0005;background:#b4431b;color:white;font:bold 14px sans-serif';
 pin.onclick=e=>{e.stopPropagation();notify('case:'+item.id)};
 new maplibregl.Marker({element:pin}).setLngLat(item.point).addTo(m);
 }
 m.addSource('missions' ,{type:'geojson',data:${JSON.stringify(data)}});
 m.addLayer({id:'density',type:'heatmap',source:'missions',paint:{'heatmap-radius':34,'heatmap-opacity':.65,'heatmap-color':['interpolate',['linear'],['heatmap-density'],0,'rgba(0,0,0,0)',.25,'#f7c764',.7,'#ed6940',1,'#ab392d']}});
 m.addLayer({id:'tasks',type:'circle',source:'missions',paint:{'circle-radius':8,'circle-stroke-color':'white','circle-stroke-width':2,'circle-color':['case',['get','exact'],'#c5541a','#184e87']}});
 `;
}
export const slide = `
 const panel=document.createElement('div');
 panel.style.cssText='position:absolute;bottom:27px;left:8%;right:8%;border-radius:16px;background:#fff;display:flex;align-items:center;gap:6px;padding:7px 10px;font-weight:bold;box-shadow:0 1px 6px #0004';
 panel.innerHTML='<span>2018</span><input aria-label="Comparer 2018 et 2024" style="accent-color:#08745d;flex:1;width:50px" type="range" min="0" max="100" value="50"><span>2024</span>';
 const ancient=document.createElement('div');ancient.style.cssText='position:absolute;inset:0;pointer-events:none;clip-path:inset(0 50% 0 0)';
 const boundary=document.createElement('div');boundary.style.cssText='position:absolute;pointer-events:none;top:0;bottom:0;left:50%;width:2px;background:#fff;box-shadow:0 0 5px #0006';
 document.body.insertBefore(ancient,box);
 document.body.insertBefore(boundary,box);
 document.body.appendChild(panel);
 const config=()=>({center:m.getCenter(),zoom:m.getZoom(),bearing:m.getBearing(),pitch:m.getPitch()});
 const old=new maplibregl.Map({container:ancient,interactive:false,attributionControl:false,renderWorldCopies:false,...config(),style:{version:8,sources:{past:{type:'raster',tileSize:256,maxzoom:14,tiles:['https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2018_3857/default/g/{z}/{y}/{x}.jpg']}},layers:[{id:'past',source:'past',type:'raster'}]}});
 old.on('error',()=>message('Mosaïque 2018 indisponible'));
 m.on('move',()=>old.jumpTo(config()));
 m.on('resize',()=>old.resize());
 panel.querySelector('input').oninput=e=>{const p=Number(e.target.value);ancient.style.clipPath='inset(0 '+(100-p)+'% 0 0)';boundary.style.left=p+'%'};
 document.querySelector('#tilt').style.zIndex='1';
 document.querySelector('.maplibregl-control-container').style.cssText='position:absolute;inset:0;z-index:1;pointer-events:none';
`;
