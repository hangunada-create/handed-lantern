// 물이 둑보다 높이 떠 있는 곳을 찾는다(2026-12-10). 나오는 줄: [방, 물 왼끝, 오른끝, 물 높이, 왼둑, 오른둑]. rideBuoy는 물속 둔덕이라 괜찮고 plug·swap은 물 높이를 따로 셈해 여기서 못 잰다
const g=require('./h4.js');const E=g.ev;
const out=E(`(()=>{const res=[];const lvOf=z=>typeof z.lv==='function'?z.lv():z.lv;
for(const z of RWZ){const r=ROOMS.find(q=>z.x>=q.O&&z.x<q.O+820);
 // 물 높이의 가장 높은 값(작은 y): 물때가 있으면 여러 때를 재 본다
 let top=1e9; for(let t=0;t<40;t+=0.5){ if(r) r.t=t; top=Math.min(top,lvOf(z)); }
 const wall=(x)=>{let best=1e9;for(const s of statics){if(s.x<=x+0.5&&s.x+s.w>=x-0.5&&s.y<best)best=s.y;}return best;};
 // 둑: 물 왼끝 바로 왼쪽, 오른끝 바로 오른쪽의 가장 높은 땅
 const L=wall(z.x-1),Rr=wall(z.x2+1);
 if(L>top+0.5||Rr>top+0.5) res.push([r?r.id:'main',Math.round(z.x-(r?r.O:0)),Math.round(z.x2-(r?r.O:0)),'물',Math.round(top),'왼둑',L,'오른둑',Rr]);}
return JSON.stringify(res);})()`);
console.log(out);
