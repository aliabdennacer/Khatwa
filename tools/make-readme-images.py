"""Draws the README banner and screenshots from the real app. Usage: python3 tools/make-readme-images.py (needs Playwright)"""
import pathlib
from playwright.sync_api import sync_playwright
R = pathlib.Path(__file__).resolve().parent.parent
W = R / 'app/src/main/assets/www'; OUT = R / 'docs/images'
MOCK = "window.Native={load:()=>'',save(){},hasVoice:()=>true,speak(){},openVoiceSettings(){},hasRecording:i=>i=='q112',deleteRecording(){},record(){},stopRecording(){},play(){},stop(){}}"
FRAME = "html,body{background:transparent!important}#app{border-radius:44px;overflow:hidden;background:var(--sky)}"
SHOTS = [('path', 3, "S.drops={faith:9,mind:15};S.steps=[{k:'story',id:'whale'},{k:'game',id:'words'},{k:'game',id:'memory'}];S.doneSteps=[0];go('home')"),
  ('card', 1, "cardScreen(MIND_CARDS.find(c=>c.id=='m08'),'mind')"), ('surah', 1, "surahScreen(112)"),
  ('story', 3, "storyScreen('whale')"), ('game', 3, "S.levels.shadow={l:3,up:0,down:0};startGame('shadow')"),
  ('garden', 3, "S.drops={faith:9,mind:15};go('garden')")]
with sync_playwright() as p:
    b = p.chromium.launch()
    def app(band):
        g = b.new_context(viewport={'width': 390, 'height': 800}, device_scale_factor=2).new_page()
        g.add_init_script(MOCK); g.goto((W / 'index.html').as_uri())
        g.click(f'[data-act=age][data-x="{band}"]'); g.click('[data-act=start]'); return g
    for name, band, js in SHOTS:
        g = app(band); g.add_style_tag(content=FRAME); g.evaluate(js); g.wait_for_timeout(1000)
        g.screenshot(path=OUT / f'{name}.png', omit_background=True)
    g = app(3); g.set_viewport_size({'width': 1280, 'height': 500})
    svg = g.evaluate("""()=>`<svg viewBox="0 0 1280 500" style="position:absolute;inset:0"><circle cx="1130" cy="92" r="42" fill="#FFD776"/>
      <path d="M0 330Q300 210 640 300T1280 260V500H0z" fill="#A9DB98"/><path d="M0 400Q360 300 760 380T1280 350V500H0z" fill="#8CCB7A"/>
      <path d="M560 520C640 440 800 470 860 420S820 350 930 318" fill="none" stroke="#F3DFAE" stroke-width="46" stroke-linecap="round"/>
      ${tree('faith',4,1050,372,1.5)}${tree('mind',4,1190,440,1.5)}${tree('mind',1,985,455,1.3)}${tree('faith',2,790,352,.95)}
      ${[[640,474],[752,452],[852,418]].map(([x,y])=>`<ellipse cx="${x}" cy="${y+7}" rx="36" ry="15" fill="#D9BE86"/><ellipse cx="${x}" cy="${y}" rx="36" ry="15" fill="#FFF6E0"/>`).join('')}</svg>`""")
    g.evaluate("""s=>{document.body.innerHTML=`<div style="position:fixed;inset:0;background:var(--sky);overflow:hidden">${s}
      <div dir="ltr" style="position:absolute;left:76px;top:52px;width:600px"><div dir="rtl" style="font:800 118px/1.25 Baloo;text-align:left">خُطوة</div>
      <div style="font:800 40px/1.2 'BL';margin-top:4px">Khatwa</div><div style="font:500 27px/1.4 'BL';margin-top:8px">Small steps in faith and thinking,<br>for children up to 6</div></div></div>`}""", svg)
    f = (W / 'fonts/baloo-bhaijaan-2-latin-500-normal.woff2').as_uri()
    g.add_style_tag(content=f"@font-face{{font-family:BL;src:url({f})}}"); g.evaluate("document.fonts.ready"); g.wait_for_timeout(600)
    g.screenshot(path=OUT / 'banner.png')
