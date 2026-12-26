// Disk coordinates are measured in galactic radii. Camera looks along -Z.
const canvas=document.querySelector('canvas'),gl=canvas.getContext('webgl2',{alpha:false,antialias:false});
if(!gl){document.querySelector('output').textContent='请用开启硬件加速的 Chrome 打开，当前浏览器不支持 WebGL 2';throw Error('WebGL 2 required')}
const shared=`#version 300 es
precision highp float;
uniform vec2 res,center,hand;
uniform float size,t,rot,tilt,roll,hole,burst,split,side,power,pinch,flow,fade,swipe;
mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float phase(float r){return rot+4.35*log(.16+r)+.6*sin(4.*r)+.32*sin(t*.20943951-3.*r);}

`;
function program(v,f){
 const p=gl.createProgram();
 for(const [k,s] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
 const a=gl.createShader(k);gl.shaderSource(a,shared+s);gl.compileShader(a);
 if(!gl.getShaderParameter(a,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(a));gl.attachShader(p,a)}
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
 const loc={};return u=>{gl.useProgram(p);for(const [key,x] of Object.entries(u)){let l=loc[key]??=gl.getUniformLocation(p,key);if(l!==null)Array.isArray(x)?gl.uniform2fv(l,x):gl.uniform1f(l,x)}}
}
const quad=`void main(){gl_Position=vec4(vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.),0.,1.);}`;
const dust=program(quad,`
out vec4 color;
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float fb(vec2 p){float n=0.,a=.52;for(int i=0;i<6;i++){n+=a*noise(p);p=mat2(1.68,1.27,-1.27,1.68)*p+12.3;a*=.51;}return n;}
void main(){
 vec2 q=(gl_FragCoord.xy-res*.5)/size-center;
 float d=length(q);
 vec2 b=turn(-roll)*q;
 vec2 p=b;p.y/=max(.12,cos(tilt));p*=4./max(1.,4.+p.y*sin(tilt));
 float r=length(p);
 vec3 gold=vec3(1.,.55,.22),ice=vec3(.32,.58,1.);
 vec3 c=vec3(0);
 if(r<1.7){
 vec2 uv=turn(-phase(r))*p;
 float n=fb(uv*6.),a=atan(uv.y,uv.x)+.78*(n-.5);
 float arm=pow(.5+.5*cos(3.*a),4.)+.34*pow(.5+.5*cos(6.*a+1.6),6.);
 float fil=fb(uv*32.+n*3.);
 float fog=(.12+arm)*pow(n*1.95,2.7)*(.25+fil*1.65)*exp(-2.35*r)*(1.-smoothstep(.74,1.65,r));
 c+=mix(gold,ice,smoothstep(.07,.52,r))*.89*fog;
 c+=gold*.36*exp(-r*3.8)*fil;
 c*=1.-.85*smoothstep(.48,.68,fil+.18*sin(a*3.))*smoothstep(.05,.28,r);
 c+=gold*exp(-r*6.)*.69;
 c*=1.-hole*.67;
 }
 c+=vec3(1.,.65,.34)*(.64*exp(-d*10.)+1.8*exp(-d*38.)+.045*exp(-d*2.))*(1.-hole);
 c+=vec3(1.,.86,.69)*exp(-abs(b.y)*180.-abs(b.x)*7.)*.44*(1.-hole);
 if(hole>.001){
 float ring=abs(d-.179-.013*b.y);
 float belt=length(vec2(b.x,b.y*6.5));
 c+=hole*gold*(.045/(ring+.005)*(.8+b.x)*exp(-ring*20.)+exp(-belt*2.)*(.68+fb(vec2(belt*22.,b.x*4.+t*.52))));
 c*=smoothstep(.16,.174,d+1.-hole);
 }
 c+=gold*exp(-abs(d-burst*2.1)*29.)*burst*exp(-burst*5.)*2.;
 c=mix(c,vec3(.25,.65,1.)*(.075*exp(-d*3.)+1.7*exp(-d*56.)+.4*exp(-abs(b.y)*170.-abs(b.x)*6.)),pinch);
 color=vec4((1.-exp(-c))*fade*(split>0.?.5+.5*smoothstep(0.,.63,split):1.)*exp(-burst*2.8),1.);
}`);
const stars=program(`
layout(location=0) in vec4 seed;
layout(location=1) in vec4 rand;
out vec3 light;out float flare;out vec2 ray;
void main(){
 float r=seed.x;
 float a=phase(r)+seed.y+hole*2.3+burst*(rand.z-.5);
 vec3 p=vec3(r*cos(a),r*sin(a),seed.z);
 p.z+=.013*sin(a*3.+r*12.+t*.62831853);
 p.yz=turn(tilt)*p.yz;p.xy=turn(roll)*p.xy;
 p+=burst*(normalize(p)*(.22+rand.x*rand.x*2.5)+vec3(rand.xy-.5,rand.z-.38)*.79);
 float z=4./max(.2,4.-p.z);
 vec2 q=p.xy*z;
 vec2 delta=hand-center-q;
 // A field spanning the spiral arms, with an orbit around the fingertip.
 float pull=power*exp(-dot(delta,delta)*1.25);
 q+=vec2(-delta.y,delta.x)*pull*.68;
 if(flow>0.){
   float age=fract(rand.y+t*(.39+.31*rand.z));
   float radius=.025+age*age*3.05;
   float angle=rand.x*6.283185+roll+.23*sin(t+rand.z*6.)+.45*age;
   vec2 wind=turn(roll)*vec2(cos(angle),sin(angle)*(.55+.55*cos(tilt)));
   q=mix(q,wind*radius,flow);
 }
 if(pinch>0.){
   float theta=seed.y+rot*3.+t*(1.5-r)+r*5.;
   float radius=.49+.08*sin(3.*theta+t)+.64*seed.z+.055*r;
   vec2 orbit=vec2(cos(theta),sin(theta)*.37)*radius;
   orbit=turn(roll+floor(rand.y*3.)*1.0472)*orbit;
   q=mix(q,orbit,pinch);
 }
 q+=pull*delta*.67+vec2(swipe,0.)*exp(-delta.y*delta.y*11.)*rand.x;
 q*=1.+hole*.026/(dot(q,q)+.015);
 float lum=pow(rand.w,12.);
 float w=(.66+1.2*rand.w+lum*3.5)*size/640.*z;
 vec3 tint=mix(vec3(1.,.64,.32),vec3(.39,.65,1.),smoothstep(.13,.53,r+seed.w*.18-hole));
 if(rand.x>.91)tint=vec3(1.,.87,.7);
 tint=mix(tint,mix(vec3(1.,.63,.32),vec3(.4,.7,1.),smoothstep(.29,.65,rand.z)),flow);
 tint=mix(tint,mix(vec3(.13,.43,1.),vec3(.63,.95,1.),rand.x),pinch);
 light=tint*(.11+lum*.86)*(.85+.15*sin(t*2.0943951+rand.x*555.))*fade;
 light*=smoothstep(.162,.18,length(q)+1.-hole);
 light*=mix(1.,.85,pinch);
 if(flow>0.){
   float age=fract(rand.y+t*(.39+.31*rand.z));
   light*=mix(1.,smoothstep(.06,.44,age)*(1.-smoothstep(.86,1.,age))*1.25,flow);
   w=mix(w,(1.+lum*5.)*size/640.,flow);
 }
 flare=step(.9975,rand.w);
 if(side==0.){
 q=(seed.xy*2.-1.)*res/size*.56+vec2(sin(t*.20943951+rand.x),cos(t*.20943951+rand.y))*.019;
 q*=1.+hole*.03/(dot(q,q)+.02);
 light=mix(vec3(.48,.69,1.),vec3(1.,.84,.62),rand.y)*(.19+lum*.85)*(.8+.2*sin(t*1.88495559+rand.z*601.))*smoothstep(.17,.19,length(q)+1.-hole);
 w=(1.1+rand.w+lum*4.)*max(.68,min(res.x,res.y)/900.);
 }
 gl_Position=vec4((q+center)*size*2./res,0.,1.);
 ray=normalize(vec2(q.x,-q.y));
 gl_PointSize=max(1.,w)*(1.+4.*flare);
 if(side!=0.&&rand.w>.956)gl_PointSize+=burst*min(54.,w*6.);
}`,`
in vec3 light;in float flare;in vec2 ray;out vec4 color;
void main(){vec2 p=abs(gl_PointCoord-.5)*2.;float r=length(p);
 float v=exp(-5.*r*r)+.13*exp(-2.*r);
 if(flare>.5)v=exp(-r*21.)*3.+.18*exp(-r*4.)+.31*exp(-min(p.x,p.y)*85.-r*3.);
 if(side!=0.&&burst>0.&&length(light)>.01){
 vec2 u=(gl_PointCoord-.5)*2.;
 float along=dot(ray,u),crosswise=dot(vec2(-ray.y,ray.x),u);
 float trail=exp(-abs(crosswise)*19.-abs(along)*3.)*1.55;
 v=mix(v,trail,smoothstep(0.,.56,burst));
 }
 color=vec4(light*v,1.);}`);
let state=301;
function rng(){state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296}
function normal(){return Math.sqrt(-2*Math.log(1-rng()))*Math.sin(6.283185*rng())}
const count=186000,sky=13500,data=new Float32Array((count+sky)*8);
for(let i=0;i<sky+count;i++){
 const r=.008+Math.pow(rng(),.89)*(.74+.46*rng()),band=rng();
 data.set(i<sky?[rng(),rng(),0,0]:[r,Math.floor(rng()*3)*2.094395+normal()*(band<.68?.115+.037/r:1.85),normal()*(.012+.06*Math.exp(-6*r)+.022*band),normal()],i*8);
 data.set([rng(),rng(),rng(),rng()],i*8+4);
}
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
for(let i=0;i<2;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,i*16)}
gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
function render(u){
 const {width,height}=canvas.getBoundingClientRect(),ratio=Math.min(devicePixelRatio,Math.sqrt(3400000/(width*height)));
 const w=Math.round(width*ratio),h=Math.round(height*ratio);
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h)}
 gl.clearColor(.007,.012,.029,1);gl.clear(gl.COLOR_BUFFER_BIT);
 const portrait=h>w,base=Math.min(w*.48,h*.76);
 Object.assign(u,{res:[w,h],size:base,center:[0,0],side:0});
 stars(u);gl.drawArrays(gl.POINTS,0,sky);
 u.roll+=portrait?.75:0;if(portrait)u.size*=1.14;
 u.size*=u.zoom*(1-.36*u.hole)*(1-.43*u.split);
 u.hand=[u.hand[0]*w/u.size,u.hand[1]*h/u.size];
 for(const side of u.split>0?[-1,1]:[1]){
 const sep=.51*u.split*base/u.size*side;
 const v={...u,center:portrait?[.15*sep,sep]:[sep,.185*sep],side,rot:u.rot+side*u.split*1.6,roll:u.roll+side*u.split*.54};
 v.center[0]+=u.offset[0]*w/u.size;
 v.center[1]+=u.offset[1]*h/u.size;
 dust(v);gl.drawArrays(gl.TRIANGLES,0,3);
 stars(v);gl.drawArrays(gl.POINTS,sky+(side<0?count/2:0),u.split>0?count/2:count)
 }
}
