import{createRequire}from'node:module';const{chromium}=createRequire('D:/code/next/mylibrary/seren/package.json')('playwright-core')
const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'}),out=process.argv[2],scene=process.argv[3]
const p=await b.newPage({viewport:{width:1360,height:1010}});p.on('console',m=>console.log(m.type(),m.text()));p.on('pageerror',e=>console.log('ERR',e.message))
await p.goto('http://127.0.0.1:4417/?scene='+scene);await p.waitForFunction('window.__up');
for(const[n,w,y]of[['asleep',0,0],['waking',.36,0],['hero',1,0],['paper',1,1110],['dark',1,1e9]]){await p.evaluate(([w,y])=>__set(w,Math.min(y,document.querySelector('.page').offsetHeight-700)),[w,y]);await p.waitForTimeout(250);await p.locator('.scene').screenshot({path:`${out}/${scene}-${n}.png`})}
await b.close()
