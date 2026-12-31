// Controls run within the sandboxed map on both platforms. Never insert feature names as HTML.
export const mapTools = `
<details id="tools"><summary>Explorer</summary><div class="tools">
<form id="lookup"><input id="term" placeholder="Rue ou lieu visible" aria-label="Rechercher dans le plan"><button>OK</button></form>
<div id="choices"></div><button id="measure">Mesurer une distance</button><div id="results"></div></div></details>
<style>
#tools{position:absolute;top:10px;left:82px;right:50px;pointer-events:none;z-index:2}
#tools summary,#tools button{background:white;font:bold 12px sans-serif;padding:10px;border:0;color:#094539;border-radius:10px;cursor:pointer;pointer-events:auto}
#tools summary{width:fit-content}
.tools{margin:4px 0 0 -72px;background:white;box-shadow:0 6px 24px #0003;border-radius:14px;max-height:calc(100vh - 68px);overflow:auto;padding:9px;pointer-events:auto}
#tools button{background:#e3f2ed;margin:2px;text-align:left}#lookup{display:flex}#term{width:0;flex:1;min-width:0;border:1px solid #bfdbd2;border-radius:8px;padding:7px;font-size:15px}
#results button{display:block;width:98%}#results{padding:5px}#msg{z-index:1;cursor:pointer}
</style>`;
export const handlers = `
 const tools=document.querySelector('#tools'),results=document.querySelector('#results'),term=document.querySelector('#term');
 function btn(parent,title,fn){const b=document.createElement('button');b.textContent=title;b.onclick=fn;parent.appendChild(b)}
 let measuring=false,start=null,dots=[],target;
 const notify=id=>window.ReactNativeWebView?window.ReactNativeWebView.postMessage(id):parent.postMessage({watani:id},'*');
 function message(v){box.textContent=v;box.style.display='block'}
 function clearMeasure(){dots.forEach(d=>d.remove());dots=[];start=null;measuring=false;if(m.getSource('ruler'))m.getSource('ruler').setData({type:'FeatureCollection',features:[]});box.style.display='none'}
 box.onclick=clearMeasure;
 document.querySelector('#measure').onclick=()=>{clearMeasure();tools.open=false;measuring=true;message('Touchez le départ · fermer ×')};
 function measure(point){
 dots.push(new maplibregl.Marker({color:'#0b7661',scale:.75}).setLngLat(point).addTo(m));
 if(!start){start=point;message('Touchez la destination · fermer ×');return}
 const line={type:'Feature',properties:{},geometry:{type:'LineString',coordinates:[start.toArray(),point.toArray()]}};
 if(m.getSource('ruler'))m.getSource('ruler').setData(line);
 else{m.addSource('ruler',{type:'geojson',data:line});m.addLayer({id:'distance',type:'line',source:'ruler',paint:{'line-width':4,'line-color':'#cf531b','line-dasharray':[2,1]}})}
 measuring=false;message((start.distanceTo(point)/1000).toFixed(2)+' km à vol d’oiseau · fermer ×')
 }
 function lookup(pattern){
 results.replaceChildren();
 if(m.getZoom()<12){results.textContent='Zoomez sur un quartier et relancez la recherche.';return}
 const found=new Map(),center=m.getCenter();
 for(const f of m.queryRenderedFeatures()){
 const p=f.properties||{},name=p['name:fr']||p.name||p['name:ar'],g=f.geometry;
 if(!name||found.has(name)||!pattern.test([name,p.name,p['name:ar'],p.class,p.subclass].join(' ')))continue;
 let pt=g.type==='Point'?g.coordinates:g.type==='LineString'?g.coordinates[Math.floor(g.coordinates.length/2)]:null;
 if(pt&&m.getBounds().contains(pt))found.set(name,{pt,d:center.distanceTo(pt)})
 }
 results.textContent=found.size?'Depuis le centre du plan · à vol d’oiseau':'Aucun nom visible. Déplacez le plan ou zoomez.';
 [...found].sort((a,b)=>a[1].d-b[1].d).slice(0,10).forEach(([name,{pt,d}])=>btn(results,name+' · '+Math.round(d)+' m',()=>{
 tools.open=false;target?.remove();target=new maplibregl.Marker({color:'#1761a1'}).setLngLat(pt).addTo(m);m.easeTo({center:pt,zoom:16});
 const panel=document.createElement('div');panel.textContent=name+' ';
 btn(panel,'Choisir',()=>notify('geo:16,'+pt[1]+','+pt[0]));
 btn(panel,'Itinéraire externe',()=>notify('route:'+pt[1]+','+pt[0]));
 target.setPopup(new maplibregl.Popup({offset:25}).setDOMContent(panel)).togglePopup()
 }))
 }
 document.querySelector('#lookup').onsubmit=e=>{e.preventDefault();const q=term.value.trim().toLowerCase();lookup({test:v=>v.toLowerCase().includes(q)})};
 for(const [name,rx] of [['Santé',/hospital|clinic|pharmacy|pharmacie|hôpital|صيدلية|مستشفى/i],['Écoles',/school|college|university|école|مدرسة/i],['Transport',/bus|railway|tram|gare|station/i],['Mairies',/townhall|government|commune|بلدية/i]])btn(document.querySelector('#choices'),name,()=>lookup(rx))
`;
