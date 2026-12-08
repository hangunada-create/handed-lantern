const g=require('./h4.js');g.ev('setChain(false)');   // 이어 붙인 방은 rk.js에서 따로 본다. 여기서는 원래 방만
const {run,until,log}=g;const E=g.ev;
const drive=(fn,max=20)=>{for(let i=0;i<max*120;i++){const k=fn();if(k===null)return true;for(const n in g.keys)g.keys[n]=!!k[n];if(k.jump&&g.p.onGround)g.setJump();g.tick(1/120);}return false;};
const O=n=>E("O"+n);
const start=(ord,age)=>{g.initWorld();g.state='play';E(`AGE=${age};pendingAge=${age};cpi=checkpoints.findIndex(c=>c.ord===${ord});spawn();lantern.inHand=false;lantern.held=true;spirit.st='walk';spirit.a=1`);run(.2);};
const toX=(x,max=8)=>{let px=g.p.x;return drive(()=>{const jumped=Math.abs(g.p.x-px)>300;px=g.p.x;return g.p.dead||jumped||Math.abs(g.p.x+7-x)<3?null:(g.p.x+7<x?{right:1}:{left:1});},max);};
const door=()=>{run(.3);};
const ok=(name,c)=>console.log((c?'  OK ':'  !! ')+name);
const only=process.argv[2];
function R1(){console.log('== 1 뻘배');start(3,0);toX(1580);door();ok('방에 들어옴',g.p.x>13500);
  // 뻘배 없이 걸어 들어가면 빠진다
  E('p.x=O1+124');until(()=>g.p.dead,{right:1},10);ok('맨몸으로 펄에 (빠져야) x '+(g.p.x-O(1)|0),g.p.dead);run(2);
  const sx=()=>E("objs.find(o=>o.type==='sled').x");
  until(()=>sx()+17>O(1)+128,{right:1,grab:1},8);ok('뻘배를 펄로 밀어 넣음 '+(sx()-O(1)|0),sx()+17>O(1)+128);
  until(()=>g.p.x+7>sx()+10&&g.p.onGround,{right:1},3);run(.1);ok('뻘배에 올라탐',E("objs.some(o=>o.type==='sled'&&onTop(p,o))"));
  until(()=>sx()+34>=O(1)+519.5||g.p.dead,{right:1,grab:1},12);ok('타고 건넘 가라앉음 '+E("objs.find(o=>o.type==='sled').sink").toFixed(1),!g.p.dead&&sx()+34>=O(1)+519);
  toX(O(1)+740);door();log(' 나옴');ok('본길로 나옴',Math.abs(g.p.x+7-1662)<12);run(.2,{right:1});ok('체크포인트 '+E("cpOrd()"),E("cpOrd()")===3.6);}
function R2(){console.log('== 2 갯골 마개');start(6,0);toX(3226);door();ok('방에 들어옴',g.p.x>13500);
  until(()=>g.p.dead,{right:1},12);ok('갯골에 빠짐 x '+(g.p.x-O(2)|0),g.p.dead);run(2);console.log('  막힘',E("plugged()"),g.bodies());
  until(()=>E("RM.plug.lv")<=301.5,{},12);
  drive(()=>g.p.dead||g.p.x>=O(2)+244?null:{right:1,jump:g.p.x+14>=O(2)+149&&g.p.x<O(2)+186},8);run(.2);log(' 웅덩이 앞');
  const bd=()=>E("objs.find(o=>o.type==='crate'&&o.x>15000&&o.x<16000)");
  drive(()=>g.p.dead||(g.p.onGround&&g.p.x>O(2)+430)?null:{right:1,jump:(g.p.onGround&&((g.p.x+14>=O(2)+257&&g.p.x<O(2)+262)||(g.p.x+14>=bd().x+bd().w-3&&g.p.x<bd().x+bd().w)))||(!g.p.onGround&&g.p.vy<0)},6);run(.2);log(' 널을 딛고 건넘');
  ok('건너편 둑에 오름 (널 높이 '+bd().y.toFixed(0)+')',!g.p.dead&&g.p.x>O(2)+421&&Math.abs(g.p.y+28-300)<1);toX(O(2)+740);door();ok('본길로 나옴',Math.abs(g.p.x+7-3318)<12);
  // 물이 없으면 못 건넌다 / 빠져도 왼쪽으로 되올라온다
  start(6,0);toX(3226);door();drive(()=>g.p.x>=O(2)+244?null:{right:1,jump:g.p.x+14>=O(2)+149&&g.p.x<O(2)+186},8);
  drive(()=>g.p.dead||(g.p.onGround&&g.p.x>O(2)+430)?null:{right:1,jump:(g.p.onGround&&g.p.x>O(2)+250)||(!g.p.onGround&&g.p.vy<0)},5);ok('물 없이는 건너편에 못 오름 x '+(g.p.x-O(2)|0),!(g.p.x>O(2)+421&&g.p.y+28<302));
  drive(()=>g.p.dead||(g.p.onGround&&g.p.y+28<302&&g.p.x<O(2)+250)?null:{left:1,jump:g.p.onGround||g.p.vy<0},6);ok('빈 웅덩이에서 왼쪽으로 되올라옴',!g.p.dead&&g.p.y+28<302&&g.p.x<O(2)+262);}
