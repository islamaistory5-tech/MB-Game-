(() => {
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
const $=id=>document.getElementById(id);
let W=960,H=540,scale=1,raf=0,running=false,paused=false,dead=false;
let player,platforms=[],gems=[],hazards=[],camera=0,worldEnd=0,level=1,score=0,gemCount=0,frame=0;
const keys={left:false,right:false,jump:false};let jumpQueued=false;
function resize(){const r=canvas.getBoundingClientRect();const d=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(r.width*d);canvas.height=Math.round(r.height*d);W=canvas.width;H=canvas.height;scale=W/960;}
new ResizeObserver(resize).observe(canvas);resize();
function reset(){level=1;score=0;gemCount=0;camera=0;frame=0;worldEnd=0;platforms=[];gems=[];hazards=[];player={x:90,y:300,vx:0,vy:0,w:29,h:43,onGround:false,inv:0};generateUntil(2600);updateHud();}
function updateHud(){$('level').textContent=level;$('gems').textContent=gemCount;$('score').textContent=score;}
function rand(seed){let x=Math.sin(seed*127.1+level*311.7)*43758.5453;return x-Math.floor(x);}
function generateUntil(target){
 while(worldEnd<target){
  const i=Math.floor(worldEnd/210),difficulty=Math.min(1.8,(level-1)*.075);
  const gap=rand(i+4)>(.78-difficulty*.12)?(65+rand(i+9)*65):0;
  const x=worldEnd+gap, width=145+rand(i+2)*105;
  const y=390+Math.sin(i*.8)*35-rand(i+7)*35;
  platforms.push({x,y,w:width,h:28});
  if(rand(i+11)>.20){for(let j=0;j<2+Math.floor(rand(i+14)*3);j++)gems.push({x:x+35+j*27,y:y-42-Math.sin(j)*10,r:9,taken:false});}
  if(i>3&&rand(i+18)>(.76-difficulty*.08))hazards.push({x:x+width*.55,y:y-22,w:25,h:22,base:x+width*.55,range:24+level*2,phase:rand(i+19)*6});
  worldEnd=x+width;
 }
}
function start(){reset();dead=false;paused=false;running=true;$('overlay').classList.add('hidden');$('pause-tag').hidden=true;loop();}
function finish(){running=false;dead=true;$('panel-title').textContent='Adventure Paused by Fate';$('panel-text').textContent=`You reached level ${level}, collected ${gemCount} gems and scored ${score}. Every new journey creates a fresh path.`;$('start-btn').textContent='TRY AGAIN';$('overlay').classList.remove('hidden');}
function jump(){if(player.onGround){player.vy=-13.5;player.onGround=false;}}
function update(){
 frame++;const speed=3.2+Math.min(3.8,level*.12);
 player.vx=(keys.right?speed:0)-(keys.left?speed:0);player.x+=player.vx;
 if(jumpQueued){jump();jumpQueued=false;}
 player.vy+=.62;player.y+=player.vy;player.onGround=false;
 for(const p of platforms){if(player.x+player.w>p.x&&player.x<p.x+p.w&&player.y+player.h>=p.y&&player.y+player.h<=p.y+24&&player.vy>=0){player.y=p.y-player.h;player.vy=0;player.onGround=true;}}
 for(const g of gems){if(!g.taken&&Math.hypot((player.x+player.w/2)-g.x,(player.y+player.h/2)-g.y)<25){g.taken=true;gemCount++;score+=25;}}
 for(const h of hazards){const hx=h.base+Math.sin(frame*.035+h.phase)*h.range;if(player.inv<=0&&player.x+player.w>hx&&player.x<hx+h.w&&player.y+player.h>h.y&&player.y<h.y+h.h){player.inv=70;player.vy=-7;score=Math.max(0,score-20);}}
 if(player.inv>0)player.inv--;
 camera=Math.max(0,player.x-250);generateUntil(camera+1500);
 score+=1;
 const nextLevel=1+Math.floor(Math.max(0,player.x-90)/850);
 if(nextLevel>level){level=nextLevel;updateHud();}
 platforms=platforms.filter(p=>p.x+p.w>camera-180);gems=gems.filter(g=>g.x>camera-100&&!g.taken);hazards=hazards.filter(h=>h.base>camera-100);
 updateHud();
 if(player.y>H+100)finish();
}
function rounded(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();}
function draw(){
 const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#092341');sky.addColorStop(.58,'#28617a');sky.addColorStop(1,'#e5a45e');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
 // distant mountains
 for(let i=0;i<7;i++){const x=((i*210-camera*.18)%1500+1500)%1500-100;ctx.fillStyle=i%2?'#183c55':'#214b60';ctx.beginPath();ctx.moveTo(x,H*.72);ctx.lineTo(x+130,H*.27+(i%3)*30);ctx.lineTo(x+280,H*.72);ctx.fill();}
 // floating lights
 for(let i=0;i<35;i++){let x=((i*137-camera*.3)%W+W)%W,y=45+(i*71)%230;ctx.fillStyle=`rgba(255,225,160,${.25+.3*Math.sin(frame*.04+i)})`;ctx.fillRect(x,y,2,2);}
 ctx.save();ctx.scale(scale,scale);ctx.translate(-camera,0);
 for(const p of platforms){ctx.fillStyle='#263f3d';rounded(p.x,p.y, p.w,p.h,7);ctx.fillStyle='#6d9b58';rounded(p.x,p.y,p.w,9,5);ctx.fillStyle='#9ac16a';ctx.fillRect(p.x+8,p.y+3,p.w-16,2);}
 for(const g of gems){if(g.taken)continue;ctx.save();ctx.translate(g.x,g.y);ctx.rotate(frame*.035);ctx.fillStyle='#72edff';ctx.strokeStyle='#e0ffff';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,-11);ctx.lineTo(8,0);ctx.lineTo(0,11);ctx.lineTo(-8,0);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();}
 for(const h of hazards){const x=h.base+Math.sin(frame*.035+h.phase)*h.range;ctx.fillStyle='#e65b4c';ctx.beginPath();ctx.moveTo(x,h.y+h.h);ctx.lineTo(x+h.w/2,h.y);ctx.lineTo(x+h.w,h.y+h.h);ctx.closePath();ctx.fill();ctx.fillStyle='#ffb06a';ctx.fillRect(x+8,h.y+14,9,4);}
 // player
 if(player.inv<=0||Math.floor(frame/5)%2===0){ctx.fillStyle='#152b3d';rounded(player.x+5,player.y+14,20,29,6);ctx.fillStyle='#d9a36c';rounded(player.x+7,player.y,17,18,7);ctx.fillStyle='#a83d37';ctx.beginPath();ctx.moveTo(player.x+6,player.y+8);ctx.lineTo(player.x-9,player.y+17);ctx.lineTo(player.x+8,player.y+21);ctx.fill();ctx.fillStyle='#f1d3a0';ctx.fillRect(player.x+19,player.y+7,3,3);ctx.fillStyle='#c7d7df';ctx.fillRect(player.x+23,player.y+22,4,15);}
 ctx.restore();
 // vignette + progress
 const vg=ctx.createRadialGradient(W/2,H/2,H*.25,W/2,H/2,H*.8);vg.addColorStop(0,'#0000');vg.addColorStop(1,'#06111b55');ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
}
function loop(){if(!running)return;if(!paused){update();draw();}raf=requestAnimationFrame(loop);}
function setButton(id,key){const el=$(id);const down=e=>{e.preventDefault();keys[key]=true;if(key==='jump')jumpQueued=true;};const up=e=>{e.preventDefault();keys[key]=false;};el.addEventListener('pointerdown',down);['pointerup','pointercancel','pointerleave'].forEach(t=>el.addEventListener(t,up));}
setButton('left-btn','left');setButton('right-btn','right');setButton('jump-btn','jump');
window.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp',' ','a','d','A','D','w','W'].includes(e.key))e.preventDefault();if(e.key==='ArrowLeft'||e.key==='a'||e.key==='A')keys.left=true;if(e.key==='ArrowRight'||e.key==='d'||e.key==='D')keys.right=true;if(e.key===' '||e.key==='ArrowUp'||e.key==='w'||e.key==='W')jumpQueued=true;if(e.key==='Escape')togglePause();});
window.addEventListener('keyup',e=>{if(e.key==='ArrowLeft'||e.key==='a'||e.key==='A')keys.left=false;if(e.key==='ArrowRight'||e.key==='d'||e.key==='D')keys.right=false;});
function togglePause(){if(!running)return;paused=!paused;$('pause-tag').hidden=!paused;$('pause-btn').textContent=paused?'▶ RESUME':'Ⅱ PAUSE';if(!paused)loop();}
$('start-btn').addEventListener('click',start);$('pause-btn').addEventListener('click',togglePause);
reset();draw();
})();