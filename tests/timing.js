// 각 테스트가 게임 안에서 흐른 시간(초)을 잰다: 봇이 의도한 풀이를 망설임 없이 할 때의 하한
const t0=process.argv[2];const g=require('./h4.js');let n=0;const tk=g.tick;g.tick=d=>{n++;tk(d);};
process.on('exit',()=>console.error('SIMTIME',t0,(n/120).toFixed(0)));
require('./'+t0);
