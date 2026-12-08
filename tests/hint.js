// 막혔을 때의 단서 점검: 같은 자리에서 75초 넘게 나아가지 못하면 넋이 되돌아와 다음에 붙잡을 것 위에 앉고, 나아가면 다시 앞서 간다.
const g=require('./h4.js');const {run,until}=g;const E=g.ev;
const ok=(name,c,x='')=>console.log((c?'   ':'!! ')+name+' '+x);
const go=(ord,age)=>{g.initWorld();E("state='play'");E(`AGE=${age};pendingAge=${age};cpi=checkpoints.findIndex(c=>c.ord===${ord});spawn();lantern.inHand=false;lantern.held=true;spirit.st='walk';spirit.a=1;spirit.x=p.x+100`);run(.2);};
// 말뚝 펄 앞에서 서성인다
go(1,0);until(()=>g.p.x+14>=1056,{right:1},6);run(1,{left:1});
ok('75초 전에는 넋이 앞서 있다',!g.spirit.hint&&g.spirit.x>g.p.x,'넋 x '+(g.spirit.x|0));
for(let i=0;i<40;i++){run(1,{left:1});run(1,{right:1});}
ok('막히면 넋이 말뚝 위로 돌아온다',!!g.spirit.hint&&Math.abs(g.spirit.x-E("MUDS[0].stakes[0]"))<3,'넋 x '+(g.spirit.x|0)+' y '+(g.spirit.y|0)+' 막힘 '+E("stuckT").toFixed(0)+'초');
// 말뚝을 잡고 건너면 다시 앞서 간다
until(()=>g.p.x+7>=1129||g.p.dead,{right:1},8);run(.05,{grab:1});run(.8,{grab:1});g.setJump();run(.8,{right:1,jump:1});run(3,{right:1});
ok('나아가면 단서가 풀린다',!g.spirit.hint&&!g.spirit.back,'아이 x '+(g.p.x|0)+' 넋 x '+(g.spirit.x|0));until(()=>g.p.x>1300||g.p.dead,{right:1},6);run(1.5,{right:1});ok('건너가면 넋이 다시 앞서 간다',g.spirit.x>g.p.x+50,'아이 x '+(g.p.x|0)+' 넋 x '+(g.spirit.x|0)+' 죽음 '+g.p.dead);
// 단서 자리들이 모두 숫자인지(오타 점검)
let bad=0;E("HINTS").forEach((h,i)=>{try{g.initWorld();E("state='play'");E(`p.x=${(h.a+h.b)/2}`);const q=h.at();if(!q.every(Number.isFinite))bad++;}catch(e){if(!/undefined|null/.test(String(e)))bad++;}});
ok('단서 목록 '+E("HINTS.length")+'개 읽힘',bad===0,'문제 '+bad);
