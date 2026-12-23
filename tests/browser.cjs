// Node 22+. CHROME_PATH overrides the browser. CAPTURE_DIR enables PNGs.
const fs = require('node:fs');
const {join} = require('node:path');
const {tmpdir} = require('node:os');
const {pathToFileURL} = require('node:url');
const {spawn} = require('node:child_process');
const {setTimeout: wait} = require('node:timers/promises');
const assert = require('node:assert/strict');

async function main() {
  const chrome = process.env.CHROME_PATH || [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'
  ].find(p => fs.existsSync(p)) || 'google-chrome';
  const dir = process.env.CAPTURE_DIR;
  if (dir) fs.mkdirSync(dir, {recursive:true});
  const profile = fs.mkdtempSync(join(tmpdir(), 'kalahan-test-'));
  const child = spawn(chrome, ['--headless=new', '--no-first-run', '--disable-sync',
    '--disable-background-networking', '--mute-audio', '--remote-debugging-port=0',
    '--user-data-dir=' + profile, 'about:blank'], {stdio:['ignore','ignore','pipe']});
  let log = '', ws, seq = 0, audio = false;
  const errors = [], calls = new Map();
  child.stderr.on('data', s => { log = (log + s).slice(-2000); });
  child.on('error', e => errors.push(e.message));
  const stopped = new Promise(resolve => child.once('close', resolve));
  async function until(label, check) {
    const limit = Date.now()+15000;
    while (Date.now() < limit) {
      if (errors.length) throw Error(errors.join('\n'));
      if (child.exitCode !== null || child.signalCode) throw Error('Chrome exited: '+log);
      const value = await check();
      if (value) return value;
      await wait(60);
    }
    throw Error('Timed out waiting for '+label);
  }
  try {
    const portFile = join(profile, 'DevToolsActivePort');
    const port = await until('Chrome', () => fs.existsSync(portFile) &&
      Number(fs.readFileSync(portFile, 'utf8').split('\n')[0]));
    const page = await until('new tab', async () => {
      const tabs = await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
      return tabs.find(t => t.type==='page');
    });
    ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((resolve,reject) => {ws.onopen=resolve; ws.onerror=reject;});
    ws.onmessage = event => {
      const {id,result,error,method,params:p} = JSON.parse(event.data);
      if (id) { calls.get(id)?.(error,result); calls.delete(id); return; }
      if (method==='Runtime.exceptionThrown') errors.push(p.exceptionDetails.exception?.description || p.exceptionDetails.text);
      if (method==='Runtime.consoleAPICalled' && p.type==='error') errors.push(p.args.map(a=>a.value||a.description).join(' '));
      if (method==='Network.loadingFailed' && !p.canceled) errors.push(p.type+' '+p.errorText);
      if (method?.startsWith('WebAudio.context') && p.context?.contextState==='running') audio=true;
    };
    const send = (method,params={}) => new Promise((resolve,reject) => {
      const id = ++seq;
      const alarm = setTimeout(()=>reject(Error('CDP timeout: '+method)),15000);
      calls.set(id,(error,result)=>{clearTimeout(alarm);error?reject(Error(error.message)):resolve(result);});
      ws.send(JSON.stringify({id,method,params}));
    });
    async function read(expression) {
      const r = await send('Runtime.evaluate',{expression,returnByValue:true});
      if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    }
    const button = name => until(name+' button',()=>read(`(() => {
      const b=document.querySelector('button[data-action="${name}"]');
      const r=b?.getBoundingClientRect();
      if (b && !b.disabled && r.width && r.height && getComputedStyle(b).visibility==='visible')
        return {x:r.x+r.width/2, y:r.y+r.height/2};
    })()`));
    const key = (code,key,windowsVirtualKeyCode,down=true) =>
      send('Input.dispatchKeyEvent',{type:down?'keyDown':'keyUp',code,key,windowsVirtualKeyCode});
    async function press(code,number){
      await key(code,code,number);
      await key(code,code,number,false);
    }
    const label = name => read(`document.querySelector('[data-action="${name}"]')?.getAttribute('aria-label')`);
    async function checkSound(){
      assert.equal(await label('sound'),'Sound off');
      await tapButton('sound');
      assert.equal(await label('sound'),'Sound on');
      await tapButton('sound');
      assert.equal(await label('sound'),'Sound off');
    }
    async function capture(name) {
      if (!dir) return;
      const {data} = await send('Page.captureScreenshot',{format:'png'});
      fs.writeFileSync(join(dir,name+'.png'),Buffer.from(data,'base64'));
    }

    for (const domain of ['Page','Runtime','Network','WebAudio']) await send(domain+'.enable');
    await send('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});
    let target=join(__dirname,'..','index.html');
    if(process.env.PORTABLE){
      // Reproduce a download renamed by the browser, isolated from the source tree.
      const isolated=fs.mkdtempSync(join(profile,'offline game '));
      target=join(isolated,'Hero-on-Demand-01 (1).html');
      fs.copyFileSync(join(__dirname,'..','dist','Hero-on-Demand-01.html'),target);
      assert.deepEqual(fs.readdirSync(isolated),['Hero-on-Demand-01 (1).html']);
      await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
      await send('Page.addScriptToEvaluateOnNewDocument',{source:
        'HTMLImageElement.prototype.decode=undefined; Array.prototype.at=undefined; Element.prototype.replaceChildren=undefined;'});
    }
    await send('Page.navigate',{url:pathToFileURL(target).href});
    const start = await button('start');
    assert.ok(await read("['world','ui'].every(id=>document.getElementById(id)?.width>0)"));
    if(process.env.PORTABLE){
      assert.equal(await read('performance.getEntriesByType("resource").filter(e=>/^(file|https?):/.test(e.name)).length'),0);
      console.log('Standalone HTML reached Start Game offline in an empty folder');
    }
    await capture('title');
    await press('Tab',9);
    const focused = () => read('document.querySelector("button:focus-visible")?.dataset.action');
    assert.equal(await focused(),'start');
    await press('ArrowRight',39);
    await until('Arcade Mode label',async()=> (await label('mode')).includes('Arcade Mode'));
    await capture('arcade');
    await press('ArrowDown',40);
    assert.equal(await focused(),'mode');
    await press('ArrowLeft',37);
    await until('Casual label',async()=> (await label('mode')).includes('CASUAL'));
    await press('ArrowDown',40);
    assert.equal(await focused(),'help');
    await press('ArrowRight',39);
    assert.equal(await focused(),'lang');
    await press('ArrowRight',39);
    assert.equal(await focused(),'sound');
    await press('ArrowLeft',37);
    assert.equal(await focused(),'lang');
    assert.match(await label('mode'),/CASUAL/);
    await wait(200); // The title ignores confirmation during its first 160 ms.
    await press('Enter',13);
    await until('keyboard language change',async()=> (await label('lang'))==='EN');
    assert.equal(await focused(),'lang');
    await tapButton('lang');
    assert.equal(await label('lang'),'繁中');
    assert.ok(!await focused(),'pointer should not leave a keyboard ring');
    await checkSound();
    for (const type of ['mousePressed','mouseReleased'])
      await send('Input.dispatchMouseEvent',{type,...start,button:'left',clickCount:1});
    await button('skip');
    await wait(350);
    await capture('story');
    async function tapButton(name){
      const pos=await button(name);
      for(const type of ['mousePressed','mouseReleased']) await send('Input.dispatchMouseEvent',{type,...pos,button:'left',clickCount:1});
      await wait(140);
    }
    for(let i=0;i<6;i++) await tapButton('next');
    await wait(3700);
    await button('next');
    await capture('priest');
    await key('Escape','Escape',27); await key('Escape','Escape',27,false);
    await button('pause');
    await until('running Web Audio context',()=>audio);
    await wait(300);
    await capture('gameplay');
    await checkSound();
    // Read only the normal simulation's results. All input arrives as key events.
    await read(`(() => {
      const tick=Run.prototype.step, qa=window.__qa={};
      Run.prototype.step=function(...args){
        const p=this.hero;
        qa.start ??= p.x;
        qa.floor ??= p.y;
        const result=tick.apply(this,args);
        qa.dx=p.x-qa.start;
        qa.ground=p.ground;
        qa.rise=Math.max(qa.rise||0,qa.floor-p.y);
        qa.ready=!this.disc && p.wait<=0;
        if(this.disc?.up) qa.aimed=true;
        else if(this.disc) qa.fired=true;
        if(!p.ground && p.vy < -500) qa.jumped=true;
        return result;
      };
    })()`);
    for (const binding of [['KeyW','w',87],['ArrowUp','ArrowUp',38]]) {
      await key(...binding);
      await key('KeyX','x',88);
      await until(binding[0]+' overhead throw',()=>read('__qa.aimed'));
      await key('KeyX','x',88,false);
      await key(...binding,false);
      await until('disc return',()=>read('__qa.ready'));
      assert.ok(await read('__qa.ground && !__qa.jumped && __qa.rise===0 && __qa.dx===0'));
      await read('__qa.aimed=false');
    }
    for (const binding of [['KeyZ','z',90],['KeyK','k',75]]) {
      await key(...binding);
      await until(binding[0]+' jump and landing',()=>read('__qa.jumped && __qa.ground'));
      await key(...binding,false);
      assert.ok(await read('__qa.rise>200'),binding[0]+' should give a full held jump');
      await read('__qa.jumped=false; __qa.rise=0');
    }
    console.log('W and ArrowUp aimed from the ground. Z and K completed full-height jumps.');
    await key('KeyD','d',68); await key('KeyX','x',88);
    await until('run and throw',()=>read('__qa.dx>280 && __qa.fired'));
    await key('Space',' ',32);
    await until('jump',()=>read('__qa.jumped'));
    await wait(260);
    await capture('jump');
    await key('Space',' ',32,false); await key('KeyD','d',68,false); await key('KeyX','x',88,false);
    await button('pause');
    await key('Escape','Escape',27); await key('Escape','Escape',27,false);
    await button('resume');
    await checkSound();
    // Exercise browsers that omit Fullscreen, even on a desktop test runner.
    for(const available of [true,false]){
      await read(`Object.defineProperty(document,'fullscreenEnabled',{value:${available},configurable:true}); true`);
      await until('pause toolbar layout',()=>read(`!!document.querySelector('[data-action="full"]')===${available}`));
      const left=await button('lang'),right=await button(available?'full':'sound');
      const center=await read(`(() => {
        const box=id=>document.querySelector('[data-action="'+id+'"]').getBoundingClientRect();
        return (box('lang').left+box('${available?'full':'sound'}').right)/2;
      })()`);
      assert.equal(left.y,right.y);
      assert.ok(Math.abs(center-640)<1,'center the visible pause controls');
    }
    await capture('pause-no-fullscreen');
    await read('delete document.fullscreenEnabled');
    await until('restore fullscreen support',()=>read(`!!document.querySelector('[data-action="full"]')===!!document.fullscreenEnabled`));
    await tapButton('lang');
    assert.equal(await read('document.documentElement.lang'),'zh-Hant');
    assert.ok(!await focused());
    assert.equal(await label('sound'),'關閉聲音');
    await tapButton('help');
    assert.ok(await read(`document.fonts.check('650 24px KalahanTC','繁中')`));
    await capture('help');
    await tapButton('back');
    await tapButton('quit');
    await tapButton('menu');
    await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
    await send('Emulation.setDeviceMetricsOverride',{width:844,height:390,deviceScaleFactor:1,mobile:true});
    await send('Page.reload');
    await button('start');
    await tapButton('start');
    await tapButton('skip');
    await button('pause');
    await until('phone pad',()=>read("document.querySelector('#attack').getBoundingClientRect().width>20"));
    const positions=await read(`['right','attack'].map((key,id)=>{
       const r=document.querySelector('[data-key="'+key+'"]').getBoundingClientRect();
       return {x:r.x+r.width/2,y:r.y+r.height/2,id:id+1};
    })`);
    await read(`(() => {
      const tick=Run.prototype.step, qa=window.__qa={};
      Run.prototype.step=function(...args){
        const result=tick.apply(this,args);
        if(this.disc)qa.threw=true;
        qa.moved=this.hero.x>420;
        return result;
      };
    })()`);
    await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:positions});
    await until('touch input',()=>read('__qa.moved && __qa.threw'));
    await capture('phone');
    await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    assert.deepEqual(errors,[]);
    console.log('OK: title, story, keyboard, Web Audio, pause, language, help, touch play');
  } finally {
    ws?.close();
    child.kill();
    await stopped;
    fs.rmSync(profile,{recursive:true,force:true,maxRetries:3});
  }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