function R3(){console.log('== 3 등불 끌어올리기');start(11,0);toX(5650);door();ok('방에 들어옴',g.p.x>13500);
  until(()=>g.p.x+14>=O(3)+285,{right:1},5);until(()=>g.p.onGround&&g.p.x>O(3)+301,{grab:1,jump:1},6);until(()=>g.p.onGround&&g.p.x>O(3)+303,{grab:1,right:1},3);run(.3);
  ok('절벽 위, 등불은 아래 바구니에',!g.lantern.held&&E("onTop(lantern,RM.hoist.b)"));
  E(`p.x=${O(3)+733}`);run(.1);door();ok('등불 없이 문 (안 열려야)',g.p.x>13500);
  toX(O(3)+330);until(()=>E("RM.hoist.b.y")<=160.5,{grab:1},6);ok('바구니 올림, 등불 높이 '+g.lantern.y.toFixed(0),E("RM.hoist.b.y")<=160.5&&g.lantern.y<160);
  until(()=>g.lantern.held,{left:1},3);ok('등불을 다시 듦',g.lantern.held);toX(O(3)+740);door();ok('본길로 나옴',Math.abs(g.p.x+7-5756)<12&&g.lantern.held);}
function R4(){console.log('== 4 얇은 널');start(14,0);toX(6940);door();until(()=>g.p.x>O(4)+340,{right:1},5);ok('아이는 건넘',!g.p.dead&&!E("RM.plank.broken"));
  start(14,1);toX(6940);door();until(()=>g.p.dead,{right:1},8);ok('소년은 널이 부러져 빠짐',g.p.dead&&E("RM.plank.broken"));run(2);console.log('  몸',g.bodies());
  drive(()=>g.p.dead||(g.p.onGround&&g.p.x>O(4)+332)?null:{right:1,jump:(g.p.onGround&&(g.p.x+14>=O(4)+199||g.p.y+28>252))||(!g.p.onGround&&g.p.vy<0)},6);run(.2);
  ok('몸을 딛고 건넘',!g.p.dead&&g.p.x>O(4)+332);toX(O(4)+740);door();ok('본길로 나옴',Math.abs(g.p.x+7-7040)<12);}
function R5(){console.log('== 5 물 옮기기');start(17,1);toX(8590);door();ok('방에 들어옴 x '+(g.p.x|0)+' 발 '+(g.p.y+28),g.p.x>13500);const cr=()=>E("objs.find(o=>o.type==='crate'&&o.x>18000&&o.x<19000)");
  toX(O(5)+76);run(3.3,{grab:1});ok('왼 웅덩이 채움 s='+E("RM.swap.s").toFixed(2),E("RM.swap.s")>.99);
  until(()=>g.p.x+14>=cr().x-1,{right:1},3);until(()=>cr().x>=O(5)+300,{right:1,grab:1},8);ok('상자를 둑까지 '+(cr().x-O(5)|0)+' y '+cr().y,cr().x>=O(5)+300&&cr().y===232);
  run(.2);run(3.3,{grab:1});ok('오른 웅덩이 채움 s='+E("RM.swap.s").toFixed(2),E("RM.swap.s")<.01);
  until(()=>cr().x+18>=O(5)+559.5,{right:1,grab:1},8);ok('상자를 턱 밑까지 '+(cr().x-O(5)|0),cr().x+18>=O(5)+559);
  run(.2);g.setJump();run(.4,{jump:1,right:1});run(.4);g.setJump();run(.5,{jump:1,right:1});run(.4,{right:1});ok('턱 위',g.p.y+28<=179&&g.p.x>O(5)+560);
  toX(O(5)+740);door();ok('본길로 나옴',Math.abs(g.p.x+7-8696)<12);}
function R6(){console.log('== 6 차오르는 방조제');start(18,1);toX(9030);door();until(()=>g.p.x>=O(6)+204,{right:1},4);until(()=>g.p.dead,{},14);ok('턱 밑에서 잠김',g.p.dead);run(2);console.log('  몸',g.bodies(),'t',E("RM.rise.t").toFixed(1));
  const b=()=>E("objs.find(o=>o.type==='body'&&o.x>19000&&o.x<20000)");
  until(()=>g.p.x+7>=b().x+12,{right:1},4);run(.2);ok('몸 위에 섬',E("onTop(p,objs.find(o=>o.type==='body'&&o.x>19000&&o.x<20000))"));
  drive(()=>g.p.dead||(g.p.onGround&&Math.abs(g.p.y+28-150)<.2&&g.p.x>O(6)+470)?null:(g.p.x+7>O(6)+450?{right:1}:{}),24);log(' 끝');ok('둘째 턱 위',!g.p.dead&&Math.abs(g.p.y+28-150)<1);
  toX(O(6)+740);door();ok('본길로 나옴',Math.abs(g.p.x+7-9118)<12);}
