(() => {
'use strict';
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const minimal = matchMedia('(prefers-reduced-motion: reduce)');
const icons = {
 mark: '<path fill="currentColor" stroke="none" d="M1 18 7 6h5l-6 12zm8 0 6-12h5l-6 12zM17 18l4-8 2 4-2 4z"/>',
 wallet: '<path d="M20 8V6.5H5a2 2 0 0 1-.4-4L16 1v5M3 5v13a3 3 0 0 0 3 3h14v-4m1-6h-5a3 3 0 1 0 0 6h5z"/><path d="M16 14h.2"/>',
 date: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18M7 15l3 3 6-5"/>',
 purpose: '<path d="m2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5"/>',
 down: '<path d="m5 9 7 7 7-7"/>',
 right: '<path d="m9 5 7 7-7 7"/>',
 signal:'<path d="M2 13h5l3-8 4 14 3-8 2 2h3"/>',
 arrow:'<path d="M2 12h19M14 5l7 7-7 7"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>'
};
for(const node of $$('[data-icon]')){
 node.setAttribute('aria-hidden','true');
 node.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+icons[node.dataset.icon]+'</svg>';
}

// Guilloché lines pick up the materials in each illustration.
function decorate(){
 let paths='';
 for(let n=0;n<32;n++){
   const d='M-10 '+(110+n*1.35)+' C 120 '+(48+n*3.8)+',200 '+(182-n*2.4)+',390 '+(-8+n*2.2);
   paths += '<path d="'+d+'"/>';
 }
 $('.engraving').innerHTML='<svg viewBox="0 0 340 110" preserveAspectRatio="none" fill="none" stroke="currentColor" stroke-width=".62">'+paths+'</svg>';
}
decorate();

// calculator.js owns amounts and rates; app.js handles submission. Only format the rendered quote here.
const range=$('#amount');
let frame, current;
function setCurrency(node,value){
 const currency=document.createElement('small');
 currency.textContent='NT$';
 node.replaceChildren(currency,document.createTextNode(' '+value));
}
function update(first){
 const progress=(range.valueAsNumber-Number(range.min))/(Number(range.max)-Number(range.min));
 range.style.setProperty('--progress',progress*100+'%');
 document.documentElement.style.setProperty('--position',progress);
 range.setAttribute('aria-valuetext','新台幣 '+range.valueAsNumber.toLocaleString('zh-TW')+' 元');
 setCurrency($('#amount-value'),range.valueAsNumber.toLocaleString('zh-TW'));
 const dst=$('#payment');
 const value=Number(dst.textContent.replace(/[^0-9]/g,''));
 cancelAnimationFrame(frame);
 const start=current??value, time=performance.now();
 function roll(now){
   const t=first||minimal.matches?1:Math.min(1,Math.max(0,(now-time)/240));
   current=start+(value-start)*(1-Math.pow(1-t,3));
   setCurrency(dst,Math.round(current).toLocaleString('zh-TW'));
   if(t<1)frame=requestAnimationFrame(roll);
 }
 roll(time);
 if(!first)document.dispatchEvent(new CustomEvent('reprice',{detail:{progress}}));
}
range.addEventListener('input',()=>update(false));
for(const b of $$('[data-term]'))b.addEventListener('click',()=>{
 update(false);
 if(!minimal.matches&&b.animate){
  b.animate([{transform:'scale(.92)'},{transform:'scale(1.04)'},{transform:'none'}],{duration:290});
  $('.engraving').animate([{translate:'0 0'},{translate:'-2% -8%'},{translate:'0 0'}],{duration:550});
 }
});
update(true);
for(const [id,selector] of [['#costs','#detail'],['#uses','#purpose']]){
 const modal=$(id);
 const close=()=>modal.close?modal.close():modal.removeAttribute('open');
 $(selector).onclick=()=>modal.showModal?modal.showModal():modal.setAttribute('open','');
 modal.querySelector('.dialog-head button').onclick=close;
 modal.addEventListener('click',e=>{
  if(e.target!==modal)return;
  const box=modal.getBoundingClientRect();
  if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)close();
 });
 for(const choice of modal.querySelectorAll('.purposes button')){
  choice.addEventListener('click',()=>{$('#purpose-value').textContent=choice.textContent;close()});
 }
}
})();

