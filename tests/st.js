const g=require('./h4.js');const {run}=g;const E=g.ev;
const n=E("STARTS.length");let bad=0;
for(let k=1;k<n;k++){E(`startAt(${k})`);g.state='play';E("state='play'");run(1.5);const d=g.p.dead,og=g.p.onGround,h=g.lantern.held;
  const line=k+' '+E(`STARTS[${k}].label`)+' ord '+E(`STARTS[${k}].ord`)+' x '+(g.p.x|0)+' age '+E("AGE")+(d?' 죽음':'')+(og?'':' 공중')+(h?'':' 등불없음');if(d||!og||!h){bad++;console.log('!! '+line);}else console.log('   '+line);}
console.log('문제',bad,'/',n-1);
