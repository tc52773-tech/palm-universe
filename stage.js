const out=document.querySelector('output'),bar=document.querySelector('aside'),camButton=bar.firstElementChild;
let hide,clearMsg;
function say(msg,ms=2300){out.textContent=msg;out.style.opacity=1;clearTimeout(clearMsg);clearMsg=setTimeout(()=>out.style.opacity=0,ms)}
function controls(){document.body.classList.add('active');clearTimeout(hide);hide=setTimeout(()=>document.body.classList.remove('active'),2100)}
const sat=x=>Math.max(0,Math.min(1,x)),smooth=x=>sat(x)**2*(3-2*sat(x));
let time=0,auto=true,paused=false,prev=performance.now(),blast=10,lastMotion=0;
const initial=()=>({t:0,rot:0,tilt:1,roll:.32,hole:0,split:0,burst:0,fade:1,hand:[0,0],power:0,pinch:0,flow:0,offset:[0,0],swipe:0,zoom:1});
let scene=initial(),goal=initial();
function movie(t){
 const ramp=(a,b)=>smooth((t-a)/(b-a)),pulse=(a,b,c,d)=>ramp(a,b)-ramp(c,d);
 const hole=pulse(7,10,12.1,12.55),split=pulse(16,19,22,23.8);
 const burst=1.04*(1-ramp(0,1.48)+ramp(29.24,30))+1.28*pulse(12.12,12.92,13,15.8)+.91*pulse(23.6,24.5,24.5,27.3);
 return {...initial(),t,rot:t*Math.PI/15+.22*Math.sin(t*Math.PI/5)+Math.PI*2*ramp(7,12.8),hole,split,burst,
 tilt:1+.31*pulse(1,3,3,5)-.45*pulse(3,6,6,9)+.28*hole-.29*split,
 roll:.32+.39*Math.sin(t*Math.PI/15)-.46*hole,
 zoom:1+.47*pulse(0,1.6,1.6,4)+.37*hole+.5*pulse(24,25,25,29),fade:1};
}
function manual(){
 bar.children[2].textContent='暂停';
 if(auto){auto=false;goal={...initial(),roll:scene.roll,tilt:scene.tilt};blast=10}
 paused=false
}
function explode(){manual();blast=0;goal.hole=goal.split=0}
function tick(now){
 const dt=Math.min(.1,(now-prev)/1000);prev=now;
 if(!paused){
 if(auto){time=(time+dt)%30;scene=movie(time)}
 else{
 blast+=dt;goal.burst=goal.flow ? 1.12 : 1.4*smooth(blast/.63)*(1-smooth((blast-.65)/2.4));
 goal.swipe*=Math.exp(-dt*3);
 const k=1-Math.exp(-dt*7);
 for(const key of ['hole','split','burst','power','pinch','flow','zoom','tilt','roll','swipe','fade'])scene[key]+=(goal[key]-scene[key])*k;
 for(const axis of ['hand','offset'])for(let i=0;i<2;i++)
   scene[axis][i]+=(goal[axis][i]-scene[axis][i])*(1-Math.exp(-dt*13));
 const speed=now-lastMotion>3000 && tracking && !goal.flow ? .045 : 1;
 scene.t+=dt*speed;scene.rot+=dt*speed*(.145+scene.hole*.88)
 }}
 render({...scene});requestAnimationFrame(tick)
}
let stream,tracker,tracking=false,loading=false,frameId,lastSeen=0,prior=null,separated=false;
let gesture='',candidate='',since=0,aspect=4/3;
function resetHand(){
 tracking=false;prior=null;gesture=candidate='';separated=false;
 Object.assign(goal,{power:0,pinch:0,flow:0,offset:[0,0],swipe:0});
}
let showPose=false;
const poseNames={open:'张掌 · 星流',pinch:'捏合 · 星环',fist:'握拳 · 黑洞',point:'食指 · 牵引',pair:'双手 · 分裂',neutral:'放松 · 银河'};
function interpret(hands,now,world){
 if(auto||paused)return;
 if(!hands.length){if(tracking&&now-lastSeen>650){resetHand();if(showPose)say("手已离开画面",1600)}return}
 const h=hands[0],dist=(a,b)=>Math.hypot((a.x-b.x)*aspect,a.y-b.y);
 const wrist=h[0],p=h[9],scale=Math.max(.035,dist(p,wrist),dist(h[5],h[17])*.92);
 // Compare tips with their middle joints so curled fingertips meeting the thumb
 // inside a fist don't count as a precision grip.
 // Use 3D distances for gestures and mirrored image coordinates for framing.
 const length3=(i,j)=>Math.hypot(world[i].x-world[j].x,world[i].y-world[j].y,world[i].z-world[j].z);
 const palmLength=world && length3(9,0);
 const reach=i=>palmLength ? length3(i,0)/palmLength : dist(h[i],wrist)/scale;
 const straight=i=>reach(i)>1.28 && reach(i)>reach(i-2)+.095;
 const others=[12,16,20].filter(straight).length;
 const gap=palmLength ? length3(4,8)/palmLength : dist(h[4],h[8])/scale;
 const pinched=gap<(gesture==='pinch' ? .39 : .26) &&
   (others>=1 || (reach(8)>1.23 && reach(8)>reach(6)-.12));
 const width=(h[17].x-h[5].x)*aspect,dy=h[17].y-h[5].y;
 const face=(width*(wrist.y-p.y)-dy*(wrist.x-p.x)*aspect)/(scale*scale);
 const edge=Math.abs(face)<.19;
 let next=hands.length===2?'pair':pinched?'pinch':
   straight(8)&&others===0?'point':others>=2&&straight(8)?'open':
   others===0&&!straight(8)&&reach(8)<1.32?'fist':'neutral';
 if(gesture==='open'&&edge&&next!=='pair'&&reach(8)>1.28)next='open';
 if(next!==candidate){candidate=next;since=now}
 // Debounce intermittent poses during a rapid opening or palm flip.
 if(next!==gesture&&now-since>=(next==='neutral'?190:next==='open'?45:85)){
   gesture=next;if(showPose)say(poseNames[gesture],3600000);lastMotion=now;blast=10;separated=false;
 }
 if(!tracking||Math.hypot(p.x-prior.x,p.y-prior.y)>.018||
    dist(h[8],prior.tip)>.025||Math.abs(face-prior.face)>.16){
   lastMotion=now;prior={...p,tip:h[8],face}
 }
 tracking=true;lastSeen=now;
 if(!gesture || (gesture==='pair')!==(hands.length===2))return;
 const pair=gesture==='pair',point=gesture==='point',pinch=gesture==='pinch',open=gesture==='open';
 const palm={x:(wrist.x+p.x*2)/3,y:(wrist.y+p.y*2)/3};
 const target=point?h[8]:pinch?{x:(h[4].x+h[8].x)/2,y:(h[4].y+h[8].y)/2}:palm;
 const map=v=>.43*Math.tanh((.5-v)*4.7);
 const x=map(target.x),y=map(target.y);
 const follow=open||pinch?1:point ? .58 : gesture==='fist' ? .72 : 0;
 if(open&&Math.abs(x-goal.hand[0])>.125)goal.swipe=Math.sign(x-goal.hand[0])*1.25;
 goal.offset=[x*follow,y*follow];goal.hand=[x,y];
 goal.power=+point;goal.pinch=+pinch;goal.flow=+open;
 goal.hole=+(gesture==='fist');goal.zoom=1;goal.split=0;
 if(pair){
   const b=hands[1][9],space=dist(p,b);
   goal.split=smooth((space-.17)/.55);
   if(space>.52)separated=true;
   if(separated&&space<.21){explode();separated=false}
   goal.zoom=1+sat((scale+dist(b,hands[1][0])-.43)*3)*1.75;
 }else{
   const angle=.28+Math.atan2((p.x-wrist.x)*aspect,wrist.y-p.y)+face*1.36;
   goal.roll+=Math.atan2(Math.sin(angle-goal.roll),Math.cos(angle-goal.roll));
   goal.tilt=open ? .9+.45*Math.sin(face*2.1):.43+sat(p.y)*.9;
 }
}
async function camera(){
 if(loading)return;
 if(stream){cancelAnimationFrame(frameId);stream.getTracks().forEach(t=>t.stop());stream=null;resetHand();camButton.classList.remove('on');say('摄像头已关闭');return}
 if(!navigator.mediaDevices||location.protocol==='file:'){say('请双击「启动掌中宇宙.command」开启本机手势模式',5000);return}
 loading=true;say('正在准备本机手势识别…',16000);
 try{
 if(!tracker){
 const {HandLandmarker,FilesetResolver}=await import('./vision_bundle.mjs');
 tracker=await HandLandmarker.createFromOptions(await FilesetResolver.forVisionTasks('.'),{baseOptions:{modelAssetPath:'./hand_landmarker.task'},numHands:2,runningMode:'VIDEO'})}
 const video=document.createElement('video');video.muted=video.playsInline=true;
 stream=await navigator.mediaDevices.getUserMedia({video:{width:640,height:480},audio:false});
 video.srcObject=stream;await video.play();aspect=video.videoWidth/video.videoHeight;manual();resetHand();camButton.classList.add('on');say('手势已开启 · 请张开手掌');
 let last=-100,vt=-1;
 function read(now){
 if(!stream)return;
 if(now-last>44&&vt!==video.currentTime&&video.readyState>=2){
 last=now;vt=video.currentTime;
 try{
   const result=tracker.detectForVideo(video,now);
   interpret(result.landmarks,now,result.worldLandmarks?.[0])
 }catch(e){console.error(e);loading=false;camera();say('识别中断，可按 C 重试');return}
 }
 frameId=requestAnimationFrame(read)}
 frameId=requestAnimationFrame(read);
 }catch(e){console.error(e);stream?.getTracks().forEach(t=>t.stop());stream=null;say('手势启动失败 · 请检查摄像头权限并使用本机 Chrome　'+e.name,5500)}
 finally{loading=false}
}
function key(k){
 if(k==='c')camera();
 if(k==='d'){
   showPose=!showPose;
   if(showPose)say(poseNames[gesture]||'手势提示已开启 · 按 C 开启摄像头',gesture?3600000:2400);
   else out.style.opacity=0;
 }
 if(k==='r'){showPose=false;out.style.opacity=0;auto=true;paused=false;time=0;scene=movie(0);resetHand();if(stream){camera();out.style.opacity=0}}
 if(k===' '){paused=!paused;bar.children[2].textContent=paused?'继续':'暂停'}
 if(k==='f')(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>say('请使用浏览器全屏功能'));
 if(k==='h')say('拖动旋转 · 长按坍缩，松开爆发 · 滚轮推进 · 1 银河 / 2 黑洞 / 3 双星 / 4 爆发 · 空格暂停',6500);
 if('1234'.includes(k)&&k.length===1){manual();goal.hole=+(k==='2');goal.split=+(k==='3');goal.zoom=1;blast=10;if(k==='4')explode()}
 bar.children[2].textContent=paused?'继续':'暂停'
}
window.onkeydown=e=>{if(!e.repeat&&!e.metaKey&&!e.ctrlKey&&!e.altKey){key(e.key.toLowerCase());if(e.key===' ')e.preventDefault()}};
bar.onclick=e=>{if(e.target.dataset.k){key(e.target.dataset.k);e.target.blur()}};bar.onpointermove=controls;
let down;
canvas.onpointerdown=e=>{
 manual();canvas.setPointerCapture(e.pointerId);down={x:e.clientX,y:e.clientY,roll:scene.roll,tilt:scene.tilt};
 down.timer=setTimeout(()=>{if(down){goal.hole=1;goal.split=0;down.held=true}},320)
};
canvas.onpointermove=e=>{
 if(!down){if(e.clientY>innerHeight*.8)controls();return}
 const dx=e.clientX-down.x,dy=e.clientY-down.y;
 if(Math.hypot(dx,dy)>6)clearTimeout(down.timer);
 goal.roll=down.roll+dx/innerWidth*4;goal.tilt=Math.max(.06,Math.min(1.42,down.tilt+dy/innerHeight*2));
};
canvas.onpointerup=canvas.onpointercancel=()=>{if(!down)return;clearTimeout(down.timer);if(down.held)explode();down=null};
canvas.onclick=e=>{if(e.clientY>innerHeight*.8)controls()};
canvas.onwheel=e=>{manual();goal.zoom=Math.min(4,Math.max(.48,goal.zoom*Math.exp(-e.deltaY*.002)))};
requestAnimationFrame(tick)
