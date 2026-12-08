// 꿈의 복도(이어 붙인 방) 점검: 방마다 봇이 의도한 풀이로 나가는 문까지 가는지 본다. 방 하나만: node rk.js mudbox
const g=require('./h4.js');const {run,until}=g;const E=g.ev;const only=process.argv[2];let bad=0,total=0;
let O=0,ID='';
const X=()=>g.p.x+7-O, dead=()=>g.p.dead;
const enter=id=>{ID=id;g.initWorld();E("state='play'");const k=E(`STARTS.findIndex(e=>checkpoints[e.i].room&&checkpoints[e.i].room.id==='${id}')`);E(`startAt(${k})`);E("state='play'");run(.3);O=E(`ROOMS.find(r=>r.id==='${id}').O`);g.sim=0;};
const R=(x,k={},max=10)=>until(()=>X()>=x||dead(),Object.assign({right:1},k),max);   // 오른쪽으로 x까지
const L=(x,k={},max=10)=>until(()=>X()<=x||dead(),Object.assign({left:1},k),max);    // 왼쪽으로 x까지
const J=(k={right:1},t=.7)=>{g.setJump();run(t,Object.assign({jump:1},k));};        // 뛴다
const W=(t,k={})=>run(t,k);                                                          // 기다린다(또는 누르고 있는다)
const U=(c,k={},max=20)=>until(()=>c()||dead(),k,max);
const respawn=()=>{until(()=>!g.p.dead,{},4);run(.3);};
const inRoom=()=>E(`(roomAt(p.x)||{}).id`)===ID;
const out=(k={right:1},max=10)=>until(()=>!inRoom()||dead(),k,max);                    // 나가는 문을 지날 때까지 걷는다
const crate=i=>E(`objs.filter(o=>o.type==='crate'&&inRoom(o,ROOMS.find(r=>r.id==='${ID}')))[${i||0}]`);
const done=(name,extra='')=>{const ok=!inRoom()&&!dead()&&g.lantern.held;total+=g.sim;if(!ok)bad++;console.log((ok?'   ':'!! ')+name+' '+Math.round(g.sim)+'초 '+extra+(ok?'':' (x '+Math.round(X())+' y '+Math.round(g.p.y)+' 죽음 '+dead()+' 등불 '+g.lantern.held+')'));};
const no=(name,c)=>{if(!c)bad++;console.log((c?'   ':'!! ')+'  안 되는 길: '+name);};
const T={};
T.mudbox=()=>{
  enter('mudbox');R(120);J();U(()=>dead()||g.p.sink===0&&X()>300,{right:1},6);no('상자 없이는 말뚝에 못 닿는다',dead());
  enter('mudbox');R(46);U(()=>crate().y>286,{right:1,grab:1},6);W(.3);   // 상자를 붙잡고 펄 가장자리로 밀어 넣는다
  L(100);R(196);J();                                                    // 상자 끝까지 달려가 뛴다
  U(()=>g.p.cue&&g.p.cue.k==='stake',{right:1},3);W(1.2,{grab:1});J();out();done('상자 디딤돌');
};
T.mudtwo=()=>{
  enter('mudtwo');const hop=()=>{R(126);J();U(()=>dead()||X()>530,{right:1},12);};
  hop();respawn();hop();no('몸 하나로는 못 건넌다',dead());respawn();hop();out();done('두 디딤돌','쓰러짐 '+g.deaths);
};
T.floatbox=()=>{
  enter('floatbox');R(200);J();no('맨몸으로는 못 건넌다',U(()=>dead(),{right:1},6)&&dead());
  enter('floatbox');R(138);U(()=>crate().y>240,{right:1,grab:1},5);W(.4);L(200);R(282);W(.25);J();out();done('뜬 상자');
};
T.tidebox=()=>{
  enter('tidebox');R(148);U(()=>crate().y>240,{right:1,grab:1},5);W(.3);L(215);
  U(()=>E(`waterAt(${O}+270)`)<256,{},20);R(262);W(.15);J();out();done('밀물 웅덩이');
};
T.floats=()=>{
  const push=()=>{R(138);U(()=>crate().y>240,{right:1,grab:1},5);W(.4);L(200);R(284);W(.25);};
  enter('floats');push();J();U(()=>X()>=376,{right:1},3);U(()=>dead(),{},6);       // 상자에서 뛰어 물 가운데쯤에서 잠긴다
  respawn();push();J();U(()=>g.p.onGround&&X()>350,{right:1},2);W(.2);J();out();done('뜬 것들','쓰러짐 '+g.deaths);
};
T.tidehop=()=>{
  enter('tidehop');R(180);U(()=>E(`waterAt(${O}+300)`)<258,{},20);
  for(const x of [272,372,472]){J({right:1},.45);U(()=>g.p.onGround,{},1);R(x+12,{},1);W(.1);}J();out();done('물때 징검다리');
};
T.swell=()=>{
  enter('swell');const hold=x=>{R(x-3);U(()=>E('waveT')>2.2&&E('waveT')<3,{grab:1},8);};
  hold(140);R(160);J();hold(356);R(378);J();hold(572);R(594);J();out();done('너울 바위','쓰러짐 '+g.deaths);
};
T.stairs=()=>{
  const up=(y)=>{U(()=>g.p.climb,{grab:1,jump:1},2);U(()=>g.p.onGround&&g.p.y<y+8||g.p.y<y-22,{grab:1,jump:1},5);U(()=>g.p.onGround&&g.p.y<y+8,{grab:1,left:1},2);};
  enter('stairs');R(699);up(192);                                            // 첫 사다리로 가운데층
  L(632);U(()=>crate().x-O<=364,{left:1,grab:1},8);W(.2);                    // 상자를 붙잡고 끊어진 사다리 밑까지 끈다
  J({left:1},.35);U(()=>g.p.onGround,{},1);W(.1);g.setJump();up(102);        // 상자에 올라 뛰어 사다리를 잡고 위층으로
  out({left:1});done('무너진 계단');
};
T.threegaps=()=>{
  const drown=(x0,x1)=>{R(x0);J();U(()=>X()>=x1,{right:1},3);U(()=>dead(),{},6);respawn();};
  enter('threegaps');drown(120,196);                                                    // 첫 물골 가운데에서
  const hop1=()=>{R(120);J();U(()=>g.p.onGround&&X()>180,{right:1},2);W(.15);J();R(290);};
  hop1();drown(350,426);hop1();R(350);J();U(()=>g.p.onGround&&X()>410,{right:1},2);W(.15);J();U(()=>g.p.onGround&&X()>505,{right:1},2);L(534,{},1);   // 둘째 물골도 몸을 딛고
  U(()=>crate().y>240,{right:1,grab:1},5);W(.4);L(560);R(642);W(.25);J();out();done('세 물골','쓰러짐 '+g.deaths);
};
T.ebbway=()=>{
  enter('ebbway');R(190);U(()=>E(`waterAt(${O}+400)`)>312,{},20);R(520);J({right:1},.4);U(()=>g.p.onGround&&X()>548,{right:1},1.5);L(572,{},.5);
  U(()=>E(`waterAt(${O}+400)`)<266,{},20);J();out();done('썰물 길');
};
T.perch=()=>{
  const dodge=x=>{R(x-22);J({right:1},.45);U(()=>g.p.onGround,{},1);U(()=>E('waveT')>2.2&&E('waveT')<3,{},8);};
  enter('perch');dodge(250);R(296);J();dodge(534);out();done('높은 자리','쓰러짐 '+g.deaths);
};
T.stakes4=()=>{
  enter('stakes4');const pull=()=>{U(()=>g.p.cue&&g.p.cue.k==='stake',{right:1},3);W(1.2,{grab:1});};
  R(128);for(let i=0;i<4;i++){pull();J();}out();done('말뚝 넷','쓰러짐 '+g.deaths);
};
T.stakenet=()=>{
  enter('stakenet');U(()=>g.p.cue&&g.p.cue.k==='stake',{right:1},4);W(1.2,{grab:1});
  g.setJump();U(()=>g.p.climb,{right:1,jump:1,grab:1},1.5);U(()=>g.p.onGround&&g.p.y<200,{grab:1,jump:1,right:1},5);out();done('말뚝에서 그물로','쓰러짐 '+g.deaths);
};
T.wavegap=()=>{
  const hold=x=>{R(x-3);U(()=>E('waveT')>2.2&&E('waveT')<3,{grab:1},8);};
  enter('wavegap');hold(150);R(186);U(()=>crate().y>240,{right:1,grab:1},4);L(153);hold(150);W(1.2);
  R(288);J();U(()=>g.p.onGround&&X()>430,{right:1},3);hold(560);out();done('파도와 물골','쓰러짐 '+g.deaths);
};
T.highnet=()=>{
  const up=(y)=>{U(()=>g.p.climb,{grab:1,jump:1},2);U(()=>g.p.onGround&&g.p.y<y+8||g.p.y<y-22,{grab:1,jump:1},5);U(()=>g.p.onGround&&g.p.y<y+8,{grab:1,right:1},2);};
  enter('highnet');R(500);g.setJump();U(()=>g.p.climb,{grab:1,jump:1},1);no('상자 없이는 그물에 못 닿는다',!g.p.climb);
  enter('highnet');R(106);U(()=>crate().x-O>=470,{right:1,grab:1},12);W(.2);J({right:1},.16);U(()=>g.p.onGround,{},1);W(.1);g.setJump();up(162);out();done('높이 걸린 그물');
};
T.mast=()=>{
  const calm=()=>U(()=>E('waveT')>2.2&&E('waveT')<3,{},8);
  enter('mast');calm();R(188);U(()=>g.p.climb,{grab:1},1);U(()=>g.p.onGround&&g.p.y<130||g.p.y<100,{grab:1,jump:1},5);U(()=>g.p.onGround&&g.p.y<130,{grab:1,right:1},2);
  R(540);calm();out();done('돛대와 활대','쓰러짐 '+g.deaths);
};
for(const k in T)if(!only||only===k)T[k]();
if(!only){   // 이음 점검: 원래 방의 나가는 문에서 문을 따라가면 이어 붙인 방들을 차례로 지나 본길로 나온다
  for(const h of E("ROOMS.filter(r=>r.exitDoor).map(r=>r.id)")){
    let x=E(`ROOMS.find(r=>r.id==='${h}').outX`),y=E(`ROOMS.find(r=>r.id==='${h}').outY`),path=[h],n=0;
    while(n++<10){const d=E(`(()=>{const d=DOORS.find(q=>q.any&&q.ax===${x}&&q.ay===${y});return d?[d.bx,d.by]:null})()`);if(!d)break;const rm=E(`(roomAt(${d[0]})||{}).id`);if(!rm){path.push('본길 '+d[0]);break;}path.push(rm);x=E(`ROOMS.find(r=>r.id==='${rm}').outX`);y=E(`ROOMS.find(r=>r.id==='${rm}').outY`);}
    const ok=/^본길/.test(path[path.length-1]);if(!ok)bad++;console.log((ok?'   ':'!! ')+'이음: '+path.join(' → '));}
}
console.log('꿈의 복도 문제',bad,'· 봇 시간',Math.round(total)+'초');
