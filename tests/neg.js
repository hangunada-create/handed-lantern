const g=require('./h4.js');const {run,until,jumpRight,log}=g;
function fresh(cp){g.initWorld();g.ev("setSkip(true)");g.state='play';g.setCp(cp);run(.3);}
// 2a: 말뚝 안 잡고 걸어 들어가기
fresh(1);until(()=>g.p.x+14>=1058,{right:1});until(()=>g.p.dead||g.p.x>1205,{right:1},6);log('2a 그냥 걸음');
// 2a: 뛰어 들어가기 (관대한 구간)
fresh(1);until(()=>g.p.x+14>=1059,{right:1});jumpRight(.6);until(()=>g.p.dead||g.p.x>1205,{right:1},6);log('2a 뛰어듦');
// 2b: 혼자 가장 멀리 뛰어 걸어가기
fresh(2);until(()=>g.p.x+14>=1319.5,{right:1});jumpRight(.6);until(()=>g.p.dead||g.p.x>1555,{right:1},6);log('2b 혼자 (죽어야)');
// 2b: 일찍 뛴 다음 아이도 몸을 밟을 수 있나
fresh(2);until(()=>g.p.x+14>=1319.5,{right:1});jumpRight(.6);until(()=>g.p.dead,{right:1},6);run(2.4);
until(()=>g.p.x+14>=1305,{right:1});jumpRight(.6);until(()=>g.p.dead||g.p.x>1555,{right:1},6);log('2b 일찍 뛴 다음 아이');
// 2b: 가장자리에서 걸어 들어가 쓰러진 몸
fresh(2);until(()=>g.p.dead,{right:1},8);log('2b 걸어 들어가 쓰러짐');console.log('  몸',g.bodies());run(2.4);
until(()=>g.p.x+14>=1319.5,{right:1});jumpRight(.6);until(()=>g.p.dead||g.p.x>1555,{right:1},6);log('  다음 아이');
// 3: 짱뚱어 펄을 그냥 달려 건너기
fresh(3);until(()=>g.p.x+14>=1711,{right:1});jumpRight(.6);until(()=>g.p.dead||g.p.x>2045,{right:1},8);log('3 그냥 달림');
// 3: 아무 데나 멀리 뛰며 달리기
fresh(3);for(let k=0;k<5&&!g.p.dead&&g.p.x<2040;k++){until(()=>g.p.dead||g.p.onGround,{right:1},2);g.setJump();run(.6,{right:1,jump:1});}until(()=>g.p.dead||g.p.x>2045,{right:1},4);log('3 멀리 뛰며 달림');
// 4: 바위 끝에서 그대로 걸어 내려감 → 베임, 다음 아이는 몸 위로
fresh(4);until(()=>g.p.x+14>=2118,{right:1});jumpRight(.5);until(()=>g.p.x+14>=2178,{right:1});jumpRight(.5);
until(()=>g.p.dead||g.p.x>2380,{right:1},4);log('4 걸어 내려감 (죽어야)');console.log('  몸',g.bodies());run(2.4);
until(()=>g.p.x+14>=2118,{right:1});jumpRight(.5);until(()=>g.p.x+14>=2178,{right:1});jumpRight(.5);
until(()=>g.p.dead||g.p.x>2480,{right:1},4);log('  다음 아이 (몸 위로)');
// 4: 바위에서 멀리 뛰어내리기
fresh(4);until(()=>g.p.x+14>=2118,{right:1});jumpRight(.5);until(()=>g.p.x+14>=2178,{right:1});jumpRight(.5);
until(()=>g.p.x+14>=2299,{right:1});jumpRight(1);log('4 멀리 뛰어내림 (죽어야)');
// 5: 도깨비불 따라 아래 갯벌로
fresh(5);until(()=>g.p.x+14>=2558,{right:1});jumpRight(.45);until(()=>g.p.dead||g.p.x>3200,{right:1},8);log('5 아래 길 (죽어야)');console.log('  몸',g.bodies(),'등불',g.lantern.x.toFixed(0));
// 6: 몸 없이 물 찬 물골 건너기
fresh(6);run(6);until(()=>g.p.x+14>=3389,{right:1});jumpRight(.6);until(()=>g.p.dead||g.p.x>3535,{right:1},6);log('6 몸 없이 (죽어야)');
// 6: 물 들기 전에 서둘러 건너기
fresh(5);until(()=>g.p.x+14>=2558,{right:1});jumpRight(.45);until(()=>g.p.x+14>=2639,{right:1});jumpRight(.5);
until(()=>g.p.x+14>=2769,{right:1});jumpRight(.5);until(()=>g.p.x+14>=2919,{right:1});jumpRight(.5);until(()=>g.p.x+14>=3079,{right:1});jumpRight(.5);
until(()=>g.p.x+14>=3389,{right:1});run(.6,{right:1});until(()=>g.p.x+14>=3528||g.p.dead,{right:1},3);jumpRight(.6);until(()=>g.p.dead||g.p.x>3540,{right:1},4);log('6 서둘러 (죽어야)');

// 6: 벽까지 달려가 잠긴 몸은 너무 멀다
fresh(6);until(()=>g.p.dead,{right:1},12);run(6.5);console.log('  몸',g.bodies());until(()=>g.p.x+14>=3389,{right:1});jumpRight(.6);until(()=>g.p.dead||g.p.x>3555,{right:1},6);log('6 벽에 붙은 몸 (죽어야)');
// 5: 말뚝 줄을 따라가기 → 마지막 말뚝에서 더 못 감, 되돌아올 수는 있음
fresh(5);until(()=>g.p.x+14>=2558,{right:1});jumpRight(.45);until(()=>g.p.x>2672||g.p.dead,{right:1},3);run(.9,{grab:1});log('5 첫 말뚝 붙잡음');
for(const st of [2750,2810,2870]){g.setJump();run(.25,{right:1,jump:1,grab:1});until(()=>(g.p.anchor!==null&&g.p.anchor===st)||g.p.dead,{right:1,grab:1},2);log('  말뚝 '+st);}
g.setJump();run(.62,{right:1,jump:1});until(()=>g.p.dead||g.p.x>3190,{right:1},5);log('  말뚝 끝에서 더 감 (죽어야)');
fresh(5);until(()=>g.p.x+14>=2558,{right:1});jumpRight(.45);until(()=>g.p.x>2672||g.p.dead,{right:1},3);run(.9,{grab:1});g.setJump();run(.62,{left:1,jump:1});run(.3,{left:1});log('5 첫 말뚝에서 되돌아옴 (살아야)');
// 5: 펄에서 버섯바위 갓으로 뛰어오를 수 없어야
fresh(5);until(()=>g.p.x+14>=2558,{right:1});jumpRight(.45);until(()=>g.p.x>2672||g.p.dead,{right:1},3);run(.9,{grab:1});g.setJump();run(.62,{right:1,jump:1});log('5 말뚝에서 갓으로? 발 300 근처여야');
