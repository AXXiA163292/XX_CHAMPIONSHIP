from playwright.sync_api import sync_playwright
import io,json,wave
buf=io.BytesIO()
with wave.open(buf,'wb') as sound:
 sound.setparams((1,2,8000,0,'NONE',''))
 sound.writeframes(bytes(16000*60))

from urllib.parse import urlparse,parse_qs
data=json.load(open('fixtures.json'))
from pathlib import Path
def route(r):
 u=urlparse(r.request.url)
 if r.request.resource_type=='media':return r.fulfill(body=buf.getvalue(),content_type='audio/wav')
 if u.path=='/' and u.hostname=='test.local':return r.fulfill(path='site.html',content_type='text/html')
 if u.path.startswith('/api/preview/v1/'):return r.fulfill(path=u.path.split('/')[-1]+'.json',content_type='application/json')
 if u.path=='/api/songs':
  p=parse_qs(u.query)
  if 'chart' in p and p.get('row')==[str(data['official'][1]['row'])] and p['kind']==['official']:return r.fulfill(body=Path('beam.bin').read_bytes())
  if 'chart' in p:return r.fulfill(body=Path(p['kind'][0]+'.bin').read_bytes())
  return r.fulfill(json=data[p['kind'][0]+p.get('row',[''])[0]])
 if u.hostname=='cdn.untitledcharts.com' and r.request.resource_type=='fetch':return r.fulfill(body=Path('custom.bin').read_bytes(),headers={'Access-Control-Allow-Origin':'*'})
 if u.path.endswith('.svg') and Path('official.svg').exists():return r.fulfill(path='official.svg',content_type='image/svg+xml')
 if u.hostname=='asset3.pjsekai.moe':return r.fulfill(body=Path('official.bin').read_bytes(),headers={'Access-Control-Allow-Origin':'*'})
 if u.hostname=='test.local':return r.fulfill(json=dict(posts=[],rooms=[],settings={},editions=[],seasons=[]))
 return r.abort()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
 page=b.new_page(viewport={'width':360,'height':800})
 page.set_default_timeout(6000);page.route('**/*',route);errs=[]
 page.on('console',lambda msg:print(msg.text[:120]) if msg.type=='warning' else None)
 page.on('pageerror',lambda e: (print('ERROR',e),errs.append(e)))
 page.add_init_script("""window.decoded=0;window.bitmaps=0
 const decode=OfflineAudioContext.prototype.decodeAudioData
 OfflineAudioContext.prototype.decodeAudioData=async function(...args){const result=await decode.apply(this,args);window.decoded++;return result}
 const bitmap=window.createImageBitmap
 window.createImageBitmap=async (...args)=>{const result=await bitmap(...args);window.bitmaps++;return result}
 """)
 page.goto('https://test.local/#songs');p=page.locator
 p('.sb-card').first.wait_for()
 assert [x.get_attribute('data-page') for x in p('.bottom-tab').all()]==['home','songs','championship','ranked','settings']
 def widths():
  for w in [320,360,412,1120]:
   page.set_viewport_size(dict(width=w,height=800))
   assert page.evaluate('document.documentElement.scrollWidth')<=w,w
  page.set_viewport_size(dict(width=360,height=800))
 widths()
 page.screenshot(path='list.png')
 assert 'GIMMICK' not in p('#sbDiff').inner_text()
 p('#sbQuery').fill('zzzz');p('.sb-empty button').click()
 p('#sbFilter').click();p('#sbMin').fill('29');assert p('.sb-card').count()==1
 p('#sbReset').click();p('#sbFilter').click()
 p('#sbQuery').fill('Tell');p('.sb-card').click()
 assert p('#sbDetail button[data-d]').first.get_attribute('data-d')=='ap'
 p('#sbDetail button[data-d=ms]').click()
 if Path('official.bin').exists():
  p('canvas').wait_for();widths();print('official interactive chart passed')
 page.evaluate('''() => {const a=document.querySelector('.sb-view input'); a.value=10;a.dispatchEvent(new Event('input'))}''')
 assert page.evaluate('decoded===8&&bitmaps===2')
 p('[aria-label="3D preview"]').click()
 assert p('[aria-label="3D preview"]').get_attribute('aria-pressed')=='true'
 point=page.evaluate("document.querySelector('canvas').targets.find(([x,y])=>y>55 && y<350)")
 assert point
 page.locator('canvas').click(position={'x':point[0],'y':point[1]})
 assert 'Combo' in p('.sb-view output').first.inner_text()
 print('Note inspection passed')
 page.screenshot(path='chart.png')
 p('#sbDetail button[data-d=ap]').click();assert 'APPEND adjusted' in p('#sbDetail').inner_text()
 assert p('#sbDetail details').count()==0;assert p('.sb-lyrics tr').count()>2
 p('[data-page=settings]').click()
 page.get_by_label('Note SFX').select_option('2')
 page.get_by_label('Note skin').select_option('2')
 p('[data-page=songs]').click()
 p('[data-kind=custom]').click()
 p('#sbQuery').fill('Reblossia');p('.sb-card').click()
 p('canvas').wait_for();widths();print('interactive chart passed')
 assert page.evaluate('decoded===16&&bitmaps===3')
 assert p('[aria-label="3D preview"]').get_attribute('aria-pressed')=='true'
 with page.expect_download() as download:
  p('#sbDetail button').filter(has_text='Preview png').click()
 assert download.value.path().read_bytes()[:4]==bytes([137,80,78,71])
 print('Custom PNG passed')
 p('.sb-view button').filter(has_text='Mirror').click()
 p('.sb-view button').filter(has_text='Play').click()
 page.wait_for_function("parseFloat(document.querySelector('.sb-view input').value)>0")
 assert p('#sbDetail summary').all_text_contents()==['Description']
 page.evaluate("window.pauses=0;document.querySelector('audio').addEventListener('pause',()=>window.pauses++)")
 p('#sbDetail button').filter(has_text='Full chart').click()
 page.wait_for_function('document.querySelector(".sb-sheet canvas")?.width>1 && document.querySelectorAll(".sb-sheet canvas").length>1')
 assert p('#sbDetail button').filter(has_text='Full chart').get_attribute('aria-pressed')=='true'
 page.wait_for_function("document.querySelector('audio').currentTime>.3 && document.querySelector('.sb-sheet canvas+div+div')?.style.top")
 assert p('#sbDetail button').filter(has_text='Audio').count()==0
 p('#sbDetail button').filter(has_text='Chart preview').click()
 page.wait_for_function("document.querySelector('.sb-view input')?.value>0.4")
 assert page.evaluate("window.pauses===0&&!document.querySelector('audio').paused")
 assert p('#sbDetail button').filter(has_text='Chart preview').get_attribute('aria-pressed')=='true'
 print('Full chart and audio passed')
 p('[data-page=settings]').click();assert page.get_by_label('Note skin').input_value()=='2'
 p('[data-page=home]').click();assert p('#homePage').is_visible()
 assert not errs
 print('passed')
