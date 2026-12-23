const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const files={cover:'cover.webp',cast:'cast.webp',sky:'sky.webp',land:'land.webp',k:'k.webp',foes:'foes.webp',end:'end.webp'};
const el=id=>document.getElementById(id);
function bindControls(app){
  const map={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',
    KeyW:'up',KeyA:'left',KeyS:'down',KeyD:'right',Space:'jump',KeyZ:'jump',KeyK:'jump',KeyJ:'attack',KeyX:'attack'};
  const keymap={KeyM:'sound',KeyF:'full',KeyL:'lang'};
  const clear=()=>{app.clearInput();if(app.screen==='run')app.action('pause')};
  window.addEventListener('blur',clear);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clear()});
  window.addEventListener('pagehide',()=>app.record());
  window.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    const id=e.code,name=map[id];
    if(!name&&!keymap[id]&&!['KeyP','Escape','Enter','NumpadEnter'].includes(id))return;
    e.preventDefault();if(e.repeat)return;
    Sound.unlock();
    if(keymap[id])app.action(keymap[id]);
    else if(id==='KeyP'||id==='Escape')app.menu('escape');
    else if(app.screen!=='run')app.menu(['left','right','up','down'].includes(name)?name:'ok');
    else if(name){
      app.held[id]=name;
      app.keys[name]=true;
      if(name==='jump')app.jumpQueued=true;
      if(name==='up')app.upQueued=true;
      if(name==='attack')app.fireQueued=true;
    }
  });
  window.addEventListener('keyup',e=>{
    const name=app.held[e.code];
    if(!name)return;
    delete app.held[e.code];
    if(!Object.values(app.held).includes(name))delete app.keys[name];
  });
  app.touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
  const pad=el('pad'),stick=el('stick'),pointers=new Map();
  window.addEventListener('pointerdown',e=>{
    if(e.pointerType==='touch'){app.touch=true;document.body.classList.add('touch')}
    Sound.unlock();
  },{passive:true});
  function update(){
    const held={};
    for(let values of pointers.values())for(let k of values)held[k]=true;
    if(held.jump&&!app.pointer.jump)app.jumpQueued=true;
    if(held.attack&&!app.pointer.attack)app.fireQueued=true;
    app.pointer=held;
    for(let b of pad.querySelectorAll('button'))b.classList.toggle('pressed',!!held[b.dataset.key]);
  }
  function direction(e){
    const r=stick.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
    const arr=[];
    if(abs(x)>max(.07,abs(y)*.48))arr.push(x<0?'left':'right');
    if(abs(y)>max(.07,abs(x)*.48))arr.push(y<0?'up':'down');
    pointers.set(e.pointerId,arr);update();
  }
  const steering=new Set();
  pad.addEventListener('pointerdown',e=>{
    e.preventDefault();pad.setPointerCapture(e.pointerId);
    if(stick.contains(e.target)){steering.add(e.pointerId);direction(e)}
    else if(e.target.dataset.key){pointers.set(e.pointerId,[e.target.dataset.key]);update()}
  });
  pad.addEventListener('pointermove',e=>{if(steering.has(e.pointerId))direction(e)});
  for(const name of ['pointerup','pointercancel','lostpointercapture'])pad.addEventListener(name,e=>{
    steering.delete(e.pointerId);pointers.delete(e.pointerId);update();
  });
  window.addEventListener('contextmenu',e=>e.preventDefault());
  let old={},found=false;
  return function poll(){
    let device;
    try{device=Array.from(navigator.getGamepads?.()||[]).find(Boolean)}catch{}
    if(!device){app.pad={};if(found)clear();found=false;old={};return}
    found=true;
    const btn=i=>device.buttons[i]?.pressed;
    const controls={left:btn(14)||device.axes[0]<-.45,right:btn(15)||device.axes[0]>.45,
      up:btn(12)||device.axes[1]<-.48,down:btn(13)||device.axes[1]>.48,
      jump:btn(0),attack:btn(2)||btn(1),start:btn(9),back:btn(8)};
    const playing=app.screen==='run';app.pad={};
    for(const [key,on] of Object.entries(controls)){
      if(!on)continue;
      if(playing)app.pad[key]=true;
      if(!old[key]){
        Sound.unlock();
        if(key==='back'||key==='start'&&['pause','run'].includes(app.screen))app.menu('escape');
        else if(!playing)app.menu(['start','jump','attack'].includes(key)?'ok':key);
        else if(key==='jump')app.jumpQueued=true;
        else if(key==='attack')app.fireQueued=true;
      }
    }
    old=controls;
  };
}
// Use image load events so a missing or rejected Image.decode() cannot block startup.
function loadArt(key,url){
  return new Promise((resolve,reject)=>{
    const img=new Image();
    function failed(){
      img.onload=img.onerror=null;
      clearTimeout(timer);
      const guidance=url.startsWith('data:')?
        'Download the complete HTML and open it in Safari, Chrome or Firefox.':
        'Keep the assets folder beside index.html and open the extracted game.';
      reject(new Error('Cannot load '+key+' artwork. '+guidance));
    }
    const timer=setTimeout(failed,30000);
    img.onload=()=>{
      if(!img.naturalWidth)return failed();
      clearTimeout(timer);
      img.onload=img.onerror=null;
      resolve(img);
    };
    img.onerror=failed;
    img.src=url;
  });
}
async function launch(){
  const images={},loading=el('loading');
  try{
    const progress=loading.querySelector('progress');
    if(!progress)return;
    el('hint').textContent='Loading Kalahan…';
    await Promise.all(Object.entries(files).map(async([key,name])=>{
      images[key]=await loadArt(key,name.startsWith('data:')?name:'assets/'+(key==='sky'?'':'compact/')+name);
      progress.value++;
    }));
    const dim=images.dimCast=document.createElement('canvas');
    dim.width=images.cast.width;dim.height=images.cast.height;
    const ink=dim.getContext('2d');
    ink.drawImage(images.cast,0,0);ink.globalCompositeOperation='source-atop';
    ink.fillStyle='#0a07194f';ink.fillRect(0,0,dim.width,dim.height);
    // Menu and game remain usable even when a font is blocked by the browser.
    if(document.fonts && document.fonts.load){
      document.fonts.load('650 24px KalahanTC','繁中').catch(()=>{});
    }
    if(typeof prepareFoes==='function')images.foes=prepareFoes(images.foes);
    const app=new Cabinet(el('world').getContext('2d',{alpha:false}),el('ui').getContext('2d'),images,el('speech'),el('buttons'));
    const poll=bindControls(app);
    let prev=performance.now(),sum=0;
    function frame(now){
      const delta=clamp((now-prev)*.001,0,.1);prev=now;
      if(!document.hidden){
        sum+=delta;poll();
        while(sum>=STEP){app.step(STEP);sum-=STEP}
        app.paint();
      }
      requestAnimationFrame(frame);
    }
    app.paint();window.gameReady?.();loading.remove();requestAnimationFrame(frame);
  }catch(e){console.error(e);window.gameReady?.();loading.textContent=e.message||'Open the complete game in a recent browser.'}
}
launch();
