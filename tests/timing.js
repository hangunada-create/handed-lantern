// 봇이 의도한 풀이로 갈 때 걸린 게임 안 시간과, 그중 아무것도 누르지 않고 기다린 시간(물때·파도·잠기기를 기다림).
const g=require('./h4.js');const f=process.argv[2];
process.on('exit',()=>console.error('SIMTIME',f,Math.round(g.sim),'기다림',Math.round(g.idle)));
const log=console.log;console.log=()=>{};require('./'+f);
