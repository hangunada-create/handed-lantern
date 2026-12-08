const g=require('./h4.js');const {run,until,log}=g;
function toE(){g.initWorld();g.ev("setSkip(true)");g.state='play';g.setCp(7);run(.3);until(()=>g.p.x+14>=3658,{right:1});g.setJump();run(.5,{right:1,jump:1});run(.3);}
function hop(){g.setJump();run(.15,{right:1,jump:1});until(()=>g.p.onGround||g.p.dead,{right:1},2);}
function grab(){until(()=>g.p.pull||g.p.dead||g.p.sink>15,{grab:1},2);until(()=>!g.p.pull||g.p.dead,{grab:1},2);return g.p.anchor;}
function cross(){until(()=>g.p.x+14>=3718,{right:1},3);for(let i=0;i<3;i++){hop();grab();}log('  말뚝3 붙잡음');}
toE();log('E 도착');cross();until(()=>g.p.dead,{},40);log('첫 아이: 물에 잠김');console.log('  몸',g.bodies(),'물',g.chLevel);
run(2.6);log('다음 아이 (물 다시 빠짐)');cross();
for(let i=0;i<25&&!g.p.dead;i++)run(1);log('물 다 참');console.log('  몸',g.bodies());
g.setJump();run(.5,{right:1,jump:1});until(()=>g.p.onGround||g.p.dead,{right:1},2);log('바위로 뛰기');
until(()=>g.state!=='play'||g.p.dead,{right:1},6);log('끝: '+g.state);
// 지름길이 없는지: 몸 없이 물 다 찬 뒤 말뚝3에서
toE();cross();for(let i=0;i<25&&!g.p.dead;i++){g.setJump();run(.5,{right:1,jump:1});run(.5);}log('몸 없이 (죽어야)');
// 몸이 펄 바닥에 있을 때 (물 오기 전) 몸 위에서 뛰어도 못 오름
toE();cross();until(()=>g.p.dead,{},40);run(2.6);cross();g.setJump();run(.5,{right:1,jump:1});until(()=>g.p.onGround||g.p.dead,{right:1},2);log('물 오기 전 몸에서 뛰기 (바위에 못 올라야)');
