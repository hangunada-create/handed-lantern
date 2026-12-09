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
const hop=x=>{g.setJump();U(()=>X()>=x,{right:1,jump:1},1);U(()=>g.p.onGround,{},1);};   // x까지 뛰어 내려앉는다
const climb=(y)=>{U(()=>g.p.climb,{grab:1,jump:1},2);U(()=>g.p.onGround&&g.p.y<y+8||g.p.y<y-22,{grab:1,jump:1},6);U(()=>g.p.onGround&&g.p.y<y+8,{grab:1,right:1},2);};
T.buoys=()=>{
  enter('buoys');R(178);hop(259);W(4.5);no('부표 위에 머물면 가라앉아 잠긴다',dead());
  enter('buoys');R(178);for(const x of [259,349,439,529,630])hop(x);out();done('부표 징검다리','쓰러짐 '+g.deaths);
};
T.buoyledge=()=>{
  enter('buoyledge');R(178);hop(259);hop(349);hop(439);W(1.6);hop(500);no('마지막 부표에서 머뭇거리면 둑에 못 오른다',g.p.y>190);
  enter('buoyledge');R(178);hop(259);hop(349);hop(439);hop(500);out();done('부표와 높은 둑','쓰러짐 '+g.deaths);
};
T.ride=()=>{
  enter('ride');R(88);U(()=>crate().y>240,{right:1,grab:1},5);hop(crate().x-O+14);U(()=>crate().x-O>=540,{},12);hop(604);out();done('떠내려가는 상자','쓰러짐 '+g.deaths);
};
T.rideBuoy=()=>{
  enter('rideBuoy');R(88);U(()=>crate().y>240,{right:1,grab:1},5);hop(crate().x-O+14);U(()=>crate().x-O>=350,{},12);hop(446);hop(536);hop(624);out();done('물살 끝의 부표','쓰러짐 '+g.deaths);
};
T.hammock=()=>{
  enter('hammock');E(`p.x=${O}+452`);W(.2);J();R(520,{},1.5);no('그물 없이는 턱에 못 오른다',g.p.y>200);
  enter('hammock');L(40);R(360);hop(405);g.setJump();U(()=>!g.p.onGround,{jump:1},.3);U(()=>g.p.vy<-450,{jump:1},2);U(()=>g.p.onGround&&g.p.y<200,{jump:1,right:1},2);out();done('그물 침대');
};
T.hammock2=()=>{
  enter('hammock2');R(340);g.setJump();let m=999;for(let i=0;i<70;i++){run(.05,{jump:1});m=Math.min(m,g.p.y);}no('그물에서 뛰는 것만으로는 모자라다(가장 높이 '+Math.round(290-28-m)+')',m>140);
  enter('hammock2');R(137);climb(72);R(262);U(()=>g.p.vy<-100,{right:1},3);U(()=>g.p.onGround,{right:1},3);out();done('더 높이');
};
/* ---- 틀이 짚은 빈칸과 새 재료 둘(삭은 널, 돌풍) ---- */
const wind=()=>E('roomAt(p.x).wind.on()');
const gust=()=>{U(()=>!wind(),{});U(()=>wind(),{});W(.1);};        // 돌풍이 막 불기 시작할 때까지
const lull=()=>{U(()=>wind(),{});U(()=>!wind(),{});W(.1);};        // 돌풍이 막 멎을 때까지
const settle=()=>{let n=0;until(()=>{n=g.p.onGround?n+1:0;return n>30||dead();},{},6);};
T.rot1=()=>{
  enter('rot1');R(262);no('삭은 널 위에 멈춰 서면 부러져 물에 빠진다',U(()=>dead(),{},5)&&dead());
  enter('rot1');out();done('삭은 널');
};
T.rotGap=()=>{
  enter('rotGap');R(280);J({right:1},.3);no('삭은 널에 뛰어 내려앉으면 곧바로 부러진다',U(()=>dead(),{},5)&&dead());
  enter('rotGap');R(328);J();out();done('끊어진 삭은 다리');
};
T.rot2=()=>{
  enter('rot2');R(300);J({},.3);W(1.2);no('삭은 마루에서 뛰면 부러져 아래층으로 내려간다',g.p.y>250&&inRoom());
  enter('rot2');out();done('일부러 부러뜨린다');
};
T.rotShelf=()=>{
  enter('rotShelf');R(524,{},5);J();W(.5);no('상자 없이는 턱에 못 오른다',g.p.y>230&&inRoom());
  enter('rotShelf');R(222);J();W(1.2);no('선반이 무너져 상자가 내려온다',crate().y>270);
  U(()=>crate().x-O>=500,{right:1,grab:1},8);L(470);R(500);J({right:1},.3);W(.3);J();out();done('선반의 상자');
};
T.rotNet=()=>{
  enter('rotNet');R(300,{},4);no('긴 삭은 널은 달려도 부러진다',U(()=>dead(),{},5)&&dead());
  enter('rotNet');R(190);J();W(.2);J();W(.2);J();no('뛰어서 건너도 내려앉을 때 부러진다',U(()=>dead(),{},5)&&dead());
  enter('rotNet');R(185);U(()=>g.p.climb,{right:1,grab:1},2);U(()=>X()>=505||!g.p.climb,{right:1,grab:1},8);out();done('삭은 널 위의 그물');
};
T.wind1=()=>{
  enter('wind1');R(200);lull();R(232);J();no('바람이 없으면 못 건넌다',U(()=>dead(),{},5)&&dead());
  enter('wind1');R(180);gust();R(215);J();out();done('바람을 타고');
};
T.wind2=()=>{
  enter('wind2');R(160);gust();R(183);J();W(.6);no('맞바람이 불 때 뛰면 제자리로 밀린다',X()<200);
  enter('wind2');R(160);lull();R(180);J();R(330,{},1);J();R(490,{},1);lull();R(500);J();out();done('바람이 멎을 때','쓰러짐 '+g.deaths);
};
T.windSail=()=>{
  enter('windSail');R(170);gust();R(176);J();no('바람을 타고 뛰어도 못 건넌다',U(()=>dead(),{},5)&&dead());
  enter('windSail');R(76);lull();U(()=>crate().y>240,{right:1,grab:1},5);W(.2);J({right:1},.35);W(.3);
  U(()=>crate().x-O>=430,{},20);J();out();done('바람이 미는 상자','쓰러짐 '+g.deaths);
};
T.windNet=()=>{
  enter('windNet');R(200);lull();R(226);g.setJump();U(()=>g.p.climb,{right:1,jump:1,grab:1},1.5);no('바람이 없으면 그물에 못 닿는다',!g.p.climb);
  enter('windNet');R(200);gust();R(226);g.setJump();U(()=>g.p.climb,{right:1,jump:1,grab:1},1.5);U(()=>g.p.onGround&&g.p.y<130,{grab:1,jump:1,right:1},5);out();done('바람과 그물');
};
T.windBounce=()=>{
  const onNet=()=>{R(300);J({right:1},.2);settle();if(X()<350)U(()=>X()>=350,{right:1},1);else U(()=>X()<=366,{left:1},1);settle();};
  const fly=()=>{g.setJump();U(()=>g.p.vy<-450,{jump:1},2);U(()=>g.p.onGround&&(g.p.y<180||g.p.y>260),{right:1,jump:1},1.5);};
  enter('windBounce');onNet();lull();fly();no('바람이 없으면 튀어도 못 닿는다',g.p.y>180);
  enter('windBounce');onNet();gust();fly();out();done('튀어 올라 바람을 탄다');
};
T.buoyTunnel=()=>{
  enter('buoyTunnel');U(()=>X()>=332,{right:1},1.4);no('떠 있는 부표로는 처마에 걸린다',X()<332);
  enter('buoyTunnel');R(250);no('너무 오래 머물면 머리까지 잠긴다',U(()=>dead(),{},9)&&dead());
  enter('buoyTunnel');out();done('가라앉혀서 지나간다');
};
T.flowBodies=()=>{
  enter('flowBodies');R(186);J();no('맨몸으로는 못 건넌다',U(()=>dead(),{right:1},5)&&dead());
  respawn();W(2.5);R(186);J();W(.4);J();W(.3);out();done('물살이 놓아 준다','쓰러짐 '+g.deaths);
};
T.flowBack=()=>{
  enter('flowBack');R(700,{},6);L(600,{},3);J({left:1});no('상자 없이는 되돌아가지 못한다',U(()=>dead(),{left:1},5)&&dead());
  enter('flowBack');R(700,{},6);R(775,{},3);U(()=>crate().y>240,{left:1,grab:1},6);g.setJump();run(.45,{left:1,jump:1});W(.3);
  U(()=>crate().x-O<=196,{},10);out({left:1});done('되돌아가는 물살','쓰러짐 '+g.deaths);
};
T.flowBounce=()=>{
  const ride=()=>{R(76);U(()=>crate().y>240,{right:1,grab:1},5);W(.15);J({right:1},.35);W(.3);U(()=>crate().x-O>=451,{},12);R(470,{},1);};
  enter('flowBounce');ride();J({right:1},.12);settle();g.setJump();run(.3,{right:1,jump:1});run(.6,{right:1});no('그물 위에서 그냥 뛰어서는 둑에 못 오른다(내려앉는 순간 뛰어야 튄다)',g.p.y>160&&!dead());
  enter('flowBounce');ride();g.setJump();U(()=>g.p.onGround&&g.p.y<160,{right:1,jump:1},3);out();done('물살 끝의 그물 침대','쓰러짐 '+g.deaths);
};
T.bounceNet=()=>{
  enter('bounceNet');E(`p.x=${O}+446`);W(.2);g.setJump();U(()=>g.p.climb,{grab:1,jump:1},1);no('바닥에서 뛰어서는 그물에 못 닿는다',!g.p.climb);
  enter('bounceNet');R(352);J({right:1},.45);U(()=>g.p.climb,{jump:1,right:1,grab:1},3);U(()=>g.p.onGround&&g.p.y<140,{jump:1,grab:1},5);out();done('튀어서 그물로');
};
T.netDown=()=>{
  enter('netDown');R(170);J();no('뛰어서는 바위에 못 닿는다',U(()=>dead(),{right:1},5)&&dead());
  enter('netDown');R(165);U(()=>g.p.climb,{grab:1,right:1},2);U(()=>X()>=357,{grab:1,right:1},5);W(.5);R(375);J();out();done('그물로 건너가기');
};
/* ---- 둘씩 만나는 방(둘째 묶음) ---- */
T.buoyNet=()=>{
  const grab=()=>{g.setJump();U(()=>g.p.climb,{right:1,jump:1,grab:1},1.5);};
  enter('buoyNet');R(178);hop(259);hop(349);W(2.6);grab();no('마지막 부표에서 머뭇거리면 그물에 못 닿는다',!g.p.climb);
  enter('buoyNet');R(178);hop(259);hop(349);grab();U(()=>g.p.onGround&&g.p.y<130,{grab:1,jump:1,right:1},5);out();done('부표에서 그물로','쓰러짐 '+g.deaths);
};
T.tideBuoy=()=>{
  const lv=()=>E(`waterAt(${O}+250)`);
  enter('tideBuoy');R(184);g.setJump();U(()=>g.p.onGround&&X()>=262,{right:1,jump:1},1.2);g.setJump();run(.6,{right:1,jump:1});W(.4);no('썰물에는 부표에서 뛰어도 둑에 못 닿는다',g.p.y>170);
  enter('tideBuoy');R(170);U(()=>lv()<=253,{},20);R(184);g.setJump();U(()=>g.p.onGround&&X()>=262,{right:1,jump:1},1.2);g.setJump();U(()=>g.p.onGround&&g.p.y<170,{right:1,jump:1},1.5);out();done('밀물의 부표','쓰러짐 '+g.deaths);
};
T.mudBounce=()=>{
  enter('mudBounce');R(192);g.setJump();run(.2,{jump:1,right:1});U(()=>g.p.onGround,{right:1},1);settle();g.setJump();run(.35,{right:1,jump:1});run(.8,{right:1});no('그냥 뛰어서는 윗그물에 못 닿는다',dead()||g.p.y>200);
  enter('mudBounce');R(192);g.setJump();U(()=>g.p.vy<-450,{jump:1,right:1},2);U(()=>g.p.vy>0,{jump:1,right:1},2);U(()=>g.p.vy<-450||dead(),{jump:1,right:1},2);
  U(()=>g.p.onGround&&g.p.y<120||dead(),{jump:1,right:1},2);out();done('그물 침대 계단','쓰러짐 '+g.deaths);
};
T.flowNet=()=>{
  enter('flowNet');R(186);J();no('상자 없이는 못 건넌다',U(()=>dead(),{right:1},5)&&dead());
  enter('flowNet');R(76);U(()=>crate().y>240,{right:1,grab:1},5);W(.15);J({right:1},.35);W(.3);U(()=>crate().x-O>=471,{},12);R(495,{},1);
  g.setJump();U(()=>g.p.climb,{right:1,jump:1,grab:1},1.5);U(()=>g.p.onGround&&g.p.y<130,{grab:1,jump:1,right:1},5);out();done('물살 끝의 그물','쓰러짐 '+g.deaths);
};
for(const k in T)if(!only||only===k)T[k]();
if(!only){   // 이음 점검: 원래 방의 나가는 문에서 문을 따라가면 이어 붙인 방들을 차례로 지나 본길로 나온다
  for(const h of E("ROOMS.filter(r=>r.exitDoor).map(r=>r.id)")){
    let x=E(`ROOMS.find(r=>r.id==='${h}').outX`),y=E(`ROOMS.find(r=>r.id==='${h}').outY`),path=[h],n=0;
    while(n++<10){const d=E(`(()=>{const d=DOORS.find(q=>q.any&&q.ax===${x}&&q.ay===${y});return d?[d.bx,d.by]:null})()`);if(!d)break;const rm=E(`(roomAt(${d[0]})||{}).id`);if(!rm){path.push('본길 '+d[0]);break;}path.push(rm);x=E(`ROOMS.find(r=>r.id==='${rm}').outX`);y=E(`ROOMS.find(r=>r.id==='${rm}').outY`);}
    const ok=/^본길/.test(path[path.length-1]);if(!ok)bad++;console.log((ok?'   ':'!! ')+'이음: '+path.join(' → '));}
}
console.log('꿈의 복도 문제',bad,'· 봇 시간',Math.round(total)+'초');
