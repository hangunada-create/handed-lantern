# 저장 점검: 브라우저에 남은 값이 깨져 있어도 게임이 열리고 처음부터 시작되는지, 정상 값이면 그 자리가 골라지는지, 기록이 4000줄을 넘지 않는지.
import asyncio,os
from playwright.async_api import async_playwright
URL='file://'+os.path.abspath(os.path.join(os.path.dirname(__file__),'..','index.html'));bad=0
def ok(n,c,x=''):
    global bad
    if not c:bad+=1
    print(('   ' if c else '!! ')+n,x)
async def main():
    async with async_playwright() as pw:
        b=await pw.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        for name,init,check in [
          ('깨진 값',"localStorage.setItem('hl_ord','%%garbage');localStorage.setItem('hl_log','{{{not json');","startSel===0&&state==='title'"),
          ('없는 자리 번호',"localStorage.setItem('hl_ord','999.5');","startSel===0&&state==='title'"),
          ('정상 값(수문)',"localStorage.setItem('hl_ord','16');","STARTS[startSel].ord===16&&state==='title'")]:
            cx=await b.new_context(viewport={'width':844,'height':390});pg=await cx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
            await pg.goto(URL);await pg.evaluate(init);await pg.reload();await pg.wait_for_timeout(800)
            ok(name+': 오류 없이 열림',not errs,errs[:1]);ok(name+': 시작할 곳이 맞음',await pg.evaluate(check))
            await pg.keyboard.press('Enter');await pg.wait_for_timeout(300);ok(name+': 시작됨',await pg.evaluate("state")=='play')
            if name=='깨진 값':
                n=await pg.evaluate("(()=>{for(let i=0;i<4100;i++)plog('t');return JSON.parse(localStorage.getItem('hl_log')).length;})()");ok('기록은 4000줄까지만',n<=4000,n)
            await cx.close()
        await b.close()
    print('저장 점검 문제',bad)
asyncio.run(main())
