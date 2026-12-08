const g=require('./h4.js');const {run,until,jumpRight,log}=g;g.ev("setSkip(true)");
run(.2);
until(()=>g.lantern.held,{right:1},5);log('0 등불 받음');run(2,{right:1});log('  넋 일어남');
// 1 갯길: 갯고랑 셋
for(const e of [500,680,860]){until(()=>g.p.x+14>=e-2,{right:1});jumpRight(.6);}
until(()=>g.p.x>945,{right:1});run(.2);log('1 갯길 지남');
// 2a 말뚝 펄
until(()=>g.p.x+7>=1129,{right:1});log('2a 말뚝 옆');g.keys.grab=true;run(.05,{grab:1});run(.8);log('  끌어 올림');
jumpRight(.8);run(.2);log('  건넘');
// 2b 넓은 펄: 첫 아이는 뛰어들어 쓰러진다
until(()=>g.p.x+14>=1318,{right:1});jumpRight(.6);until(()=>g.p.dead,{right:1},5);log('2b 쓰러짐');console.log('  몸',g.bodies());run(2.4);log('  다음 아이');
until(()=>g.p.x+14>=1318,{right:1});jumpRight(.6);until(()=>g.p.x>1555||g.p.dead,{right:1},5);run(.2);log('  몸 밟고 건넘');
// 3 짱뚱어 펄: 단단한 땅을 따라
const fhop=(a,b,l)=>{until(()=>g.p.x>=a||g.p.dead,{right:1},3);g.setJump();run(b,{right:1,jump:1});until(()=>g.p.onGround||g.p.dead||g.p.sink>0,{right:1},2);run(.1);log('  '+l);};
until(()=>g.p.x+14>=1700,{right:1});console.log('  짱뚱어 구멍',g.fish.chain);
fhop(1698,.02,"첫 땅");fhop(1750,.02,"둘째 땅");fhop(1810,.3,"멀리 뛰어 펄에");until(()=>g.p.dead,{right:1},3);log('  빠져 쓰러짐');run(2.6);
until(()=>g.p.x+14>=1700,{right:1});fhop(1698,.02,"첫 땅");fhop(1750,.02,"둘째 땅");fhop(1810,.3,"몸 쪽으로 뜀");
until(()=>g.p.dead||g.ev("objs.some(o=>o.type==='body'&&onTop(p,o))"),{right:1},2);log('  몸 위');const bx=g.ev("objs.find(o=>o.type==='body'&&onTop(p,o))").x;
fhop(bx+13,.02,"셋째 땅");fhop(1984,.12,"건너편");
until(()=>g.p.x>2055,{right:1});log('3 짱뚱어 펄 지남');console.log('  짱뚱어 구멍',g.fish.chain,'등불',g.lantern.held);
// 4 갯바위: 오르고, 바위 끝에서 살짝 내려 디딤 → 굴밭
until(()=>g.p.x+14>=2118,{right:1});jumpRight(.5);until(()=>g.p.x+14>=2178,{right:1});jumpRight(.5);log('4 바위 위');
until(()=>g.p.x>=2300||g.p.dead,{right:1});run(.6);log('  디딤에 내려섬');
until(()=>g.p.x>=2315,{right:1});run(.5,{right:1});log('  굴밭 위');
until(()=>g.p.x>2510,{right:1});run(.2);log('  굴밭 지남');
// 5 갈림길: 위쪽 바위 길
until(()=>g.p.x+14>=2558,{right:1});console.log('  도깨비불',g.wisp.a.toFixed(2),g.wisp.x.toFixed(0));
jumpRight(.45);until(()=>g.p.x+14>=2639,{right:1});jumpRight(.5);
until(()=>g.p.x+14>=2769,{right:1});jumpRight(.5);until(()=>g.p.x+14>=2919,{right:1});jumpRight(.5);
until(()=>g.p.x+14>=3079,{right:1});jumpRight(.5);until(()=>g.p.x>3215||g.p.dead,{right:1});run(.2);log('5 바위 길 지남');
// 6 밀물: 물골에 들어가 잠긴다, 다음 아이는 뜬 몸을 밟고
until(()=>g.p.x>3445||g.p.dead,{right:1},12);until(()=>g.p.dead,{},12);log('6 물골 가운데서 잠김');run(6);console.log('  물높이',g.chLevel.toFixed(0),'몸',g.bodies());run(1);log('  다음 아이');
until(()=>g.p.x+14>=3388,{right:1});jumpRight(.45);run(.2);log('  뜬 몸 위');jumpRight(.6);run(.2);log('  건넘');
// 7 마지막 시험: 밀물 드는 말뚝 펄
function hop(){g.setJump();run(.15,{right:1,jump:1});until(()=>g.p.onGround||g.p.dead,{right:1},2);}
function grab(){until(()=>g.p.pull||g.p.dead||g.p.sink>15,{grab:1},2);until(()=>!g.p.pull||g.p.dead,{grab:1},2);}
function cross(){until(()=>g.p.x+14>=3718,{right:1},3);for(let i=0;i<3;i++){hop();grab();}}
until(()=>g.p.x+14>=3658,{right:1});jumpRight(.5);run(.3);log('7 바위턱');cross();log('  말뚝3');until(()=>g.p.dead,{},40);log('  물에 잠김');run(2.6);
cross();until(()=>g.p.dead||g.ev('t2Level<=BASIN2.full+.5'),{},40);run(1.5);log('  떠오른 몸 위');g.setJump();run(.5,{right:1,jump:1});until(()=>g.p.onGround||g.p.dead,{right:1},2);log('  높은 바위');
until(()=>g.state!=='play'||g.p.dead,{right:1},8);log('끝 '+g.state);run(12);console.log('상태',g.state,'넋',g.spirit.x.toFixed(0),g.spirit.a.toFixed(2));g.render();console.log('render ok');
{const E=g.ev;run(3);const okj=g.state==='play'&&E("cpOrd()")===9&&g.lantern.held&&!g.p.dead&&E("AGE")===0;console.log((okj?'  OK ':'  !! ')+'1장→2장 이음: 상태 '+g.state+' 자리 '+E("cpOrd()")+' 등불 '+g.lantern.held+' 나이 '+E("AGE"));}
