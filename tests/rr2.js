const g=require('./h4.js');g.ev('setChain(false)');   // 이어 붙인 방은 rk.js에서 따로 본다. 여기서는 원래 방만
const {run,until,log}=g;const E=g.ev;
const drive=(fn,max=20)=>{for(let i=0;i<max*120;i++){const k=fn();if(k===null)return true;for(const n in g.keys)g.keys[n]=!!k[n];if(k.jump&&g.p.onGround)g.setJump();g.tick(1/120);}return false;};
const O=n=>E("O"+n);
const start=(ord,age)=>{g.initWorld();g.state='play';E(`AGE=${age};pendingAge=${age};cpi=checkpoints.findIndex(c=>c.ord===${ord});spawn();lantern.inHand=false;lantern.held=true;spirit.st='walk';spirit.a=1`);run(.2);};
const toX=(x,max=8)=>{let px=g.p.x;return drive(()=>{const jumped=Math.abs(g.p.x-px)>300;px=g.p.x;return g.p.dead||jumped||Math.abs(g.p.x+7-x)<3?null:(g.p.x+7<x?{right:1}:{left:1});},max);};
const door=()=>{run(.3);};
const ok=(name,c)=>{console.log((c?'  OK ':'  !! ')+name);if(!c)process.exitCode=1;};
const only=process.argv[2];
const ph=()=>E("wavePh()"),wt=()=>E("waveT%WAVE_T");
const crates=(n)=>E(`objs.filter(o=>o.type==='crate'&&o.x>O${n}-60&&o.x<O${n}+860).sort((a,b)=>a.x-b.x)`);
function R10(){console.log('== 10 파도를 빌리기');const o=O(10);
  // 붙잡지 않으면 쓸려 간다
  start(19.6,2);E('waveT=2.2');toX(9856);door();ok('방에 들어옴 (위 갑판)',g.p.x>o&&Math.abs(g.p.y+28-170)<1);
  toX(o+700);run(.3);ok('아래 갑판에 내려섬',Math.abs(g.p.y+28-250)<1);until(()=>g.p.dead,{},9);ok('붙잡지 않으면 쓸려서 빠짐',g.p.dead);run(2.5);
  // 버티고, 상자에 서서, 파도에 실려 간다
  until(()=>wt()>2.2&&wt()<2.6,{},8);toX(o+640);until(()=>ph()===2,{grab:1},8);until(()=>ph()===0,{grab:1},3);ok('기둥을 쥐고 버팀',!g.p.dead&&g.p.x>o+600);
  const c=()=>crates(10)[0];until(()=>c().x>=o+515.5,{},6);toX(o+538);run(.2);ok('되밀려 온 상자에 올라섬',E("objs.some(o=>o.type==='crate'&&onTop(p,o))"));
  until(()=>ph()===2,{},8);until(()=>c().x<=o+232||g.p.dead,{},3);ok("파도에 실려 건넘 "+(c().x-o|0),!g.p.dead&&c().x<=o+232&&g.p.x<o+280);
  toX(o+110);door();ok('본길로 나옴 x '+(g.p.x|0),Math.abs(g.p.x+7-9944)<12);run(.2,{right:1});ok('체크포인트 '+E("cpOrd()"),E("cpOrd()")===19.9);}
function R11(){console.log('== 11 폭풍 한가운데');const o=O(11);const bt=()=>E("boltT%BOLT_T");
  start(22,2);toX(11140);door();ok('방에 들어옴',g.p.x>o&&Math.abs(g.p.y+28-170)<1);
  // 불빛 밑을 그냥 지나면 끌려간다
  until(()=>bt()>1.6&&bt()<2,{},8);until(()=>g.p.dead||g.p.x>o+430,{right:1},6);ok('켜진 불빛 밑을 달리면 끌려감',g.p.dead);run(2.5);
  toX(o+245);until(()=>bt()<.08,{},8);toX(o+424);ok('번개의 틈에 불빛을 지남',!g.p.dead);
  toX(o+600);until(()=>wt()>2.2&&wt()<2.6,{},8);toX(o+700);until(()=>ph()===2,{grab:1},8);until(()=>ph()===0,{grab:1},3);ok('아래 갑판에서 버팀',!g.p.dead&&Math.abs(g.p.y+28-250)<1);
  const c1=()=>crates(11)[1],c2=()=>crates(11)[0];
  until(()=>c1().x>=o+575.5,{},6);toX(o+598);run(.2);until(()=>ph()===2,{},8);until(()=>ph()===0||g.p.dead,{},3);ok('첫 상자에 실려 가운데 조각까지 '+(c1().x-o|0),!g.p.dead&&g.p.x<o+500);
  toX(o+410,3);until(()=>ph()===2,{grab:1},8);until(()=>ph()===0,{grab:1},3);ok('가운데 조각에서 버팀',!g.p.dead&&Math.abs(g.p.x+7-(o+410))<14);
  until(()=>c2().x>=o+335.5,{},6);toX(o+358);run(.2);ok('둘째 상자에 올라섬',E("objs.some(o=>o.type==='crate'&&onTop(p,o))"));
  until(()=>ph()===2,{},8);until(()=>c2().x<=o+200.5||g.p.dead,{},3);ok('불빛 밑을 실려 지남',!g.p.dead);toX(o+110,4);ok('왼쪽 조각에 닿음',!g.p.dead);
  door();ok('본길로 나옴 x '+(g.p.x|0),Math.abs(g.p.x+7-11236)<12);run(.2,{right:1});ok('체크포인트 '+E("cpOrd()"),E("cpOrd()")===22.6);}
