"""Plays through the whole app in Chromium. Usage: python3 tests/ui_test.py [screenshot_dir]"""
import sys, json, pathlib
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = (ROOT / 'app/src/main/assets/www/index.html').as_uri()
OUT = sys.argv[1] if len(sys.argv) > 1 else None
MOCK = """window.__said=[];window.__rec=new Set();window.Native={load:()=>sessionStorage.k||'',save:s=>{sessionStorage.k=s},hasVoice:()=>true,speak:t=>__said.push(t),
openVoiceSettings(){},hasRecording:i=>__rec.has(i),deleteRecording(){},record:i=>{window.__cur=i;setTimeout(()=>onNative('recording',i),10)},stopRecording:()=>{__rec.add(__cur);setTimeout(()=>onNative('recorded',__cur),10)},
play:i=>setTimeout(()=>onNative('playing',i),10),stop(){}};"""
errs = []
with sync_playwright() as p:
    b = p.chromium.launch()
    def new(w=390, h=800):
        pg = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1.5).new_page()
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.add_init_script(MOCK); pg.goto(URL); return pg
    def shot(pg, n):
        if OUT: pg.wait_for_timeout(800); pg.screenshot(path=f'{OUT}/{n}.png')
    def act(pg, a, x=None): pg.locator(f'[data-act={a}]' + (f'[data-x="{x}"]' if x is not None else '')).first.click()
    def fits(pg, n):
        r = pg.evaluate("""()=>{const o=[];if(document.documentElement.scrollWidth>innerWidth)o.push('page wide');
          document.querySelectorAll('.stage,.path,.opts,.bar').forEach(e=>{if(e.scrollHeight>e.clientHeight+3&&!e.matches('.path'))o.push(e.className+' overflow '+e.scrollHeight+'>'+e.clientHeight)});
          document.querySelectorAll('button').forEach(e=>{const r=e.getBoundingClientRect();if(r.width&&(r.width<44||r.height<44))o.push('small '+e.dataset.act+r.width+'x'+r.height);if(r.left<-1||r.right>innerWidth+1)if(!e.closest('.chips'))o.push('off '+e.dataset.act)});return o}""")
        if r: errs.append(f'{n}: {r}')
    def gate(pg):
        t = pg.locator('#sheet p').inner_text(); d = str.maketrans('٠١٢٣٤٥٦٧٨٩', '0123456789')
        a, c = [int(x) for x in t.translate(d).replace('=', '').split('×')]
        for ch in str(a * c): act(pg, 'd', ch)
        pg.locator('#sheet [data-act=ok]').click()
    def onboard(pg, band, name='يوسف'):
        act(pg, 'age', band); pg.fill('#nm', name); act(pg, 'start')
    state = lambda pg: json.loads(pg.evaluate('sessionStorage.k'))

    pg = new(); shot(pg, '01-welcome'); fits(pg, 'welcome'); onboard(pg, 1); shot(pg, '02-home-baby'); fits(pg, 'home1')
    for i in range(3):
        act(pg, 'step', i); fits(pg, f'step{i}'); shot(pg, f'03-card{i}'); act(pg, 'ok'); fits(pg, 'done')
        if i == 0: shot(pg, '04-done')
        act(pg, 'ret')
    assert state(pg)['doneSteps'] == [0, 1, 2]; shot(pg, '05-home-done')
    act(pg, 'tab', 'mind'); shot(pg, '06-mind-baby'); fits(pg, 'mind1'); act(pg, 'f', 'memory'); act(pg, 'tab', 'faith'); shot(pg, '07-faith-baby'); fits(pg, 'faith1')
    act(pg, 'surah', 112); shot(pg, '08-surah'); fits(pg, 'surah'); act(pg, 'rec'); pg.wait_for_selector('[data-act=recstop]'); act(pg, 'recstop'); pg.wait_for_selector('[data-act=vplay]'); act(pg, 'vplay'); pg.wait_for_selector('[data-act=vstop]'); shot(pg, '09-surah-play'); act(pg, 'vstop')
    said = pg.evaluate('__said'); assert not any('ٱ' in s for s in said), 'Quran must never be sent to the speech engine'
    act(pg, 'ok'); act(pg, 'ret'); act(pg, 'dua', 'sleep'); shot(pg, '10-dua'); fits(pg, 'dua'); act(pg, 'back')
    pg.evaluate("onNativeBack()"); act(pg, 'tab', 'home'); act(pg, 'parent'); shot(pg, '11-gate'); act(pg, 'd', 1); pg.locator('#sheet [data-act=ok]').click(); assert not pg.locator('.par').count()
    act(pg, 'parent'); gate(pg); shot(pg, '12-parent'); fits(pg, 'parent')

    # switch age, then play every game at the lowest and highest level, on a normal and a small phone
    act(pg, 'band', 3); pg.fill('#nm2', 'سارة'); act(pg, 'back'); assert state(pg)['band'] == 3 and state(pg)['name'] == 'سارة'
    for size in ((390, 800), (360, 600)):
        for band in (2, 3, 5):
            pg = new(*size); onboard(pg, band); shot(pg, f'20-home-{band}-{size[0]}'); fits(pg, f'home{band}{size}')
            games = {2: ['words', 'shadow'], 3: ['words', 'shadow', 'odd', 'missing', 'feelings', 'count', 'memory', 'sort', 'go'], 5: ['words', 'shadow', 'odd', 'missing', 'feelings', 'count', 'pattern', 'memory', 'sort']}[band]
            act(pg, 'tab', 'mind'); shot(pg, f'21-mind-{band}-{size[0]}')
            for level in (1, 3, 5):
                for g in games:
                    if g == 'go' and level != 5: continue
                    before = state(pg)['drops']['mind']
                    pg.evaluate(f"S.levels['{g}']={{l:{level},up:0,down:0}};S.used=0"); act(pg, 'tab', 'mind'); act(pg, 'game', g)
                    if g == 'memory':
                        fits(pg, f'{g}{level}{band}{size}'); shot(pg, f'22-{g}-{band}-{level}-{size[0]}')
                        for w in dict.fromkeys(pg.eval_on_selector_all('.mc', 'e=>e.map(x=>x.dataset.w)')):
                            for e in pg.locator(f'.mc[data-w="{w}"]').all(): e.click()
                    elif g == 'go':
                        shot(pg, f'22-go-{size[0]}'); fits(pg, 'go')
                        while not pg.locator('.done').count():
                            if pg.locator('#go[data-k=star] .ic').count() and not pg.locator('#go.yes').count(): pg.locator('#go').dispatch_event('click')
                            pg.wait_for_timeout(120)
                    else:
                        for r in range(5):
                            ok = pg.locator('[data-ok="1"]:not(.yes)').first; ok.wait_for(timeout=9000)
                            pg.wait_for_function("document.querySelectorAll('.prog i.on').length==%d" % r)
                            if r == 0:
                                fits(pg, f'{g}{level}{band}{size}')
                                if level != 3: shot(pg, f'22-{g}-{band}-{level}-{size[0]}')
                                pg.locator('[data-ok="0"]').first.click(); pg.wait_for_timeout(60)
                            ok.click()
                            pg.wait_for_function("n=>document.querySelector('.done')||document.querySelectorAll('.prog i.on').length>n", arg=r, timeout=9000)
                    pg.wait_for_selector('.done', timeout=9000); fits(pg, f'done {g}'); act(pg, 'ret'); assert state(pg)['drops']['mind'] == before + 1, g
            if band >= 3:
                act(pg, 'tab', 'faith'); shot(pg, f'23-faith-{band}-{size[0]}'); fits(pg, f'faith{band}')
                for sid in ['whale', 'ant', 'hoopoe', 'bee', 'elephant', 'camel']:
                    act(pg, 'story', sid)
                    if sid == 'ant': shot(pg, f'24-story-{size[0]}')
                    for _ in range(4): fits(pg, 'story ' + sid + str(size)); act(pg, 'n')
                    act(pg, 'ret')
                act(pg, 'mission', 'share'); shot(pg, f'25-mission-{size[0]}'); act(pg, 'ok'); gate(pg); act(pg, 'ret')
            if band == 5:
                for k, n in (('wudu', 6), ('pillars', 5)):
                    act(pg, k)
                    for _ in range(n): fits(pg, k + str(size)); act(pg, 'n')
                    shot(pg, f'26-{k}-{size[0]}'); fits(pg, k + ' order' + str(size))
                    for i in range(n): pg.locator(f'.orow[data-n="{i}"]').click()
                    pg.wait_for_selector('.done'); act(pg, 'ret')
            act(pg, 'tab', 'garden'); shot(pg, f'27-garden-{band}-{size[0]}'); fits(pg, 'garden')
            pg.evaluate('S.used=99999'); act(pg, 'tab', 'home'); shot(pg, f'28-rest-{size[0]}'); fits(pg, 'rest'); pg.evaluate('onNativeBack()'); assert pg.locator('[data-act=more]').count()
            act(pg, 'more'); pg.evaluate('onNativeBack()')
            pg.reload(); assert pg.locator('[data-act=more]').count(), 'limit must survive a restart'
            pg.evaluate("S.day='2020-01-01';onNativeResume()"); assert state(pg)['doneSteps'] == [] and pg.locator('.path').count()
    b.close()
if errs: print('\n'.join(dict.fromkeys(errs))); sys.exit(1)
print('ui ok')
