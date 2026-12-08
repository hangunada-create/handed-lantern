// 엉뚱하게 누르기: 깨어나는 자리마다 40초 동안 아무렇게나(정해진 씨앗) 눌러 본다.
// 오류가 나거나, 자리가 숫자가 아니게 되거나, 세계 밖으로 나가거나, 등불이 닿을 수 없는 곳에 남으면 '!!'.
const g=require('./h4.js');const E=g.ev;
let seed=12345;const rnd=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff;};
const n=E("STARTS.length"),WE=E("WORLD_END");let bad=0;
const SEEDS=+process.argv[2]||1;
for(let k=1;k<n;k++)for(let r=0;r<SEEDS;r++){seed=1000*k+r*77+1;E(`startAt(${k})`);E("state='play'");let err='';
  try{for(let t=0;t<40;){const d=.1+rnd()*.9,ks={right:rnd()<.55,left:rnd()<.25,jump:rnd()<.3,grab:rnd()<.4};if(ks.jump&&g.p.onGround)g.setJump();g.run(d,ks);t+=d;if(g.state!=='play')break;
      const p=g.p,l=g.lantern;if(![p.x,p.y,l.x,l.y].every(Number.isFinite)){err='숫자 아님';break;}
      if(p.y>700||p.y<-400||p.x<-400||p.x>70000){err='세계 밖 '+(p.x|0)+','+(p.y|0);break;}}
    if(!err&&g.state==='play'){g.run(4,{});const l=g.lantern,p=g.p;if(!l.held&&!p.dead&&(l.y>520||l.y<-200))err='등불이 닿을 수 없는 곳 '+(l.x|0)+','+(l.y|0);
      // 그 뒤에 가만히 20초: 죽음이 끝없이 되풀이되지 않아야 한다
      const d0=g.deaths;g.run(20,{});if(g.deaths-d0>=3&&!E(`!!(checkpoints[cpi].room&&checkpoints[cpi].room.id==='rise')`))err='가만히 있어도 거듭 쓰러짐 '+(g.deaths-d0);}
  }catch(e){err='오류 '+String(e.stack).split('\n').slice(0,3).join(' / ');}
  if(err){bad++;console.log('!! '+k+' '+E(`STARTS[${k}].label`)+' 씨앗 '+r+': '+err);}}
console.log('엉뚱하게 누르기 문제',bad);
