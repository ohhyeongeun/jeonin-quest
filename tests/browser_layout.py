from playwright.sync_api import sync_playwright
import sys, os

# Optional standalone browser regression. Run against a local HTTP server or the
# deployed app. Uses only fresh browser contexts and synthetic demo records.
base=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8080/'
proxy={'server':os.environ['ACADEMY_TEST_PROXY']} if os.environ.get('ACADEMY_TEST_PROXY') else None
tabs=['today','quests','habits','reflect','growth','coach','settings']
CHECK="""
() => {
const exceptions=[];
const walker = document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
for(let n=walker.nextNode();n;n=walker.nextNode()){
if (!n.textContent.trim()||!n.parentElement||n.parentElement.closest('script,style,noscript,.sr-only,[hidden],dialog:not([open])')) continue;
const range=document.createRange();range.selectNodeContents(n);
for(const r of range.getClientRects()){
 if(!r.width||!r.height)continue;
 // hidden summary children and offscreen skip link excluded.
 if(n.parentElement.closest('.skip'))continue;
 if(r.left< -1||r.right>innerWidth+1)exceptions.push({text:n.textContent.slice(0,80),left:r.left,right:r.right,width:innerWidth});
 for(let el=n.parentElement;el && el!==document.body;el=el.parentElement){
  const style=getComputedStyle(el);
  if(style.overflowX==='hidden'||style.overflowX==='clip'){
   const b=el.getBoundingClientRect();
   if(r.left<b.left-1||r.right>b.right+1)exceptions.push({text:n.textContent.slice(0,80),element:el.className,clipped:'x'});
  }
 }
}
}
return exceptions.slice(0,15);
}
"""
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH'),proxy=proxy)
 for w,h in [(1440,1024),(768,900),(390,844),(320,740)]:
  for lang in ['ko-KR','en-US']:
   for theme in ['light','dark']:
    c=b.new_context(viewport={'width':w,'height':h},locale=lang,color_scheme=theme,ignore_https_errors=os.environ.get('ACADEMY_TEST_IGNORE_HTTPS_ERRORS')=='1')
    page=c.new_page(); errors=[]; page.on('pageerror',lambda err:errors.append(str(err)))
    page.goto(base+'#growth');page.wait_for_selector('.radar-layout')
    assert page.locator('html').get_attribute('lang')==lang[:2]
    assert page.locator('.radar-label').count()==6
    assert page.locator('.radar text').count()==0
    def verify_radar():
     assert page.locator('.radar-label').evaluate_all("""els=>els.every(e=>{let r=e.getBoundingClientRect(), b=e.parentElement.getBoundingClientRect();return r.left>=b.left-1 && r.right<=b.right+1 && r.top>=b.top-1 && r.bottom<=b.bottom+1 && e.scrollWidth<=e.clientWidth+1})""")
     assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
     assert page.locator('.radar-layout').get_attribute('aria-label')
    verify_radar()
    # Sample records: exercise labels, progress XP and activity text, preserve real stored data.
    page.locator('#nav [data-tab=settings]').click();page.locator('[data-action=demo]').click();page.locator('#ask-yes').click()
    for tab in tabs:
     page.locator(f'#nav [data-tab={tab}]').click()
     assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(w,lang,theme,tab,'horizontal overflow')
     bad=page.evaluate(CHECK)
     if bad:raise AssertionError((w,lang,theme,tab,bad))
     if tab=='growth':verify_radar()
    assert not errors, errors
    print(w,lang,theme,'empty/demo radar + 7 tabs passed',flush=True)
    c.close()
 b.close()
