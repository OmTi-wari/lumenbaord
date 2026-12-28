"""Walks LumenBoard with a pointer and with the keyboard only, at three sizes.

Needs: pip install playwright && playwright install chromium
Run:   BASE_URL=http://localhost:8080 python docs/handoff/walkthrough.py
Pictures are written to lumenboard-walkthrough in the temporary folder, and the exit code is 1 on failure.
"""
import asyncio,os,re,sys,tempfile
from pathlib import Path
from playwright.async_api import async_playwright, expect
S=Path(tempfile.gettempdir())/"lumenboard-walkthrough"; S.mkdir(exist_ok=True)
expect.set_options(timeout=12000)
U=os.environ.get("BASE_URL","http://localhost:8080")
LONG="\\frac{3(x + 2)}{4} + \\frac{5(2x - 1)}{6} - \\frac{7(x + 9)}{12} = \\sqrt{x^{2} + 14x + 49} + 128"
B=lambda p,n:p.get_by_role("button",name=n,exact=True)
badge=lambda p,l:p.get_by_role("button",name=f"Step detail for {l}",exact=True)
async def ready(p): await p.wait_for_function("Object.keys(document.querySelector('textarea')||{}).some(k=>k.startsWith('__react'))",timeout=30000)
async def scen(p,n):
    await p.get_by_role("combobox",name="Demo state").click(); await p.get_by_role("option",name=n,exact=True).click(); await expect(p.get_by_role("listbox")).to_have_count(0)
async def panel(p):
    b=B(p,"Lesson")
    if await b.count() and not await p.get_by_role("dialog").count(): await b.click(); await expect(p.get_by_role("dialog")).to_be_visible()
async def closed(p): await expect(p.get_by_role("dialog")).to_have_count(0)
async def submit(p,t):
    await panel(p); await p.get_by_role("textbox",name="Your next step").fill(t); await p.locator("form").get_by_role("button",name="Check",exact=True).click(); await closed(p)
