import{createRequire}from'node:module';const{chromium}=createRequire('D:/code/next/mylibrary/seren/package.json')('playwright-core')
const out=process.argv[2],scene=process.argv[3],exe='C:/Program Files/Google/Chrome/Application/chrome.exe',U='http://127.0.0.1:4417/?scene='+scene
const b=await chromium.launch({executablePath:exe})
const open=async o=>{const p=await b.newPage(o);p.on('console',m=>m.type()=='error'&&console.log('ERR',m.text()));p.on('pageerror',e=>console.log('ERR',e.message));await p.goto(U);await p.waitForFunction('window.__up');return p}
const p=await open({viewport:{width:1360,height:1010},deviceScaleFactor:2});await p.evaluate(()=>__set(1,1110));await p.waitForTimeout(400);await p.locator('.scene').screenshot({path:out+`/${scene}-2x.png`})
const m=await open({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true});await m.evaluate(()=>__set(1,0));await m.waitForTimeout(300);await m.screenshot({path:out+`/${scene}-phone.png`})
console.log('phone sideways overflow',await m.evaluate(()=>document.documentElement.scrollWidth-innerWidth))
const r=await open({viewport:{width:1360,height:1010},reducedMotion:'reduce'});const g=()=>r.evaluate(()=>document.querySelector('.scene').style.getPropertyValue('--lit')+' '+document.querySelector('.page').style.transform);const g1=await g();await r.waitForTimeout(2500);console.log('reduced motion still:',g1,'|',await g());await r.click('button');console.log('after sleep:',await g(),await r.textContent('button'));await b.close()
