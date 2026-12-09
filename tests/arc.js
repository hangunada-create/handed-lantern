// 확장의 틀 점검(design/expansion.md): 재료마다 기·승·전·결이 채워졌는지, 방마다 재료가 셋을 넘지 않는지 본다.
const g=require('./h4.js');const E=g.ev;const rooms=E("ROOMS.filter(r=>r.kit).map(r=>({id:r.id,name:r.name,mech:r.mech,beat:r.beat,elems:r.elems}))");
const by={};let bad=0;
for(const r of rooms){if(!r.mech||!'기승전결'.includes(r.beat||'x')){bad++;console.log('!! 재료·걸음이 안 적힌 방: '+r.name);continue;}
  (by[r.mech]=by[r.mech]||{기:[],승:[],전:[],결:[]})[r.beat].push(r.name);
  if(r.elems.length>3){bad++;console.log('!! 재료가 셋을 넘는 방: '+r.name+' ('+r.elems.join(', ')+')');}}
const MAIN={'펄·말뚝':'기','몸 디딤돌':'기','파도':'기'};   // '기'가 본길에 있는 재료
let holes=0;console.log('재료 | 기 | 승 | 전 | 결');
for(const m in by){const row=[...'기승전결'].map(b=>{const v=by[m][b];if(!v.length&&!(MAIN[m]===b)){holes++;return '(빈칸)';}return v.length?v.join('·'):'(본길)';});console.log(m+' | '+row.join(' | '));}
console.log('방 '+rooms.length+'개 · 재료 '+Object.keys(by).length+'가지 · 빈칸 '+holes+' · 문제 '+bad);
// 둘씩 만난 짝: 재료 N가지면 짝이 N(N-1)/2개다. 아직 만나지 않은 짝이 다음 '결' 방의 후보다(고른 물은 재료로 세지 않는다).
const CAN={'펄':'펄','말뚝 펄':'펄','물때':'물때','물살':'물살','부표':'부표','몸':'몸','상자':'상자','그물':'그물','파도':'파도','그물 침대':'그물 침대','삭은 널':'삭은 널','돌풍':'돌풍'};
const MATS=[...new Set(Object.values(CAN))],met={};
for(const r of rooms){const e=[...new Set(r.elems.map(x=>CAN[x]).filter(Boolean))];for(let i=0;i<e.length;i++)for(let j=i+1;j<e.length;j++){const k=[e[i],e[j]].sort().join('+');(met[k]=met[k]||[]).push(r.name);}}
const all=[];for(let i=0;i<MATS.length;i++)for(let j=i+1;j<MATS.length;j++)all.push([MATS[i],MATS[j]].sort().join('+'));
const un=all.filter(k=>!met[k]);
console.log('둘씩 만난 짝 '+(all.length-un.length)+'/'+all.length+' · 아직 안 만난 짝: '+un.join(', '));
