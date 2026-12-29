# 속도 재기: 내려받는 크기, 첫 화면 준비 시간(보통 컴퓨터 / CPU를 4배 느리게 한 흉내), 놀이 계산 한 번의 시간, 자리별 그리기 부담(그리기 호출 수·삼각형 수).
# 그리기 속도(초당 화면 수)는 여기서 재지 않는다: 이 환경은 그래픽 카드가 없어 실제 기기와 다르다. 실제 값은 플레이 기록의 f에 남는다.
import asyncio,os,gzip,json
from playwright.async_api import async_playwright
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'..'));URL='file://'+ROOT+'/index.html'
def gz(p):
    b=open(os.path.join(ROOT,p),'rb').read();return len(b),len(gzip.compress(b,9))
async def main():
    out={}
    fs=['index.html','js/world.js','js/rooms2.js','js/core.js','js/draw2d.js','js/draw3d.js','js/main.js'];a=sum(gz(f)[0] for f in fs);b=sum(gz(f)[1] for f in fs);c,d=gz('lib/three.min.js');out['size']={'game':a,'game_gzip':b,'three':c,'three_gzip':d,'total':a+c,'total_gzip':b+d}
    async with async_playwright() as pw:
        br=await pw.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        for name,rate in [('ready_ms',1),('ready_ms_cpu4x',4)]:
            v=[]
            for _ in range(3):
                pg=await br.new_page(viewport={'width':844,'height':390});cdp=await pg.context.new_cdp_session(pg)
                await cdp.send('Emulation.setCPUThrottlingRate',{'rate':rate});await pg.goto(URL);await pg.wait_for_function("window.HL_READY>0");v.append(await pg.evaluate("HL_READY"));await pg.close()
            out[name]=sorted(v)[1]
        pg=await br.new_page(viewport={'width':844,'height':390});await pg.goto(URL);await pg.wait_for_function("window.HL_READY>0")
        await pg.evaluate("window.requestAnimationFrame=()=>0;G3.lite&&G3.lite();0") # 그늘(AO)을 끄고 장면 한 번 그리는 부담만 센다
        out['tick_ms']=round(await pg.evaluate("(()=>{startAt(STARTS.findIndex(e=>e.ord===9));state='play';keys.right=true;const t0=performance.now();for(let i=0;i<2400;i++)tick(1/120);keys.right=false;return (performance.now()-t0)/2400;})()"),4)
        n=await pg.evaluate("STARTS.length");rows=[]
        for k in range(n):
            r=await pg.evaluate(f"(()=>{{startAt({k});state='play';fade=0;for(let i=0;i<60;i++)tick(1/120);render();const q=G3.info();return [STARTS[{k}].label,q.render.calls,q.render.triangles,q.memory.geometries];}})()");rows.append(r)
        rows.sort(key=lambda r:-r[1]);out['draw_calls_max']=rows[0][1];out['draw_calls_median']=sorted(r[1] for r in rows)[len(rows)//2];out['triangles_max']=max(r[2] for r in rows);out['geometries']=rows[0][3];out['heaviest']=[r[:3] for r in rows[:3]]
        await br.close()
    print(json.dumps(out,ensure_ascii=False,indent=1))
asyncio.run(main())