async def journey(b,w,h):
    c=await b.new_context(viewport={"width":w,"height":h},accept_downloads=True); await c.add_init_script("window.__mic=0; if(navigator.mediaDevices){navigator.mediaDevices.getUserMedia=()=>{window.__mic++;return Promise.reject()}}")
    p=await c.new_page(); p.set_default_timeout(12000); bad=[]
    p.on("pageerror",lambda e:print("PAGEERROR",e)); p.on("console",lambda m:m.type=="error" and "hydrat" not in m.text and print("CONSOLE",m.text[:300])); p.on("request",lambda r:r.method!="GET" and bad.append(r.url))
    async def shot(n):
        await p.wait_for_timeout(350); await p.screenshot(path=str(S/f"{w}-{n}.png"))
        o=await p.evaluate("document.documentElement.scrollWidth-innerWidth"); 
        if o>0: print("OVERFLOW",w,n,o)
    try:
        await p.goto(U); await ready(p); await shot("01-start")
        await p.get_by_role("button",name="Use this question").click(); await p.get_by_role("button",name="Start lesson").click(); await expect(p.get_by_text("On this device")).to_be_visible(); await shot("02-board")
        await submit(p,"2x + 3 = 14"); await expect(badge(p,"2x + 3 = 14")).to_contain_text("Needs correction"); await expect(p.locator("[data-tone=amber]")).to_have_count(1); await expect(B(p,"Stop")).to_be_visible(); await B(p,"Stop").click(); await p.wait_for_timeout(3500); await expect(p.locator("[data-kind=annotation][data-author=tutor]")).to_have_count(0); await shot("03-needs-correction")
        await scen(p,"Timeout"); await submit(p,"2x + 6 = 14"); await expect(badge(p,"2x + 6 = 14")).to_contain_text("Unverified"); await expect(badge(p,"2x + 6 = 14")).not_to_contain_text("Checking"); await expect(p.locator("[data-status=verified]")).to_have_count(0)
        await panel(p); await B(p,"Ask me a question").click(); await closed(p); await expect(p.get_by_text("That took too long, so the tutor")).to_be_visible(); await shot("04-timeout")
        await scen(p,"Guest"); await B(p,"Try again").click(); await expect(p.locator("[data-kind=annotation][data-author=tutor]")).to_have_count(1); await expect(B(p,"Stop")).to_have_count(0)
        await badge(p,"2x + 6 = 14").click(); await B(p,"Check step").click(); await expect(badge(p,"2x + 6 = 14")).to_contain_text("Verified (demo)"); await expect(B(p,"Stop")).to_be_visible(); await expect(B(p,"Stop")).to_have_count(0); await shot("05-verified")
        await badge(p,"2x + 6 = 14").click(); await shot("06-step-detail"); await p.keyboard.press("Escape"); await closed(p)
        await panel(p); await B(p,"Speak").click(); await expect(p.get_by_text("Microphone permission was denied")).to_be_visible(); assert await p.evaluate("__mic")==0; await p.get_by_text("Microphone permission was denied").scroll_into_view_if_needed(); await shot("07-mic-denied")
        if await p.get_by_role("dialog").count(): await p.keyboard.press("Escape"); await closed(p)
        # edge states
        await scen(p,"No minutes"); await panel(p); await B(p,"Ask me a question").click(); await closed(p); await expect(p.get_by_text("You have no tutoring minutes left, so")).to_be_visible(); await shot("08-no-minutes")
        await scen(p,"Expired sign-in"); await submit(p,"2x = 8"); await expect(badge(p,"2x = 8")).to_contain_text("Unverified"); await panel(p); await expect(p.get_by_text("Your demo sign-in expired, so this line")).to_be_visible(); await B(p,"Ask me a question").click(); await closed(p); await shot("09-expired"); await p.get_by_role("link",name="Sign in again").click(); await expect(p.get_by_role("heading",name="Sign in again")).to_be_visible(); await shot("10-sign-in-again"); await B(p,"Continue as a returning learner").click(); await expect(badge(p,"2x = 8")).to_be_visible()
        await scen(p,"Save failure"); 
        await B(p,"Equation").click(); await p.get_by_role("textbox",name="Equation").fill(LONG); await shot("11-long-equation-form"); await B(p,"Add equation").click(); await closed(p); await expect(p.get_by_role("alert")).to_contain_text("aren’t saved"); await shot("12-save-failure-long-equation")
        box=await p.locator("[data-kind=math]").last.bounding_box(); area=await p.get_by_role("region",name="Board",exact=True).bounding_box(); assert box["x"]>=area["x"]-1 and box["x"]+box["width"]<=area["x"]+area["width"]+1,(box,area); print(w,"long equation fits",round(box["width"]),"of",round(area["width"]))
        await scen(p,"Guest"); await B(p,"Try again").click(); await expect(p.get_by_text("On this device")).to_be_visible()
        await submit(p,LONG); await expect(p.get_by_role("button",name=re.compile("Step detail for .*over"))).to_contain_text("Unverified"); await panel(p); await shot("13-long-equation-panel")
        if await p.get_by_role("dialog").count(): await p.keyboard.press("Escape"); await closed(p)
        for item,name in(("Picture (PNG)","picture"),("Steps as text","steps"),("Board data (JSON)","data")):
            await B(p,"Export").click(); await p.get_by_role("menuitem",name=item).click(); d=p.get_by_role("dialog",name="Export preview"); await expect(d).to_be_visible()
            if name=="picture": await expect(d.get_by_role("img")).to_be_visible()
            await shot("14-export-"+name)
            async with p.expect_download() as dl: await B(p,"Download").click()
            f=await dl.value; assert await f.failure() is None; await p.keyboard.press("Escape"); await closed(p)
        await B(p,"Replay").click(); await shot("15-replay"); await B(p,"Back to live board").click()
        n=await p.locator("[data-object-id]").count(); url=p.url
        await p.get_by_role("link",name="Back",exact=True).click(); await expect(p.get_by_text("Continue your last board")).to_be_visible(); await shot("16-start-with-boards"); await p.get_by_role("link",name="Find another board").click(); await p.get_by_role("searchbox",name="Find a board").fill("zzz"); await expect(p.get_by_text("No board matches")).to_be_visible(); await p.get_by_role("searchbox").fill("tickets"); await expect(p.get_by_role("list").get_by_role("link")).to_have_count(1); await shot("17-find"); await p.get_by_role("list").get_by_role("link").click(); await expect(p).to_have_url(url); await expect(p.locator("[data-object-id]")).to_have_count(n); print(w,"save, find, reopen ok",n)
        await p.goto(url.replace("/board/","/lesson/")+"/recap"); await expect(p.get_by_role("link",name="Try another")).to_be_visible(); await shot("18-recap"); await p.get_by_role("link",name="Try another").click(); await p.get_by_role("textbox",name="Your answer").fill("5"); await B(p,"Check answer").click(); await expect(p.locator("[data-status=verified]")).to_be_visible(); await shot("19-review"); await p.goto(U+"/pricing"); await expect(p.get_by_text("Price not set").first).to_be_visible(); await shot("20-pricing")
        print(w,"journey ok; non-GET:",bad)
    except Exception:
        print("FAILED",w,p.url); print((await p.locator("body").aria_snapshot())[:1500]); await p.screenshot(path=str(S/"failure.png")); raise
    await c.close()
