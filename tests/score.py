# 평가표에서 영역 점수와 전체 점수를 계산해 보여 주고, 마지막 버전에 적는다.
import json,sys,os
p=os.path.join(os.path.dirname(__file__),'..','quality','quality.json');d=json.load(open(p))
tot=tw=0;ap={}
for a in d['areas']:
    cs=[c for c in d['criteria'] if c['area']==a['id'] and c['score'] is not None]
    pct=sum(c['score']*c['w'] for c in cs)/sum(c['w'] for c in cs)/4*100;ap[a['id']]=round(pct);tot+=pct*a['weight'];tw+=a['weight']
T=round(tot/tw);print(ap,'전체',T,'미확인',[c['id'] for c in d['criteria'] if c['score'] is None])
if len(sys.argv)>1:
    d['versions'][-1]['total']=T;d['versions'][-1]['areaPct']=ap;d['versions'][-1]['commit']=sys.argv[1]
    json.dump(d,open(p,'w'),ensure_ascii=False,indent=1)
