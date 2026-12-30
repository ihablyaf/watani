import heights from "../data/heights.json";
import shapes from "../data/shapes.json";
import places from "../data/places.json";
// All scripts and data are embedded locally. No external tile server or geolocation.
export function mapDocument(ids) {
  const areas = ids
    .filter((id) => shapes[id])
    .map((id) => [id, places[id].name, ...shapes[id]]);
  return `<!doctype html><html lang="fr"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'">
 <style>*{box-sizing:border-box;touch-action:none;-webkit-user-select:none;user-select:none}body{margin:0;overflow:hidden;background:radial-gradient(ellipse at 30% 30%,#d9efed,#99cecb);font:12px sans-serif;color:#184b4a}canvas{position:absolute;inset:0;width:100%;height:100%}nav{position:absolute;bottom:18px;right:10px;display:grid;gap:5px}button{background:white;color:#084f48;border:1px solid #0a4d4122;border-radius:13px;height:40px;min-width:41px;font:bold 19px sans-serif;box-shadow:0 2px 5px #00402e15}#view{font-size:13px}#legend{position:absolute;left:12px;top:14px;font-weight:bold;letter-spacing:1px}footer{position:absolute;left:10px;bottom:5px;font-size:9px}</style>
 <style>html,body{width:100%;height:100%}#surface{cursor:grab}</style>
 <canvas id="terrain"></canvas><canvas id="surface"></canvas>
 <div id="legend">N ↑</div><nav><button aria-label="Zoom avant" id="plus">+</button><button aria-label="Zoom arrière" id="minus">−</button><button id="view">2D</button><button aria-label="Recentrer" id="reset">⌖</button></nav><footer>© OpenStreetMap · HCP 2024 · Mapzen / USGS</footer>
 <script>(()=>{
 const data=${JSON.stringify(areas).replaceAll("<", "\\u003c")};
 const elevation=atob('${heights.bytes}');
 const canvas=document.querySelector('#surface'),ground=document.querySelector('#terrain'),ctx=canvas.getContext('2d');
 const colors=['#f6c16b','#8ab787','#c1cb85','#63b9a5','#eab16e','#82cdb4','#ec9460','#edc883','#99bf86','#dd9860','#eeb879','#f3cd89'];
 const numbered=data[0][0].length===2;
 const regions=data.map(([id,name,path,l,t,r,b],i)=>({id,name,path:new Path2D(path),l,t,r,b,color:colors[numbered?Number(id)-1:(i*5+1)%12]}));
 const minX=Math.min(...regions.map(a=>a.l)),minY=Math.min(...regions.map(a=>a.t)),width=Math.max(...regions.map(a=>a.r))-minX,height=Math.max(...regions.map(a=>a.b))-minY;
 const tex=document.createElement('canvas'),brush=tex.getContext('2d');
 tex.width=1536;tex.height=1536;
 brush.scale(1536/width,1536/height);brush.translate(-minX,-minY);
 for(const a of regions){brush.fillStyle=a.color;brush.fill(a.path,'evenodd');brush.strokeStyle='#fffce4';brush.lineWidth=Math.max(width,height)/305;brush.stroke(a.path)}
 function h(x,y){return elevation.charCodeAt(Math.round(y/400)*401+Math.round(x/400))||0}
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
 const z=h(x,y),slope=h(x+400,y+400)-h(x-400,y-400);
 vertices.push(i/N,j/N,z,Math.max(.48,Math.min(1.21,.97+slope*.009+z*.0003)));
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
 let relief=!!render, W,H,D,zoom=1,dx=0,dy=0,hit=[],left,top,sx,sy,depth;
 const view=document.querySelector('#view');
 if(!render)view.style.display='none';
 function resize(){W=canvas.clientWidth;H=canvas.clientHeight;if(!W||!H)return;D=Math.min(2,devicePixelRatio||1);for(const c of [canvas,ground]){c.width=W*D;c.height=H*D}paint()}
 function paint(){
 const tilt=relief?.84:1,scale=Math.min((W-56)/width,(H-58)/(height*tilt))*zoom;
 sx=width*scale;sy=height*scale*tilt;
 depth=relief?Math.min(.102,.06*Math.sqrt(zoom)):0;
 left=(W-sx)/2+dx;top=(H-sy)/2+dy;
 ground.style.display=relief?'block':'none';
 view.textContent=relief?'2D':'3D';
 ctx.setTransform(D,0,0,D,0,0);ctx.clearRect(0,0,W,H);
 if(relief)render(sx,sy,depth);else ctx.drawImage(tex,left,top,sx,sy);
 hit=[];
 for(const a of regions){
 let x=left+((a.l+a.r)/2-minX)*sx/width,y=top+((a.t+a.b)/2-minY)*sy/height;
 if(numbered){const p=[[.52,.44],[.52,.43],[.5,.44],[.44,.47],[.56,.5],[.49,.47],[.49,.52],[.56,.46],[.46,.53],[.54,.57],[.5,.52],[.51,.52]][+a.id-1];x=left+(a.l+(a.r-a.l)*p[0]-minX)*sx/width;y=top+(a.t+(a.b-a.t)*p[1]-minY)*sy/height;}
 if(x<0||y<0||x>W||y>H)continue;
 const text=numbered&&zoom<1.8?a.id:a.name;
 ctx.font='bold 11px sans-serif';
 const half=Math.min(96,Math.max(11,ctx.measureText(text).width/2+7));
 if(numbered&&zoom<1.8){
 const offsets=[[0,-4],[5,0],[5,2],[-8,-1],[0,2],[-8,0],[-4,3],[3,4],[1,3],[0,0],[0,0],[0,0]][+a.id-1];
 x+=offsets[0];y+=offsets[1];
 }else if(hit.some(b=>Math.abs(b.x-x)<half+b.half+1&&Math.abs(b.y-y)<23))continue;
 ctx.fillStyle='#104c45';ctx.beginPath();ctx.roundRect(x-half,y-11,half*2,22,11);ctx.fill();
 ctx.fillStyle='white';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,x,y+1,half*2-7);hit.push({x,y,half,id:a.id});
 }
 }
 function select(x,y){
 let id=hit.find(b=>Math.abs(b.x-x)<b.half&&Math.abs(b.y-y)<12)?.id;
 ctx.save();ctx.resetTransform();
 const a=minX+(x-left)*width/sx;let b=minY+(y-top)*height/sy;
 for(let i=0;i<4;i++)b=minY+(y-top+h(a,b)*depth)*height/sy;
 id=id||regions.find(r=>ctx.isPointInPath(r.path,a,b,'evenodd'))?.id;ctx.restore();
 if(id){if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(id);else parent.postMessage({watani:id},'*')}
 }
 function scaleBy(f,x=W/2,y=H/2){const z=Math.max(1,Math.min(12,zoom*f));dx=(dx+W/2-x)*z/zoom+x-W/2;dy=(dy+H/2-y)*z/zoom+y-H/2;zoom=z;if(zoom===1)dx=dy=0;paint()}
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
 window.onresize=resize;new ResizeObserver(resize).observe(canvas);resize();
 })();</script></html>`;
}
