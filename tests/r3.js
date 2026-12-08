const g=require('./h4.js');const {run,until,log}=g;const E=g.ev;
const drive=(fn,max=20)=>{for(let i=0;i<max*120;i++){const k=fn();if(k===null)return true;for(const n in g.keys)g.keys[n]=!!k[n];if(k.jump)g.setJump();g.tick(1/120);}return false;};
g.initWorld();g.ev("setSkip(true)");g.state='play';E("AGE=1;pendingAge=1");g.setCp(15);E("lantern.held=true");run(.3);log('3장 방조제');
// 1 웅덩이
until(()=>g.p.x>=8120||g.p.dead,{right:1},6);log(' 웅덩이 벽 앞');until(()=>g.p.dead,{},30);log(' 잠김');console.log('  몸',g.bodies(),'물',E("tideLv()").toFixed(0));
run(2.6);log(' 다음 아이');until(()=>E("tideLv()")>328,{},25);
until(()=>g.p.x>=8108||g.p.dead,{right:1},6);run(.3);log(' 몸 위');until(()=>g.p.y+28<=254||g.p.dead,{},25);log(' 떠오름');
until(()=>g.p.x>8145&&g.p.onGround||g.p.dead,{right:1},3);run(.2);log('1 벽 위 cp'+g.cpi);
// 2 수문
until(()=>E("tideLv()")>300&&E("tideLv()")<306&&E("Math.sin(tideT/TIDE_T*Math.PI*2)")<0,{},25);
until(()=>g.p.x+7>=8274||g.p.dead,{right:1},5);log(' 바퀴 앞');run(1.5,{grab:1});console.log('  수문 y',E("gate.y"),'wheel',g.p.wheel);
run(1.2,{right:1});log(' 놓고 달려가 봄(막혀야)');until(()=>g.p.x+7<=8278,{left:1},3);
until(()=>g.p.dead,{grab:1},30);log(' 바퀴 붙잡고 잠김');console.log('  몸',g.bodies());run(2.6);
until(()=>E("gate.y")<=101&&E("tideLv()")>300,{},30);console.log('  수문 y',E("gate.y"),'물',E("tideLv()").toFixed(0));
until(()=>g.p.x>8545&&g.p.onGround||g.p.dead,{right:1},6);run(.2);log('2 수문 지남 cp'+g.cpi);
// 3 사리 물골
for(let i=0;i<2;i++){until(()=>g.p.dead,{right:1},12);log(' 물골에 쓸림');run(2.6);}
console.log('  몸',g.bodies());
until(()=>g.p.x>=8738,{right:1},5);
const cross=()=>drive(()=>{if(g.p.dead||g.p.x>8910)return null;const end=E("Math.max(8760,...objs.filter(o=>o.type==='body'&&o.x>=8759&&o.x<8900).map(o=>o.x+28))");return {right:1,jump:g.p.onGround&&g.p.x+14>=end-2&&g.p.x<8890};},8);
until(()=>E("flowT%11")<1,{},12);cross();log(' 물살 속 건너기 (못 건너야)');
if(g.p.dead){run(2.6);until(()=>g.p.x>=8738,{right:1},5);}else if(g.p.x>8910)console.log('  !! 물살 속에서도 건넘');
console.log('  몸',g.bodies());
until(()=>E("flowT%11")>8.3&&E("flowT%11")<8.5,{},12);cross();run(.2);log('3 정조에 건넘 cp'+g.cpi);
until(()=>g.state!=='play'||g.p.dead,{right:1},8);log('4 장화 '+g.state);run(9);log('4장 시작 AGE'+E("AGE"));g.render();console.log('render ok');
{run(3);const okj=g.state==='play'&&E("cpOrd()")===19&&g.lantern.held&&!g.p.dead&&E("AGE")===2;console.log((okj?'  OK ':'  !! ')+'3장→4장 이음: 상태 '+g.state+' 자리 '+E("cpOrd()")+' 등불 '+g.lantern.held+' 나이 '+E("AGE"));}
