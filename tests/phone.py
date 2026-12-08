# 폰 화면 점검(에뮬레이션): 가로 폰 크기·터치 화면으로 열어, 단추가 보이고 눌리는지, 두 손가락이 함께 먹는지, 화면이 넘치지 않는지 본다.
# 실제 폰을 대신하지는 못한다(손가락 크기, 발열, 브라우저 주소창은 못 본다). 쓰는 법: python3 tests/phone.py
import asyncio,os,json,time
from playwright.async_api import async_playwright
URL='file://'+os.path.abspath(os.path.join(os.path.dirname(__file__),'..','index.html'))
bad=0
def ok(name,c,extra=''):
    global bad
    if not c:bad+=1
    print(('   ' if c else '!! ')+name+(' '+str(extra) if extra!='' else ''))
async def run(pw,w,h,label):
    b=await pw.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    cx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=3,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1')
    pg=await cx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(URL);await pg.wait_for_timeout(1200)
    cdp=await cx.new_cdp_session(pg)
    print('==',label,w,'x',h)
    ok('스크립트 오류 없음',not errs,errs[:1])
    ok('터치 단추가 보임',await pg.evaluate("getComputedStyle(document.getElementById('touch')).display")=='block')
    r=await pg.evaluate("['bL','bR','bG','bJ'].map(i=>{const q=document.getElementById(i).getBoundingClientRect();return [q.left,q.top,q.right,q.bottom]})")
    ok('단추 넷이 화면 안에 있음',all(q[0]>=0 and q[1]>=0 and q[2]<=w and q[3]<=h for q in r),r)
    ok('단추가 서로 겹치지 않음',all(a[2]<=b_[0] or b_[2]<=a[0] or a[3]<=b_[1] or b_[3]<=a[1] for i,a in enumerate(r) for b_ in r[i+1:]))
    ok('단추 크기 44 이상(손가락)',all(q[2]-q[0]>=44 and q[3]-q[1]>=44 for q in r),[round(r[0][2]-r[0][0])])
    sz=await pg.evaluate("[document.documentElement.scrollWidth,document.documentElement.scrollHeight,innerWidth,innerHeight]")
    ok('화면이 넘치지 않음(스크롤 없음)',sz[0]<=sz[2] and sz[1]<=sz[3],sz)
    if h>w:
        await b.close();return
    c=lambda i:((r[i][0]+r[i][2])/2,(r[i][1]+r[i][3])/2)
    async def touch(kind,pts):await cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in pts]})
    # 화면을 두드려 시작
    await touch('touchStart',[(0,(w/2,h/3))]);await touch('touchEnd',[]);await pg.wait_for_timeout(400)
    ok('두드리면 시작됨',await pg.evaluate("state")=='play')
    await pg.evaluate("startAt(STARTS.findIndex(e=>e.ord===9));state='play';fade=0;0");await pg.wait_for_timeout(200)
    x0=await pg.evaluate("p.x")
    await touch('touchStart',[(0,c(1))]);await pg.wait_for_timeout(900)
    x1=await pg.evaluate("p.x");ok('▶ 누르고 있으면 걷는다',x1-x0>20,round(x1-x0))
    # ▶를 누른 채 점프(둘째 손가락)
    await touch('touchMove',[(0,c(1)),(1,c(3))]) if False else await touch('touchStart',[(0,c(1)),(1,c(3))])
    air=False
    for _ in range(12):
        await pg.wait_for_timeout(40)
        if not await pg.evaluate("p.onGround"):air=True;break
    ok('▶를 누른 채 점프가 먹는다(두 손가락)',air)
    await touch('touchEnd',[]);await pg.wait_for_timeout(500)
    x2=await pg.evaluate("p.x");await pg.wait_for_timeout(300);x3=await pg.evaluate("p.x")
    ok('손을 떼면 멈춘다',abs(x3-x2)<2,round(x3-x2,1))
    await touch('touchStart',[(0,c(2))]);await pg.wait_for_timeout(150)
    ok('잡기 단추가 눌린다',await pg.evaluate("inp('grab')"))
    await touch('touchEnd',[]);await pg.wait_for_timeout(100)
    ok('떼면 잡기가 풀린다',not await pg.evaluate("inp('grab')"))
    # 잡을 것 곁에서 잡기 단추가 밝아진다
    await pg.evaluate("startAt(STARTS.findIndex(e=>e.ord===13));state='play';fade=0;{const o=objs.find(o=>o.type==='crate'&&o.x>6600&&o.x<6900);p.x=o.x-15;p.y=o.y+o.h-28;p.onGround=true;}0");await pg.wait_for_timeout(250)
    ok('잡을 것 곁에서 잡기 단추가 밝아진다',await pg.evaluate("document.getElementById('bG').classList.contains('hint')"))
    # 실제 그리기 속도(소프트웨어 그리기라 실제 폰보다 느리다. 참고값)
    fr=await pg.evaluate("new Promise(r=>{let n=0;const t0=performance.now();const f=()=>{n++;if(performance.now()-t0<3000)requestAnimationFrame(f);else r(n/3);};requestAnimationFrame(f);})")
    print('   (참고) 소프트웨어 그리기에서 초당 화면 수',round(fr,1),' 해상도 한도',await pg.evaluate("DPRCAP"))
    ok('스크립트 오류 없음(끝까지)',not errs,errs[:1])
    await b.close()
async def main():
    async with async_playwright() as pw:
        await run(pw,844,390,'가로 폰');await run(pw,667,375,'작은 가로 폰');await run(pw,390,844,'세로 폰')
    print('폰 화면 점검 문제',bad)
asyncio.run(main())