async def keyboard(b,w,h):
    c=await b.new_context(viewport={"width":w,"height":h}); p=await c.new_page(); p.set_default_timeout(12000)
    async def foc(): return await p.evaluate("()=>{const e=document.activeElement;return e===document.body?'BODY':(e.getAttribute('aria-label')||e.labels?.[0]?.textContent||e.textContent||e.id||e.tagName).trim().slice(0,60)}")
    async def tab(name,limit=60,back=False):
        for _ in range(limit):
            await p.keyboard.press("Shift+Tab" if back else "Tab")
            if re.search(name,await foc()): return
        raise AssertionError(f"could not tab to {name}, at {await foc()}")
    async def kept(where):
        # A closing panel hands focus back only after its animation, so look at where focus settles.
        await p.wait_for_timeout(900); f=await foc(); print("  focus after",where,"->",f); assert f!="BODY",where
    try:
        await p.goto(U); await ready(p); await p.locator("body").press("Tab"); await tab("Try an example|Use this question"); await p.keyboard.press("Enter"); await tab("Start lesson",back=False) ; await p.keyboard.press("Enter"); await expect(p.get_by_text("On this device")).to_be_visible(); 
        await tab("^Whiteboard$"); await p.keyboard.press("p"); await p.keyboard.press("Space"); [await p.keyboard.press("ArrowRight") for _ in range(6)]; await p.keyboard.press("Space"); await expect(p.locator("[data-kind=stroke][data-author=learner]")).to_have_count(1)
        if w<1024: await tab("^Lesson$"); await p.keyboard.press("Enter"); await expect(p.get_by_role("dialog")).to_be_visible()
        await tab("^Your next step$"); await p.keyboard.type("2x + 3 = 14"); await p.keyboard.press("Enter"); await kept("check"); await expect(badge(p,"2x + 3 = 14")).to_contain_text("Needs correction"); await expect(B(p,"Stop")).to_be_visible(); await p.wait_for_timeout(400); await p.keyboard.press("Escape"); await expect(B(p,"Stop")).to_have_count(0); await p.wait_for_timeout(4000); await expect(p.locator("[data-kind=annotation][data-author=tutor]")).to_have_count(0); await kept("stop")
        await tab("Step detail for",80); await p.keyboard.press("Enter"); await expect(p.get_by_role("dialog",name="Step detail")).to_be_visible(); await p.keyboard.press("Escape"); await kept("step detail")
        if w<1024: await tab("^Lesson$"); await p.keyboard.press("Enter"); await expect(p.get_by_role("dialog")).to_be_visible()
        await tab("x \\+ 3 = 7"); await p.keyboard.press("Enter"); await kept("sample"); await p.keyboard.press("Enter"); await expect(badge(p,"x + 3 = 7")).to_contain_text("Verified (demo)"); await kept("check 2")
        await tab("^Replay$",80); await p.keyboard.press("Enter"); await kept("replay"); await tab("Replay position|slider",5) if not await p.get_by_role("slider").evaluate("e=>e===document.activeElement") else None; await p.keyboard.press("Home"); await expect(p.locator("[data-object-id]")).to_have_count(0); await tab("Back to live"); await p.keyboard.press("Enter"); await kept("back to live")
        await tab("^Help$",80,back=True); await p.keyboard.press("Enter"); await p.keyboard.press("Enter"); await expect(p.get_by_role("dialog",name="Keyboard shortcuts")).to_be_visible(); await p.keyboard.press("Escape"); await kept("help")
        await tab("^Export$"); await p.keyboard.press("Enter"); await p.keyboard.press("ArrowDown"); await p.keyboard.press("Enter"); await expect(p.get_by_role("dialog",name="Export preview")).to_be_visible(); await p.keyboard.press("Escape"); await kept("export")
        await tab("^Back$",80,back=True); await p.keyboard.press("Enter"); await expect(p.get_by_text("Continue your last board")).to_be_visible(); await tab("Find another board",80); await p.keyboard.press("Enter"); await expect(p.get_by_role("heading",name="Your boards")).to_be_visible(); await tab("Find a board"); await p.keyboard.type("tick"); await tab("Two tickets"); await p.keyboard.press("Enter"); await expect(badge(p,"x + 3 = 7")).to_contain_text("Verified (demo)"); print(w,"keyboard journey ok")
    except Exception:
        print("FAILED kb",w,p.url,await foc()); print((await p.locator("body").aria_snapshot())[:1200]); await p.screenshot(path=str(S/"failure.png")); raise
    await c.close()
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(headless=True); rc=0
    for w,h in((390,844),(768,1024),(1440,900)):
        for f in(journey,keyboard):
            try: await f(b,w,h)
            except Exception as e: rc=1; print(type(e).__name__,str(e)[:350]); import traceback; print([x.lineno for x in traceback.extract_tb(e.__traceback__) if 'audit' in x.filename], [x.line[:0] for x in traceback.extract_tb(e.__traceback__)][:0])
    await b.close()
    sys.exit(rc)
asyncio.run(main())