function R7(){console.log('== 7 기우는 배');start(19,2);E('waveT=2.2');toX(9716);door();ok('방에 들어옴',g.p.x>13500);
  const cs=()=>E("JSON.stringify(objs.filter(o=>o.type==='crate'&&o.x>20000&&o.x<21000).map(o=>[Math.round(o.x-O7),Math.round(o.y)]))");
  // 상자를 옮기기 전: 줄에 안 닿아야
  toX(O(7)+212);run(.3);g.setJump();run(.5,{jump:1,grab:1});run(.4,{grab:1});ok('기울기 전에는 줄에 안 닿음 th='+E("RM.tilt.th").toFixed(2),!g.p.climb);run(.5);
  for(let k=0;k<2;k++){const c=()=>E("objs.filter(o=>o.type==='crate'&&o.x>20000&&o.x<21000&&o.x<O7+470).sort((a,b)=>b.x-a.x)[0]");
    // 상자 오른쪽으로 넘어가서 끌어당긴다
    drive(()=>g.p.x>=c().x+c().w+1&&g.p.onGround?null:{right:1,jump:g.p.onGround&&g.p.x+14>=E("Math.min(...objs.filter(o=>o.type==='crate'&&o.x>20000&&o.x<21000&&o.x<O7+470).map(o=>o.x))")-3},6);run(.2);drive(()=>g.p.x<=c().x+c().w+3?null:{left:1},4);run(.1);
    drive(()=>E("objs.filter(o=>o.type==='crate'&&o.x>20000&&o.x<21000&&o.x<O7+470).length")<2-k||g.p.x>O(7)+530?null:{right:1,grab:1},10);run(1.5);console.log('  상자',cs(),'th',E("RM.tilt.th").toFixed(2));
    if(k===0)toX(O(7)+330,6);}
  toX(O(7)+213,8);run(1.2);console.log('  왼쪽 끝 th',E("RM.tilt.th").toFixed(2),'발',(g.p.y+28).toFixed(0),cs());
  g.setJump();for(let i=0;i<10;i++){run(.05,{jump:1,grab:1});if(process.env.DBG)console.log(i,(g.p.x-20000).toFixed(1),g.p.y.toFixed(1),g.p.climb,g.p.onGround,g.p.vy|0,E('RM.tilt.th').toFixed(2));}ok('줄을 잡음',g.p.climb);until(()=>g.p.y+28<=93,{grab:1,jump:1},5);until(()=>g.p.onGround&&g.p.x<O(7)+196,{grab:1,left:1},3);run(.3);ok('높은 널 위',Math.abs(g.p.y+28-95)<1);
  toX(O(7)+110);door();ok('본길로 나옴 x '+(g.p.x|0)+' 등불 '+g.lantern.held,g.p.x<13500&&g.p.x>9700&&g.lantern.held);}
function R8(){console.log('== 8 하늘의 닻줄');start(20,2);E('waveT=2.2');toX(10004);door();toX(O(8)+245);until(()=>g.p.climb,{grab:1},10);ok('닻줄을 잡음',g.p.climb);
  until(()=>E("RM.anchor.c.x")>O(8)+547||!g.p.climb,{grab:1},10);until(()=>g.p.onGround||g.p.dead||g.p.y>300,{right:1},3);run(.2);log(' 놓음');ok('건너편에 내림, 등불도 닻에 걸려 함께 옴',!g.p.dead&&g.p.onGround&&g.p.x>O(8)+545&&g.lantern.held);
  toX(O(8)+740);door();ok('본길로 나옴',Math.abs(g.p.x+7-10084)<12);}
function R9(){console.log('== 9 장롱에 숨기');start(21,2);toX(10528);door();
  // 그냥 달리면 붙잡힌다
  until(()=>g.p.dead||g.p.x>O(9)+640,{right:1},8);console.log('  그냥 달림: 죽음',g.p.dead);run(2);
  const lx=()=>E("RM.hide.lx")-O(9),dir=()=>E("Math.cos(RM.hide.t/7*Math.PI*2)")>0?1:-1;
  toX(O(9)+120);until(()=>lx()>420&&dir()>0,{},10);toX(O(9)+300,3);until(()=>lx()>515&&dir()>0||g.p.dead,{grab:1},12);ok('첫 장롱에서 버팀',!g.p.dead);
  toX(O(9)+450,3);until(()=>lx()<380&&dir()<0||g.p.dead,{grab:1},12);ok('둘째 장롱에서 버팀',!g.p.dead);
  toX(O(9)+645,3);ok('불빛을 지남',!g.p.dead&&g.p.x>O(9)+630);toX(O(9)+740);door();ok('본길로 나옴',Math.abs(g.p.x+7-10602)<12);}
const all={R1,R2,R3,R4,R5,R6,R7,R8,R9};for(const k in all)if(!only||only===k){try{all[k]();}catch(e){console.log('  !! 오류',e.stack.split('\n').slice(0,4).join(' / '));}}
g.render();console.log('render ok');
