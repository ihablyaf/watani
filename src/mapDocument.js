import photo from "../data/mosaic.json";
import anchors from "../data/anchors.json";
import heights from "../data/heights.json";
import shapes from "../data/shapes.json";
import places from "../data/places.json";
// All scripts and data are embedded locally. No external tile server or geolocation.
export function mapDocument(ids, mode = "Relief", values = {}, pin = null) {
  const areas = ids
    .filter((id) => shapes[id])
    .map((id) => [
      id,
      places[id].name,
      ...shapes[id],
      ...anchors[id],
      places[id].pop,
      values[id] || 0,
    ]);
  const lo = Math.min(...areas.map((a) => a[3])),
    hi = Math.max(...areas.map((a) => a[5])),
    north = Math.min(...areas.map((a) => a[4])),
    south = Math.max(...areas.map((a) => a[6]));
  const stride = Math.max(hi - lo, south - north) > 580000 ? 3000 : 1000;
  const startX = Math.max(0, Math.floor(lo / stride / 3) * 3 - 3),
    startY = Math.max(0, Math.floor(north / stride) - 2);
  const rows = (stride === 3000 ? heights.coarse : heights.fine)
    .slice(startY, Math.ceil(south / stride) + 3)
    .map((r) =>
      r.slice((startX * 4) / 3, Math.ceil((hi / stride + 3) / 3) * 4),
    );
  return `<!doctype html><html lang="fr"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; script-src 'unsafe-inline'; style-src 'unsafe-inline'">
 <style>*{box-sizing:border-box;touch-action:none;-webkit-user-select:none;user-select:none}body{margin:0;overflow:hidden;background:radial-gradient(ellipse at 28% 40%,#c8e9e7,#88bfca);font:12px sans-serif;color:#184b4a}canvas{position:absolute;inset:0;width:100%;height:100%}nav{position:absolute;bottom:18px;right:10px;display:grid;gap:5px}button{background:white;color:#084f48;border:1px solid #0a4d4122;border-radius:13px;height:40px;min-width:41px;font:bold 19px sans-serif;box-shadow:0 2px 5px #00402e15}#view{font-size:13px}#legend{position:absolute;left:12px;top:14px;font-weight:bold;letter-spacing:1px}footer{position:absolute;left:10px;bottom:5px;font-size:9px}</style>
 <style>html,body{width:100%;height:100%}#surface{cursor:grab}</style>
 <canvas id="terrain"></canvas><canvas id="surface"></canvas>
 <div id="legend">N ↑</div><nav><button aria-label="Zoom avant" id="plus">+</button><button aria-label="Zoom arrière" id="minus">−</button><button id="view">2D</button><button aria-label="Recentrer" id="reset">⌖</button></nav><footer>© OSM · HCP · Mapzen · USGS · NASA</footer>
 <script>(()=>{
 const data=${JSON.stringify(areas).replaceAll("<", "\\u003c")};
 const grid=${JSON.stringify(rows)}.map(row=>atob(row)),stride=${stride},mode=${JSON.stringify(mode)},pin=${JSON.stringify(pin)};
 const image=new Image();
 let loaded=false;
 const canvas=document.querySelector('#surface'),ground=document.querySelector('#terrain'),ctx=canvas.getContext('2d');
 const colors=['#f6c16b','#8ab787','#c1cb85','#63b9a5','#eab16e','#82cdb4','#ec9460','#edc883','#99bf86','#dd9860','#eeb879','#f3cd89'];
 const numbered=data[0][0].length===2;
 const numeric=['Population','Projets','Dossiers'].includes(mode);
 const max=Math.max(1,...data.map(a=>mode==='Population'?a[9]:a[10]));
 const regions=data.map(([id,name,path,l,t,r,b,ax,ay,pop,total],i)=>{
 const value=mode==='Population'?pop:total;
 const color=numeric?'hsl(168,44%,'+(90-60*Math.sqrt(value/max))+'%)':colors[numbered?Number(id)-1:(i*5+1)%12];
 return {id,name,path:new Path2D(path),l,t,r,b,ax,ay,color,value}
 });
 const minX=Math.min(...regions.map(a=>a.l)),minY=Math.min(...regions.map(a=>a.t)),width=Math.max(...regions.map(a=>a.r))-minX,height=Math.max(...regions.map(a=>a.b))-minY;
 const tex=document.createElement('canvas'),brush=tex.getContext('2d');
 tex.width=1536;tex.height=1536;
 brush.scale(1536/width,1536/height);brush.translate(-minX,-minY);
 function atlas(c,line){
 c.lineJoin='round';
 for(const a of regions){
 c.fillStyle=a.color;
 if(loaded&&(mode==='Satellite'||mode==='Relief')){
 c.save();c.clip(a.path,'evenodd');c.drawImage(image,0,0,1566000,1680000);c.restore();
 if(mode==='Relief'){c.globalAlpha=.19;c.fill(a.path,'evenodd');c.globalAlpha=1}
 }else c.fill(a.path,'evenodd');
 }
 c.strokeStyle='#fffdebe6';c.lineWidth=line;
 for(const a of regions)c.stroke(a.path);
 }
 atlas(brush,Math.max(width,height)/470);
 function h(x,y){
 x=x/stride-${startX};y=y/stride-${startY};
 const i=Math.floor(x),j=Math.floor(y),fx=x-i,fy=y-j;
 const get=(i,j)=>grid[j]?.charCodeAt(i)||0;
 return ((1-fx)*get(i,j)+fx*get(i+1,j))*(1-fy)+((1-fx)*get(i,j+1)+fx*get(i+1,j+1))*fy
 }
 let gl,render;
 function mesh(){
 gl=ground.getContext('webgl',{alpha:true,antialias:true,preserveDrawingBuffer:true});
 if(!gl)return;
 const program=gl.createProgram();
 function shader(type,source){const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));gl.attachShader(program,sh)}
 shader(gl.VERTEX_SHADER,'attribute vec4 vertex; uniform vec2 scale,offset;uniform float depth;varying vec2 uv;varying float light;void main(){uv=vertex.xy;light=vertex.w;gl_Position=vec4((uv-.5)*scale+offset+vec2(0.,vertex.z*depth),.8-uv.y,1.);}');
 shader(gl.FRAGMENT_SHADER,'precision mediump float;uniform sampler2D paint;varying vec2 uv;varying float light;void main(){vec4 c=texture2D(paint,uv);if(c.a<.1)discard;gl_FragColor=vec4(c.rgb*light,c.a);}');
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('link');
 gl.useProgram(program);
 const vertices=[],indices=[],N=240;
 for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){
 const x=minX+i/N*width,y=minY+j/N*height,k=j*(N+1)+i;
 const z=h(x,y),slope=h(x+stride,y+stride)-h(x-stride,y-stride);
 vertices.push(i/N,j/N,z,Math.max(.48,Math.min(1.21,1+slope*.006+z*.00025)));
 if(i<N&&j<N)indices.push(k,k+1,k+N+1,k+1,k+N+2,k+N+1);
 }
 const attr=gl.getAttribLocation(program,'vertex');
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
 gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,4,gl.FLOAT,false,0,0);
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,tex);
 for(const a of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,a,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 render=(sx,sy,d)=>{
 gl.viewport(0,0,ground.width,ground.height);gl.clear(gl.COLOR_BUFFER_BIT);
 gl.uniform2f(gl.getUniformLocation(program,'scale'),2*sx/W,-2*sy/H);
 gl.uniform2f(gl.getUniformLocation(program,'offset'),2*dx/W,-2*dy/H);
 gl.uniform1f(gl.getUniformLocation(program,'depth'),2*d/H);
 gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
 };
 }
 try{mesh()}catch(e){render=null}
 let relief=!!render&&mode==="Relief", W,H,D,zoom=1,dx=0,dy=0,hit=[],left,top,sx,sy,depth;
 const view=document.querySelector('#view');
 if(!render)view.style.display='none';
 function resize(){W=canvas.clientWidth;H=canvas.clientHeight;if(!W||!H)return;D=Math.min(2,devicePixelRatio||1);for(const c of [canvas,ground]){c.width=W*D;c.height=H*D}paint()}
 function paint(){
 const tilt=relief?.93:1,scale=Math.min((W-56)/width,(H-58)/(height*tilt))*zoom;
 sx=width*scale;sy=height*scale*tilt;
 depth=relief?Math.min(.081,.036*Math.sqrt(zoom),.000002*width):0;
 left=(W-sx)/2+dx;top=(H-sy)/2+dy;
 ground.style.display=relief?'block':'none';
 view.textContent=relief?'2D':'3D';
 ctx.setTransform(D,0,0,D,0,0);ctx.clearRect(0,0,W,H);
 if(relief)render(sx,sy,depth);else {ctx.save();ctx.translate(left,top);ctx.scale(sx/width,sy/height);ctx.translate(-minX,-minY);atlas(ctx,1.1*width/sx);ctx.restore()}
 const kmPerPx=111.2/100000*width/sx*Math.cos((37-(minY+height/2)/100000)*Math.PI/180)/.87;
 const km=[500,200,100,50,20,10,5,2,1,.5,.2,.1,.05,.02,.01,.005].find(k=>k/kmPerPx<70)||.001;
 ctx.fillStyle='#103c39';ctx.font='bold 10px sans-serif';ctx.textAlign='left';ctx.fillRect(12,H-23,km/kmPerPx,2);ctx.fillText(km>=1?km+' km':Math.round(km*1000)+' m',12,H-26);

 hit=[];
 for(const a of regions){
 const x=left+(a.ax-minX)*sx/width,y=top+(a.ay-minY)*sy/height-h(a.ax,a.ay)*depth;
 if(x<0||y<0||x>W||y>H)continue;
 const compact=numbered&&zoom<1.65;
 const text=compact?a.id:a.name;
 ctx.font='bold 11px sans-serif';
 const half=Math.min(90,Math.max(11,ctx.measureText(text).width/2+6));
 let px=Math.min(W-half-4,Math.max(4+half,x)),py=y,placed=false;
 for(const [ox,oy] of [[0,0],[0,-24],[0,24],[-28,0],[28,0],[-28,-20],[28,20],[0,-48],[0,48]]){
 const u=px+ox,v=y+oy;
 if(u<half||u>W-half||v<13||v>H-21||(u+half>W-54&&v>H-203)||(u-half<83&&v>H-50))continue;
 if(hit.some(b=>Math.abs(b.x-u)<half+b.half+2&&Math.abs(b.y-v)<24))continue;
 px=u;py=v;placed=true;break;
 }
 if(!placed){ctx.fillStyle='#143c35';ctx.beginPath();ctx.arc(x,y,2.8,0,Math.PI*2);ctx.fill();continue}
 if(px!==x||py!==y){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(px,py);ctx.strokeStyle='#163b38';ctx.lineWidth=1;ctx.stroke()}
 ctx.fillStyle=compact?'#063e38':'#fffffff2';ctx.beginPath();ctx.roundRect(px-half,py-11,half*2,22,11);ctx.fill();
 ctx.fillStyle=compact?'white':'#103e38';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,px,py+1,half*2-6);hit.push({x:px,y:py,half,id:a.id});
 }
 if(pin){
 const ax=(pin.longitude+18)*87000,ay=(37-pin.latitude)*100000;
 const x=left+(ax-minX)*sx/width,y=top+(ay-minY)*sy/height-h(ax,ay)*depth;
 ctx.beginPath();ctx.arc(x,y,7,0,Math.PI*2);ctx.fillStyle='#b42c31';ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=3;ctx.stroke();
 }
 }
 function post(id){if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(id);else parent.postMessage({watani:id},'*')}
 function select(x,y){
 let id=hit.find(b=>Math.abs(b.x-x)<b.half&&Math.abs(b.y-y)<12)?.id;
 ctx.save();ctx.resetTransform();
 const a=minX+(x-left)*width/sx;let b=minY+(y-top)*height/sy;
 for(let i=0;i<4;i++)b=minY+(y-top+h(a,b)*depth)*height/sy;
 id=id||regions.find(r=>ctx.isPointInPath(r.path,a,b,'evenodd'))?.id;ctx.restore();
 if(regions.length===1&&regions[0].id.length>6){
 if(relief){relief=false;paint();return}
 ctx.save();ctx.resetTransform();const valid=ctx.isPointInPath(regions[0].path,a,b,'evenodd');ctx.restore();
 if(valid)post('pin:'+(37-b/100000).toFixed(5)+','+(a/87000-18).toFixed(5));return
 }
 if(id)post(id)
 }
 function scaleBy(f,x=W/2,y=H/2){const z=Math.max(1,Math.min(36,zoom*f));dx=(dx+W/2-x)*z/zoom+x-W/2;dy=(dy+H/2-y)*z/zoom+y-H/2;zoom=z;if(zoom===1)dx=dy=0;paint()}
 document.querySelector('#plus').onclick=()=>scaleBy(1.45);
 document.querySelector('#minus').onclick=()=>scaleBy(1/1.45);
 document.querySelector('#reset').onclick=()=>{dx=dy=0;zoom=1;paint()};
 view.onclick=()=>{relief=!relief;paint()};
 const pts=new Map();let moved=false,start;
 function span(){let [a,b]=pts.values();return Math.hypot(a.x-b.x,a.y-b.y)||1}
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});moved=pts.size>1;start=[e.clientX,e.clientY]};
 canvas.onpointermove=e=>{
 const p=pts.get(e.pointerId);if(!p)return;
 let x=e.clientX,y=e.clientY;
 if(pts.size===2){const s=span();p.x=x;p.y=y;let [u,v]=pts.values();scaleBy(span()/s,(u.x+v.x)/2,(u.y+v.y)/2);moved=true}
 else{if(Math.hypot(x-start[0],y-start[1])>5)moved=true;
 if(moved){dx+=x-p.x;dy+=y-p.y;paint()}p.x=x;p.y=y}
 };
 canvas.onpointercancel=e=>pts.delete(e.pointerId);
 canvas.onpointerup=e=>{if(!moved)select(e.clientX,e.clientY);pts.delete(e.pointerId)};
 canvas.onwheel=e=>{e.preventDefault();scaleBy(e.deltaY<0?1.18:.85,e.clientX,e.clientY)};
 if(mode==='Satellite'||mode==='Relief'){
 image.onload=()=>{loaded=true;atlas(brush,Math.max(width,height)/470);if(render)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,tex);if(W&&H)paint()};
 image.src='data:image/jpeg;base64,${mode === "Satellite" || mode === "Relief" ? photo.jpeg : ""}'
 }
 window.onresize=resize;new ResizeObserver(resize).observe(canvas);resize();
 })();</script></html>`;
}
