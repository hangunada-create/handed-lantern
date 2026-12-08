// 깨어나는 자리 점검: 54곳 모두에서 깨어나 30초 동안 아무것도 누르지 않아도 살아 있고, 땅에 서 있고, 등불을 들고 있어야 한다.
// 예외: '차오르는 방조제' 방은 들어서면 물이 차오르는 것이 퍼즐이라(꼭 필요한 죽음 1), 5초만 본다.
const g=require('./h4.js');const {run}=g;const E=g.ev;
const n=E("STARTS.length");let bad=0;
for(let k=1;k<n;k++){E(`startAt(${k})`);g.state='play';E("state='play'");
  const flood=E(`!!(checkpoints[STARTS[${k}].i].room&&checkpoints[STARTS[${k}].i].room.id==='rise')`);
  run(flood?5:30);const d=g.p.dead||g.deaths>0,og=g.p.onGround,h=g.lantern.held;
  const line=k+' '+E(`STARTS[${k}].label`)+' ord '+E(`STARTS[${k}].ord`)+' x '+(g.p.x|0)+' age '+E("AGE")+(d?' 죽음':'')+(og?'':' 공중')+(h?'':' 등불없음');if(d||!og||!h){bad++;console.log('!! '+line);}else console.log('   '+line);}
console.log('문제',bad,'/',n-1);
