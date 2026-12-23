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
    async function capture(name) {
      if (!dir) return;
      const {data} = await send('Page.captureScreenshot',{format:'png'});
      fs.writeFileSync(join(dir,name+'.png'),Buffer.from(data,'base64'));
    }

    for (const domain of ['Page','Runtime','Network','WebAudio']) await send(domain+'.enable');
    await send('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});
    await send('Page.navigate',{url:pathToFileURL(join(__dirname,'..','index.html')).href});
    const start = await button('start');
    assert.ok(await read("['world','ui'].every(id=>document.getElementById(id)?.width>0)"));
    await capture('title');
    for (const type of ['mousePressed','mouseReleased'])
      await send('Input.dispatchMouseEvent',{type,...start,button:'left',clickCount:1});
    await button('skip');
    await wait(350);
    await capture('story');
    await key('Escape','Escape',27); await key('Escape','Escape',27,false);
    await button('pause');
    await until('running Web Audio context',()=>audio);
    await wait(300);
    await capture('gameplay');
    // Read only the normal simulation's results. All input arrives as key events.
    await read(`(() => {
      const tick=Run.prototype.step, qa=window.__qa={};
      Run.prototype.step=function(...args){
        const p=this.hero;
        qa.start ??= p.x;
        const result=tick.apply(this,args);
        qa.dx=p.x-qa.start;
        if(this.disc) qa.fired=true;
        if(!p.ground && p.vy < -500) qa.jumped=true;
        return result;
      };
    })()`);
    await key('KeyD','d',68); await key('KeyX','x',88);
    await until('run and throw',()=>read('__qa.dx>280 && __qa.fired'));
    await key('Space',' ',32);
    await until('jump',()=>read('__qa.jumped'));
    await wait(260);
    await capture('jump');
    await key('Space',' ',32,false); await key('KeyD','d',68,false); await key('KeyX','x',88,false);
    await button('pause');
    assert.deepEqual(errors,[]);
    console.log('OK: title, story, keyboard gameplay and Web Audio');
  } finally {
    ws?.close();
    child.kill();
    await stopped;
    fs.rmSync(profile,{recursive:true,force:true,maxRetries:3});
  }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
