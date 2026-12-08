const fs=require('fs');
const P=new Proxy(function(){},{get:(t,k)=>k==='createImageData'?(w,h)=>({data:new Uint8ClampedArray(w*h*4)}):P,apply:()=>P,set:()=>true});
const el=()=>({getContext:()=>P,style:{},addEventListener(){},width:0,height:0});
global.document={getElementById:id=>id==='c'?el():{style:{}},createElement:el,querySelectorAll:()=>[]};
global.window=global;global.innerWidth=800;global.innerHeight=400;global.devicePixelRatio=1;
global.addEventListener=()=>{};global.matchMedia=()=>({matches:false});global.requestAnimationFrame=()=>{};
let src=fs.readFileSync(__dirname+'/game.js','utf8')+`
;module.exports={get p(){return p},get objs(){return objs},get lantern(){return lantern},get spirit(){return spirit},get wisp(){return wisp},get fish(){return fish},get state(){return state},set state(v){state=v},keys,tick,get chLevel(){return chLevel},get deaths(){return deaths},get cpi(){return cpi},render,initWorld,ev:function(s){return eval(s)},stepPlayer,playerSolids,get t2(){return t2Level},setJump(){jumpBuf=.12},setCp(i){cpi=i;spawn();lantern.inHand=false;placeLanternAtCp();}};`;
const m={exports:{}};new Function('module',src)(m);const g=m.exports;
module.exports=g;
g.state='play';
const D=1/120;
g.idle=0;g.sim=0;const none=k=>!Object.values(k).some(Boolean);
g.run=(sec,k={})=>{for(const n in g.keys)g.keys[n]=!!k[n];const dead0=g.p.dead;for(let i=0;i<sec*120;i++)g.tick(D);g.sim+=sec;if(none(k)&&!dead0&&g.state==='play')g.idle+=sec;};
g.until=(cond,k={},max=20)=>{for(const n in g.keys)g.keys[n]=!!k[n];let i=0;for(;i<max*120&&!cond();i++)g.tick(D);g.sim+=i/120;if(none(k)&&g.state==='play')g.idle+=i/120;return i<max*120;};
g.jumpRight=(t=.9)=>{g.setJump();g.run(t,{right:1,jump:1});};
g.log=l=>console.log(l.padEnd(24),'x',g.p.x.toFixed(0),'발',(g.p.y+28).toFixed(1),'빠짐',g.p.sink.toFixed(1),'죽음',g.p.dead,'등불',g.lantern.held,'누운아이',g.deaths,'cp',g.cpi,'넋',g.spirit.x.toFixed(0),g.spirit.st);
g.bodies=()=>g.objs.filter(o=>o.type=='body').map(o=>o.x.toFixed(0)+'/'+o.y.toFixed(0)).join(' ');
