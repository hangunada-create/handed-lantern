// 규칙 점검: 잡기 손놀림 통일(방향 없이 잡기만으로 줄을 당긴다), 몸이 남지 않는 곳의 흰 새, 앞선 몸을 딛는 순간.
const g=require('./h4.js');const {run,until}=g;const E=g.ev;
const ok=(name,c)=>console.log((c?'   ':'!! ')+name);
const go=(ord,age)=>{g.initWorld();E("state='play'");E(`AGE=${age};pendingAge=${age};cpi=checkpoints.findIndex(c=>c.ord===${ord});spawn();lantern.inHand=false;lantern.held=true;spirit.st='walk';spirit.a=1`);run(.2);};
// 고풀이 매듭 줄: 잡기만 눌러도 당겨 푼다
go(12,0);until(()=>g.p.x+14>=5990,{right:1},6);run(2.2,{grab:1});ok('매듭 줄을 잡기만으로 당김: 풀린 매듭 '+E("knot.n"),E("knot.n")>=3);
// 떼배 부표 줄: 잡기만 눌러도 당긴다
go(13,1);E("knot.done=true;knot.n=7;raft.free=true;raft.x=RAFT_DOCK;p.x=raft.x+30;p.y=raft.y-28;p.onGround=true;cpi=checkpoints.findIndex(c=>c.ord===12)");run(.2);const x0=E("raft.x");run(2,{grab:1});ok('부표 줄을 잡기만으로 당김: '+(E("raft.x")-x0).toFixed(0),E("raft.x")-x0>20);
// 말뚝 펄(삼키는 펄): 몸이 남지 않고 그 자리에서 새가 난다
go(1,0);until(()=>g.p.dead,{right:1},12);ok('삼키는 펄: 몸 없음, 흰 새 '+E("souls.length"),E("souls.length")===1&&!E("objs.some(o=>o.type==='body'&&!o.ghost&&o.x>1000&&o.x<1300)"));
// 넓은 펄: 몸이 남고 새는 날지 않는다. 다음 아이가 그 몸을 딛는 순간 등불이 밝아진다
go(2,0);until(()=>g.p.x+14>=1318,{right:1});g.setJump();run(.6,{right:1,jump:1});until(()=>g.p.dead,{right:1},5);ok('넓은 펄: 몸이 남고 새는 없음',E("souls.length")===0&&E("objs.some(o=>o.type==='body'&&o.x>1300&&o.x<1560)"));
run(2.4);until(()=>g.p.x+14>=1318,{right:1});g.setJump();run(.6,{right:1,jump:1});until(()=>E("heirT")>0||g.p.dead||g.p.x>1560,{right:1},5);ok('앞선 몸을 딛는 순간 등불이 밝아짐 '+E("heirT").toFixed(2),E("heirT")>0);
// 꿈의 방(죽음이 필요 없는 곳): 물에 빠지면 몸이 남지 않고 새가 난다
go(18.6,1);E("cpi=checkpoints.findIndex(c=>c.room&&c.room.id==='drift');spawn();lantern.held=true");run(.2);until(()=>g.p.dead,{right:1},15);ok('등불 떠내려 보내기 방: 가라앉고 흰 새 '+E("souls.length"),E("souls.length")===1&&!E("objs.some(o=>o.type==='body'&&!o.ghost&&o.x>O13)"));

// 펄에 빠진 채 그물을 잡아도 튕겨 나가 쓰러지지 않는다(2026-12-09 고친 버그)
{g.initWorld();E("state='play'");const k=E("STARTS.findIndex(e=>checkpoints[e.i].room&&checkpoints[e.i].room.id==='stakenet')");E(`startAt(${k})`);E("state='play'");run(.3);const O=E("ROOMS.find(r=>r.id==='stakenet').O");
 E(`p.x=${O}+300;p.y=282;p.sink=10;p.onGround=true;p.vy=0`);run(1.5,{right:1,grab:1,jump:1});ok('펄에 빠진 채 그물을 잡으면 끌어 올라간다: y '+(g.p.y|0)+' 죽음 '+g.p.dead,!g.p.dead&&g.p.y<262&&g.p.x>O+290&&g.p.x<O+500);}
