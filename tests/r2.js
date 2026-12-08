const g=require('./h4.js');const {run,until,jumpRight,log}=g;const E=g.ev;
g.initWorld();g.ev("setSkip(true)");g.state='play';g.setCp(9);E("lantern.held=true");run(.3);log('2장 선창');
// 1 덕장: 그물 타기
until(()=>g.p.x+14>=5078,{right:1},6);log(' 그물 앞');
until(()=>g.p.y+28<=206,{grab:1,jump:1},4);until(()=>g.p.onGround&&g.p.y+28<=211,{grab:1,right:1},3);run(.3,{right:1});log('1 덕장 위');
// 2 투망: 배에 내려서 걸림
until(()=>g.p.x>5430||g.p.dead,{right:1},5);until(()=>g.p.dead,{},8);log('2 투망에 걸림');console.log('  그물',E("net.st"));run(2.5);log('  다음 아이');
until(()=>g.p.x>5430,{right:1},5);until(()=>E("net.st")==='ready'||true,{},.1);until(()=>g.p.x>=5502,{right:1},3);log('  그물 밑');
g.setJump();until(()=>g.p.y+28<=136,{grab:1,jump:1},5);until(()=>g.p.onGround&&g.p.x>5545,{grab:1,right:1},3);run(.3,{right:1});log('  방파제 위');
// 3 고풀이
until(()=>g.p.x+14>=5999,{right:1},6);log('3 방파제 끝');run(2.2,{grab:1,left:1});console.log('  당겨 푼 매듭',E("knot.n"));
until(()=>g.p.x+14>=5998,{right:1},3);until(()=>g.p.hang||g.p.dead,{grab:1,right:1},2);log('  매달림 '+g.p.hang);
until(()=>g.p.dead,{grab:1},12);log('  줄에 매달려 잠김');console.log('  매듭',E("knot.n"),'떼배 풀림',E("raft.free"));run(2.6);log('4 소년 '+E("AGE"));
// 5 떼배
run(3);console.log('  떼배 x',E("raft.x"));until(()=>g.p.x>=6020||g.p.dead,{right:1},4);until(()=>g.p.onGround||g.p.dead,{},3);log('5 떼배 위');
until(()=>E("raft.x")>=6539||g.p.dead,{grab:1,right:1},15);log('  줄 당겨 건넘');
until(()=>g.p.x>6645&&g.p.onGround&&g.p.y+28<251||g.p.dead,{right:1},4);log('  잔교');
// 6 도르래
const sm=()=>E("objs.find(o=>o.type=='crate'&&o.w==16&&o.x>6600&&o.x<6900).x");
until(()=>g.p.x+7>=6802,{right:1},3);run(2.5);log('6 짐만으로는 (안 올라가야) 가 그물 '+E('crA.y|0'));console.log(E('crA.y')>249?'  OK 안 올라감':'  !! 올라가 버림');
until(()=>g.p.x+14<=6766&&g.p.onGround,{left:1},3);until(()=>g.p.x+14>=6771,{right:1},2);run(.1,{grab:1});until(()=>sm()<=6752||g.p.dead,{left:1,grab:1},3);run(.3);log('  작은 상자를 나 그물로 '+sm().toFixed(0));until(()=>g.p.x+7>=6802,{right:1},3);run(3.5);log('  가 그물 타고 오름');console.log(E('crA.y')<151&&!g.p.dead?'  OK 올라감':'  !! 못 올라감','무게 가/나',E('cradleW(crA)'),E('cradleW(crB)'));
until(()=>g.state!=='play'||g.p.dead,{right:1},8);log('7 끝 '+g.state);run(10);console.log('상태',g.state);g.render();console.log('render ok');
{run(3);const okj=g.state==='play'&&E("cpOrd()")===15&&g.lantern.held&&!g.p.dead&&E("AGE")===1;console.log((okj?'  OK ':'  !! ')+'2장→3장 이음: 상태 '+g.state+' 자리 '+E("cpOrd()")+' 등불 '+g.lantern.held+' 나이 '+E("AGE"));}
