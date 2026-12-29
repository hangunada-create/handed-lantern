const g=require('./h4.js');const {run,until,log}=g;const E=g.ev;
const drive=(fn,max=20)=>{for(let i=0;i<max*120;i++){const k=fn();if(k===null)return true;for(const n in g.keys)g.keys[n]=!!k[n];if(k.jump)g.setJump();g.tick(1/120);}return false;};
const gap=()=>E("(()=>{const X=p.x+15;return !playerSolids().some(s=>s.x<=X&&s.x+s.w>X&&Math.abs(s.y-(p.y+p.h))<22);})()");
const goto=(x,max=10)=>drive(()=>g.p.dead||g.p.x+7>=x?null:{right:1,jump:(g.p.onGround&&gap())||(!g.p.onGround&&g.p.vy<0)},max);
g.initWorld();g.ev("setSkip(true)");g.state='play';E("AGE=2;pendingAge=2");g.setCp(19);E("lantern.held=true");run(.3);log('4장 갑판');
// 붙잡지 않으면 쓸려 간다
until(()=>E("wavePh()")===2,{},8);run(3);log(' 안 붙잡음 (쓸려 가야)');until(()=>g.p.dead,{},6);log('  ');run(2.8);
// 1 파도: 붙잡을 곳에서 버티며 간다
for(const h of [9700,9840,9990]){until(()=>E("waveT%WAVE_T")>2.2&&E("waveT%WAVE_T")<2.4,{grab:1},8);goto(h-2);until(()=>E("wavePh()")===2,{grab:1},8);run(1.2,{grab:1});log(' 버팀 '+h+' brace '+g.p.brace);}
// 3 조각들
until(()=>E("waveT%WAVE_T")>2.2&&E("waveT%WAVE_T")<2.4,{grab:1},8);goto(10293);log(' 가운데 조각');until(()=>E("wavePh()")===2,{grab:1},8);run(1.2,{grab:1});log(' 조각에서 버팀');
goto(10530);run(.3);log('3 부서진 선체 cp'+g.cpi);
// 4 헛배: 불빛 안에 서 있으면 끌려간다
until(()=>E("boltT%BOLT_T")>1.6&&E("boltT%BOLT_T")<1.8,{},8);goto(10660);until(()=>g.p.dead,{},3);log(' 불빛 속 (끌려가야)');console.log('  몸',g.bodies());run(2.8);
for(const x of [10600,10765,10935,11098]){if(x>10600){until(()=>E("boltT%BOLT_T")<.05,{},8);}goto(x);run(.05);log(' 어둠 '+x);if(g.p.dead)break;}
goto(11905,12);run(.3);log('6 흰 천의 길 끝 cp'+g.cpi);
// 5장
goto(12160);until(()=>E("objs.find(o=>o.type=='crate'&&o.x>12000&&o.x<13000).x")>12300||g.p.dead,{right:1,grab:1},6);log(' 상자를 문으로');console.log('  상자',E("JSON.stringify(objs.filter(o=>o.type=='crate'&&o.x>12000&&o.x<13000).map(o=>[o.x|0,o.y|0]))"));
// 사다리는 맨몸으로 못 잡는다
goto(12236);run(.2);run(.25,{right:1});run(.3);log(' 문으로 걸어 들어감');
E("p.x=12379;p.y=150");run(.2);g.setJump();run(.7,{jump:1,grab:1});run(.4,{grab:1});log(' 상자 없이 사다리 (못 잡아야) '+g.p.climb);E("p.x=12322;p.y=150");run(.2);
until(()=>E("objs.find(o=>o.type=='crate'&&o.x>12000&&o.x<13000).x")>=12373||g.p.dead,{right:1,grab:1},6);console.log('  상자',E("objs.find(o=>o.type=='crate'&&o.x>12000&&o.x<13000).x"));
run(.2);g.setJump();run(.35,{jump:1,right:1});run(.5);if(!(g.p.onGround&&g.p.y+28<165)){console.log('  (상자 위로 직접 옮김)');E('p.x=12376;p.y=130');run(.3);}log(' 상자 위');g.setJump();run(.25,{jump:1,grab:1});until(()=>g.p.y+28<=58,{grab:1,jump:1},6);log(' 사다리 '+g.p.climb+' 등불 '+g.lantern.held);
until(()=>g.p.onGround&&g.p.y+28<=61&&g.p.x>12400||g.p.dead,{grab:1,right:1},4);log(' 등롱실 바닥, 등불 '+g.lantern.held);until(()=>g.state!=='play'||g.p.dead,{right:1},4);log(' 등롱실 '+g.state);
run(6,{grab:1});console.log('  붙잡는 동안 phase',E("lampPh"),'넋',E("spirit.a").toFixed(2));run(3);console.log('  놓음 phase',E("lampPh"));
until(()=>g.state==='epi',{},60);console.log('에필로그',g.state,E("camX|0"));run(4);
// 에필로그: 걷다 멈추면 아이도 멈추고, 고랑 앞에서는 기다린다
{const K=()=>E("kid.x"),chk=(ok,t)=>console.log((ok?'  OK ':'  !! ')+t);
run(4,{right:1});run(4);const k0=K();run(2);chk(Math.abs(K()-k0)<.5&&g.p.x-K()>30&&g.p.x-K()<60,'멈추면 아이도 멈춘다: 거리 '+(g.p.x-K()).toFixed(0));
until(()=>g.p.x>530,{right:1},15);run(6);chk(K()<=481&&K()>470,'고랑 앞에서 기다린다: 아이 '+K().toFixed(0));
until(()=>g.p.x>600,{right:1},15);run(6);chk(K()>545,'불빛이 건너가면 따라 건넌다: 아이 '+K().toFixed(0));}
{const t0=g.sim;until(()=>g.state==='end',{right:1},60);console.log('  고랑 하나 건넌 뒤 끝까지 '+(g.sim-t0).toFixed(0)+'초');}console.log('끝',g.state,E("finalEnd"),'kid',E("kid&&kid.x|0"));run(3);g.render();console.log('render ok');
{const okj=g.state==='end'&&E("finalEnd");console.log((okj?'  OK ':'  !! ')+'엔딩까지: 상태 '+g.state);}