(() => {
'use strict';
const art=document.querySelector('.art');
const img=art.querySelector('img'),canvas=art.querySelector('canvas');
const g=canvas.getContext('2d',{alpha:false});
if(!g||!window.IntersectionObserver||!img.decode)return;
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const {sin,cos,PI,pow}=Math, tau=PI*2, W=390,H=195;
const clamp=x=>Math.min(1,Math.max(0,x));
let phase=0, last=-1, token, onScreen=false, loaded=false;
let px=0, py=0, mx=0, my=0, energy=0, amount=0, goal=0;
const scale=2;
g.scale(scale,scale);
const hero=document.querySelector('header');
function follow(e){
 const b=hero.getBoundingClientRect();
 mx=(e.clientX-b.left)/b.width-.5;
 my=(e.clientY-b.top)/b.height-.5;
}
hero.addEventListener('pointermove',follow);
hero.addEventListener('pointerleave',()=>{mx=my=0;});
hero.addEventListener('pointerdown',e=>{follow(e);energy=1});
document.addEventListener('reprice',e=>{energy=1;goal=e.detail.progress});
function halo(x,y,r,color){
 const grad=g.createRadialGradient(x,y,0,x,y,r);
 grad.addColorStop(0,color);grad.addColorStop(1,'#fff0');
 g.fillStyle=grad;g.fillRect(x-r,y-r,r*2,r*2);
}
function sparkle(x,y,r){
 if(r<.5)return;
 halo(x,y,r*1.95,'#fffffff0');
 g.fillStyle='white';g.beginPath();
 g.moveTo(x,y-r);
 g.quadraticCurveTo(x,y,x+r*.85,y);
 g.quadraticCurveTo(x,y,x,y+r);
 g.quadraticCurveTo(x,y,x-r*.85,y);
 g.quadraticCurveTo(x,y,x,y-r);
 g.fill();
}
function ellipse(x,y,w,h,stroke,angle=0){
 g.strokeStyle=stroke;g.beginPath();g.ellipse(x,y,w,h,angle,0,tau);g.stroke();
}
function bead(x,y,r,c1='#acdfff80',c2='#ecfbffdd'){
 const grad=g.createRadialGradient(x-r*.35,y-r*.48,.05,x,y,r);
 grad.addColorStop(0,'white');grad.addColorStop(.29,'#ffffff5c');
 grad.addColorStop(.76,c1);grad.addColorStop(1,c2);
 g.fillStyle=grad;g.beginPath();g.arc(x,y,r,0,tau);g.fill();
}
// Displace the free ends of fins / paper along the vertical axis.
// Anchor both edges of the artboard, and leave the type region still.
function sweep(t){
 const u=t*1.84;
 const bend=x=>sin(u-8*x)*5+sin(u-11*x)*(x*x*7)+3*energy;
 const w=canvas.width, h=canvas.height;
 const sw=img.naturalWidth/w;
 g.save();g.setTransform(1,0,0,1,0,0);
 // Draw contiguous columns at device pixel boundaries to avoid seams.
 g.drawImage(img,0,0,sw*310,img.naturalHeight,0,0,310,h);
 for(let col=310;col<w;col+=2){
  const v=col/w;
  const delta=bend(v)*clamp((v-.4)*7);
  const pivot=.64;
  const start=delta*scale;
  const scaleY=1-start/(h*pivot);
  const y0=Math.min(0,start),y1=Math.max(h,start+h*scaleY);
  g.drawImage(img,col*sw,0,2*sw,img.naturalHeight,col,y0,2,y1-y0);
 }
 g.restore();
}
function gold(t){
 g.lineWidth=1.35;
 for(let i=0;i<4;i++){
  const u=(t*.38+i*.25)%1;
  g.globalAlpha=sin(PI*u)*.96;
  ellipse(308,157,122*u+9,17*u+1,'#fffbe8');
 }
 g.globalAlpha=1;
 for(let i=0;i<17;i++){
  const j=(t*.52+i*.271)%1,dir=i%2?1:-1;
  const y=154-(23+38*(i%5)/4+energy*40)*4*j*(1-j);
  g.globalAlpha=sin(PI*j);
  bead(306+dir*(18+j*(38+i*4)),y,(i%3+1)*.94,'#ffc345cd','#fffef1');
 }
 g.globalAlpha=1;
}

const glints=[[239,38],[261,73],[344,92],[285,127],[362,40]];
function paint(now){
 token=requestAnimationFrame(paint);
 if(last!==-1&&now-last<32)return;
 const dt=last===-1 ? .03 : Math.min(.09,(now-last)/1000);
 last=now;phase+=dt*(1+energy*.68);
 const t=phase;
 px+=(mx-px)*.16;py+=(my-py)*.16;amount+=(goal-amount)*.19;
 energy*=Math.exp(-3.1*dt);
 g.save();
 sweep(t);
 gold(t);
 glints.forEach(([x,y],i)=>{
   const f=pow((cos(i*2.81+t*2.55)+1)/2,6);
   sparkle(x,y,f*(7+2*sin(i))+energy*4);
 });
 g.restore();
 const drift=1;
 canvas.style.transform='translate('+(px*9+sin(t)*2*drift)+'px,'+(py*9+cos(t)*2.5*drift-energy*2)+'px) scale('+(1.077+amount*.042+energy*.016)+')';
 art.classList.add('ready');
}
function refresh(){
 cancelAnimationFrame(token);last=-1;
 if(!loaded||reduce.matches){art.classList.remove('ready');return}
 if(onScreen&&!document.hidden)token=requestAnimationFrame(paint);
}
new IntersectionObserver(entries=>{onScreen=entries[0].isIntersecting;refresh()}).observe(hero);
if(reduce.addEventListener)reduce.addEventListener('change',refresh);
document.addEventListener('visibilitychange',refresh);
img.decode().then(()=>{loaded=true;refresh()}).catch(()=>{});
})();