function R12(){console.log('== 12 떼배 무게 맞추기');const o=O(12);const R=()=>E("RM.ferry.r");
  const cr=()=>E(`objs.find(o=>o.type==='crate'&&!o.ghost&&o.x>O12-60&&o.x<O12+860)`);
  // 혼자 타면 뱃머리에 걸린다
  start(14.6,1);toX(7120);door();ok('방에 들어옴',g.p.x>o);
  drive(()=>g.p.x>o+200&&g.p.onGround?null:{right:1,jump:g.p.onGround&&g.p.x+14>=cr().x-4&&g.p.x<cr().x+22},6);run(.3);
  until(()=>false,{grab:1,right:1},7);console.log('  혼자: 배',(R().x-o).toFixed(0),'높이',R().y.toFixed(0),'머리',g.p.y.toFixed(0),'x',(g.p.x-o).toFixed(0));ok('혼자 타면 뱃머리에 머리가 걸림',R().x<o+360&&g.p.x+14<=o+301);
  // 상자를 싣는다
  start(14.6,1);toX(7120);door();
  until(()=>cr().x>=o+205,{right:1,grab:1},8);run(.6);ok('어구 상자를 밀어 배에 실음. 배 높이 '+R().y.toFixed(1),Math.abs(R().y-268)<.6&&E("onTop(p,RM.ferry.r)"));
  toX(g.p.x+7-13,2);run(.2);ok('상자에서 한 걸음 물러섬 '+(cr().x-g.p.x-14).toFixed(1),cr().x-g.p.x-14>8&&g.p.x>=o+162);
  until(()=>R().x>=o+359.5||g.p.dead,{grab:1,right:1},8);console.log('  배',(R().x-o).toFixed(0),'머리',g.p.y.toFixed(0),'x',(g.p.x-o).toFixed(0));ok('깊이 잠겨 뱃머리 밑을 지남',R().x>=o+359.5&&g.p.x>o+340&&g.lantern.x>o+340);
  run(2,{grab:1,right:1});ok('무거운 배는 모래톱에 걸림',R().x<=o+360.5);
  // 상자를 버린다
  until(()=>g.p.x+14>=cr().x-2,{right:1},3);until(()=>!cr()||g.p.dead,{grab:1,right:1},6);run(.8);ok('상자를 물에 버림. 배 높이 '+R().y.toFixed(1),!cr()&&Math.abs(R().y-260)<.6);
  until(()=>(g.p.x>o+626&&Math.abs(g.p.y+28-250)<1)||g.p.dead,{grab:1,right:1},9);ok('떠올라 모래톱을 넘어 건너편 둑에 닿음 (배 '+(R().x-o|0)+')',!g.p.dead&&g.p.x>o+626);
  run(.2);toX(o+700);ok('건너편에 오름, 등불도',Math.abs(g.p.y+28-250)<1&&g.lantern.held);toX(o+740);door();ok('본길로 나옴 x '+(g.p.x|0),Math.abs(g.p.x+7-7226)<12);
  // 뱃머리를 지나기 전에 상자를 버리면: 선창에 다시 놓인다
  start(14.6,1);toX(7120);door();until(()=>cr().x>=o+205,{right:1,grab:1},8);until(()=>!cr()||g.p.dead,{grab:1,right:1},8);ok('상자를 일찍 버림',!cr());
  drive(()=>g.p.x<o+130&&g.p.onGround?null:{left:1,jump:g.p.onGround&&g.p.x<o+176},6);run(.5);ok('잃은 상자는 선창에 다시 놓임',!!cr()&&cr().x<o+110);}
