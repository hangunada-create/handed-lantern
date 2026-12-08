# 3D 화면 자동 점검: 깨어나는 자리 54곳을 실제 브라우저(3D)로 열어 1초 놀린 뒤 그려 본다.
# 스크립트 오류가 나거나, 화면이 통째로 한 색이거나(안 그려짐), 주인공이 화면 밖이면 '!!'.
# 쓰는 법: python3 tests/view.py [그림을 남길 폴더]   (playwright와 PIL이 있어야 한다)
import asyncio,sys,os,io
from playwright.async_api import async_playwright
from PIL import Image,ImageStat
OUT=sys.argv[1] if len(sys.argv)>1 and sys.argv[1] else None
MODE=sys.argv[2] if len(sys.argv)>2 else '3d'
URL='file://'+os.path.abspath(os.path.join(os.path.dirname(__file__),'..','index.html'))
async def main():
    bad=0
    async with async_playwright() as pw:
        args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
        b=await pw.chromium.launch(args=args);pg=await b.new_page(viewport={'width':844,'height':390})
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(URL+('?2d' if MODE=='2d' else ''));await pg.wait_for_timeout(900)
        is3d=await pg.evaluate("!!G3")
        await pg.evaluate("window.requestAnimationFrame=()=>0;0")
        n=await pg.evaluate("STARTS.length");sheet=[]
        for k in range(n):
            errs.clear()
            info=await pg.evaluate(f"(()=>{{startAt({k});state='play';fade=0;for(const q in keys)keys[q]=false;for(let i=0;i<120;i++)tick(1/120);fade=0;render();return [STARTS[{k}].label,Math.round(p.x-camX),Math.round(p.y),p.dead];}})()")
            im=Image.open(io.BytesIO(await pg.screenshot())).convert('RGB');st=ImageStat.Stat(im);flat=max(st.stddev)<4
            off=not(-20<info[1]<864 and -60<info[2]<420)
            if errs or flat or off or info[3]:
                bad+=1;print('!!',k,info[0],'오류' if errs else '','한 색' if flat else '','화면 밖' if off else '','죽음' if info[3] else '',errs[:1])
            else:print('  ',k,info[0])
            if OUT:sheet.append(im.resize((281,130)))
        if OUT:
            os.makedirs(OUT,exist_ok=True)
            for s in range(0,len(sheet),18):
                W=Image.new('RGB',(281*3,130*6))
                for i,im in enumerate(sheet[s:s+18]):W.paste(im,((i%3)*281,(i//3)*130))
                W.save(os.path.join(OUT,f'view_{MODE}_{s//18}.png'))
        print('3D' if is3d else '2D','화면 점검 문제',bad,'/',n);await b.close()
asyncio.run(main())