function R13(){console.log('== 13 등불 떠내려 보내기');const o=O(13);const b=()=>E("RM.drift.b"),onB=()=>E("!lantern.held&&onTop(lantern,RM.drift.b)");
  start(18.6,1);toX(9170);door();ok('방에 들어옴',g.p.x>o);
  // 등불을 든 채 줄에 매달리면 등불은 뒤에 남는다 → 문이 안 열린다
  toX(o+185);g.setJump();run(.3,{jump:1,grab:1});ok('줄에 매달림',g.p.climb&&!g.lantern.held);until(()=>g.p.x>=o+570,{grab:1,right:1},8);run(.5);toX(o+740);door();ok('등불 없이는 문이 안 열림',g.p.x>o);
  // 널 위에 등불을 두고, 줄을 풀어 보낸다
  start(18.6,1);toX(9170);door();toX(o+224);run(.2);ok('널 위에 섬',E("onTop(p,RM.drift.b)"));
  g.setJump();run(.3,{jump:1,grab:1});run(.5,{grab:1});ok('매달리면 등불은 널 위에 놓임',g.p.climb&&onB());
  until(()=>g.p.x<=o+176,{grab:1,left:1},4);run(.5);ok('둑으로 돌아와 내림',g.p.onGround&&!g.lantern.held&&onB());
  toX(o+176);run(.8,{grab:1});ok('매인 줄을 풂',E("RM.drift.st")==='free'&&!g.lantern.held);
  until(()=>b().x>=o+517.5,{},10);ok('등불이 널에 실려 건너편 그물까지 '+(g.lantern.x-o|0),onB()&&g.lantern.x>o+500);
  toX(o+185);g.setJump();run(.3,{jump:1,grab:1});until(()=>g.p.x>=o+566||!g.p.climb,{grab:1,right:1},8);run(.5);ok('줄에 매달려 건넘',!g.p.dead&&g.p.onGround&&g.p.x>o+545);
  toX(o+538,3);run(.2);ok('등불을 다시 듦',g.lantern.held);toX(o+740);door();ok('본길로 나옴 x '+(g.p.x|0),Math.abs(g.p.x+7-9262)<12&&g.lantern.held);
  // 널에 사람이 타고 떠나면 가라앉는다
  start(18.6,1);toX(9170);door();toX(o+176);run(.8,{grab:1});run(.1);until(()=>g.p.dead||g.p.x>o+500,{right:1},10);ok('널을 타고 가면 가라앉음',g.p.dead);
  // 등불 없이 보낸 널은 되끌어 올 수 있다
  run(2.5);until(()=>b().x<=o+204.5,{},1);ok('쓰러지면 널은 제자리',b().x<=o+204.5);toX(o+176);run(.8,{grab:1});run(2);run(.2);until(()=>E("RM.drift.st")==='dock',{grab:1},6);ok('보낸 널을 되끌어 옴',E("RM.drift.st")==='dock'&&b().x<=o+204.5);}
function R14(){console.log('== 14 줄 걸기');const o=O(14);const q=()=>E("RM.rope");
  start(9,0);toX(4840);door();ok('방에 들어옴',g.p.x>o);
  until(()=>g.p.dead,{right:1},8);ok('펄은 걸어서 못 건넘',g.p.dead);run(2.5);
  toX(o+300);until(()=>q().hook===1||g.p.x<o+200,{grab:1,left:1},4);ok('줄 끝을 쥐고 가까운 말뚝을 지나면 걸림',q().hook===1&&g.lantern.held);run(.2);
  toX(o+292);g.setJump();run(.5,{jump:1,grab:1});ok('늘어진 줄에는 못 매달림',!g.p.climb&&q().hook===1);run(.6);
  toX(o+250);run(.2,{grab:1});ok('말뚝에서 줄을 다시 벗김',q().held&&q().hook===0);
  drive(()=>q().hook===2||g.p.dead?null:{grab:1,left:1,jump:g.p.x<=o+20&&g.p.y+28>202},8);ok('바위에 올라 먼 말뚝에 걸림 (팽팽)',q().hook===2&&g.lantern.held);
  run(.3,{grab:1});ok('팽팽한 줄에 매달림, 등불은 줄에 걸림',g.p.climb&&!g.lantern.held&&E("lantern.slide"));
  until(()=>g.p.x>=o+600||!g.p.climb||g.p.dead,{grab:1,right:1},12);console.log('  등불 x',(g.lantern.x-o).toFixed(0),'y',g.lantern.y.toFixed(0),'아이 x',(g.p.x-o).toFixed(0),'발',(g.p.y+28).toFixed(0));ok('등불이 먼저 미끄러져 건너감',g.lantern.x>o+580);
  run(.6);ok('줄을 타고 건너편에 내려 등불을 듦',!g.p.dead&&g.p.onGround&&Math.abs(g.p.y+28-270)<1&&g.lantern.held);
  toX(o+740);door();ok('본길로 나옴 x '+(g.p.x|0),Math.abs(g.p.x+7-4946)<12);run(.6,{right:1});ok('체크포인트 '+E("cpOrd()"),E("cpOrd()")===9.6&&g.lantern.held);
  // 줄이 다 풀리면 더 못 간다
  start(9,0);toX(4840);door();E("p.x=O14-25;p.y=172;RM.rope.held=true;RM.rope.PS[1].gy=999");run(1.5,{grab:1,left:1});E("RM.rope.PS[1].gy=200");ok('줄 길이만큼만 감 x '+(g.p.x+7-o).toFixed(1),q().held&&g.p.x+7>o-46&&g.p.x+7<o-33);}
const all={R10,R11,R12,R13,R14};for(const k in all)if(!only||only===k){try{all[k]();}catch(e){console.log('  !! 오류',e.stack.split('\n').slice(0,4).join(' / '));process.exitCode=1;}}
g.render();console.log('render ok');
