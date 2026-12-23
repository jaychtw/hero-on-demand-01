// UI draws onto its own transparent layer. Every action also has a native button.
const GOLD='#ffdb70', IVORY='#fff7dc', INK='#0c0d15';
function metal(c,x,y,w,h){
  bevel(c,x-3,y-3,w+6,h+7,21,'#22140e','#0a080a',5);
  bevel(c,x,y,w,h,20,lin(c,y,y+h,'#2a2d39','#10131d','#101218'),lin(c,y,y+h,'#ffe09c','#aa7043','#5e3d2e','#d7a260'),5);
  bevel(c,x+8,y+8,w-16,h-16,16,null,'#876342',1.5);
  for(let dx of [x+16,x+w-16])for(let dy of [y+16,y+h-16]){
    polygon(c,[dx-9,dy,dx,dy-9,dx+9,dy,dx,dy+9],'#49312a','#ddb073',2);
    oval(c,dx,dy,2.5,2.5,'#ffe098');
  }
}
function wordWrap(c,s,w,lang){
  let out=[],line='';
  for(const word of lang?[...s]:s.split(' ')){
    const n=line+(lang||!line?'':' ')+word;
    if(c.measureText(n).width>w&&!/^[，？。！、]/.test(word)){out.push(line);line=word}
    else line=n;
  }
  if(line)out.push(line);return out;
}
function curtain(c,strength=.62){c.fillStyle='rgba(4,5,14,'+strength+')';c.fillRect(0,0,1344,756)}
function utility(c,x,y,kind,muted){
  c.save();c.translate(x,y);c.lineWidth=4;c.strokeStyle=IVORY;c.fillStyle=IVORY;
  if(kind==='sound'){
    polygon(c,[-19,-6,-11,-6,-1,-15,-1,15,-11,6,-19,6],IVORY);
    if(muted){
      c.beginPath();c.moveTo(6,-8);c.lineTo(20,8);c.moveTo(20,-8);c.lineTo(6,8);c.stroke();
    }else for(const r of [10,18]){c.beginPath();c.arc(-1,0,r,-.9,.9);c.stroke()}
  }
  if(kind==='pause'){c.fillRect(-12,-15,8,30);c.fillRect(4,-15,8,30)}
  if(kind==='full')for(let i=0;i<4;i++){
    c.rotate(PI/2);c.beginPath();c.moveTo(-15,-4);c.lineTo(-15,-15);c.lineTo(-4,-15);c.stroke();
  }
  c.restore();
}
class Cabinet {
  constructor(stage,ui,img,access,buttons){
    this.c=stage;this.ui=ui;this.img=img;this.access=access;this.buttons=buttons;
    this.lang=+this.read('lang',0)===1?1:0;this.muted=this.read('mute','0')==='1';
    this.arcade=this.read('mode','0')==='1';this.clock=0;this.list=[];this.touch=false;
    this.best=[+this.read('casual',0)||0,+this.read('arcade',0)||0];
    this.held={};this.keys={};this.pad={};this.pointer={};
    this.lastAnnouncement='';this.switchTo('title');if(this.muted)Sound.mute(true);
    document.documentElement.lang=this.lang?'zh-Hant':'en';
  }
  read(k,d){try{return localStorage.getItem('hod1.'+k)??d}catch{return d}}
  save(k,v){try{localStorage.setItem('hod1.'+k,String(v))}catch{}}
  tr(a,b){return this.lang?b:a}
  speak(s){if(this.lastAnnouncement!==s){this.access.textContent=s;this.lastAnnouncement=s}}
  record(){
    if(!this.g)return;
    const i=+this.arcade;
    if(this.g.points>this.best[i]){this.best[i]=this.g.points;this.save(i?'arcade':'casual',this.best[i])}
  }
  clearInput(){
    this.keys={};this.pointer={};this.jumpQueued=false;this.fireQueued=false;
    this.pad={};this.held={};
  }
  switchTo(screen){
    this.screen=screen;this.age=0;this.selected=0;this.hover=null;this.signature='';this.list=[];
    this.clearInput();
    const g=this.g;
    Sound.scene(({transit:'story',gate:'story',drop:'story',ending:'ending',pause:'pause',
      help:'pause',summary:'ending',credit:'over',quit:'pause'})[screen]||
      (screen==='run'&&g.arena?'boss':screen),g?.round||1);
    if(screen==='run')this.speak(g.level.name[this.lang]);
    else if(screen==='title')this.speak('Hero on Demand • Desert Rescue');
    else if(screen==='clear'||screen==='credit'||screen==='over'||screen==='summary'){
      this.record();this.speak(this.tr('Score ','得分 ')+g.points);
    }
  }
  story(scene){this.line=0;this.lineT=0;this.switchTo(scene);fx('text')}
  next(){
    const scene=this.screen;
    if(scene==='drop'){this.story('gate');return}
    if(++this.line<SCRIPT[scene].length){this.lineT=0;fx('text');return}
    if(scene==='transit'){this.switchTo('drop');fx('count')}
    else if(scene==='gate'){this.switchTo('run');fx('go')}
    else this.switchTo('summary');
  }
  action(id){
    if(!id)return;
    Sound.unlock();const g=this.g;
    switch(id){
      case 'start':this.g=new Run(this.arcade);this.story('transit');fx('confirm');break;
      case 'mode':this.arcade=!this.arcade;this.save('mode',+this.arcade);fx('menu');break;
      case 'help':this.previous=this.screen;this.switchTo('help');fx('menu');break;
      case 'back':this.switchTo(this.previous||'title');fx('menu');break;
      case 'next':this.next();break;
      case 'skip':if(this.screen==='ending')this.switchTo('summary');else {this.switchTo('run');fx('go')}break;
      case 'pause':this.switchTo('pause');this.record();fx('menu');break;
      case 'resume':this.switchTo('run');break;
      case 'quit':this.switchTo('quit');break;
      case 'stay':this.switchTo('pause');break;
      case 'menu':this.record();this.g=null;this.switchTo('title');break;
      case 'retry':g.resumeCredit();this.switchTo('run');break;
      case 'proceed':
        if(g.round===5)this.story('ending');
        else {g.load(g.round+1);this.switchTo('run');fx('go')}
        break;
      case 'lang':
        this.lang=1-this.lang;this.save('lang',this.lang);document.documentElement.lang=this.lang?'zh-Hant':'en';fx('menu');break;
      case 'sound':
        this.muted=!this.muted;Sound.mute(this.muted);this.save('mute',+this.muted);fx('menu');break;
      case 'full':
        try{const promise=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
          promise?.catch(()=>this.speak(this.tr('Fullscreen unavailable','不支援全螢幕')))}catch{}
        break;
    }
  }
  menu(key){
    const s=this.screen;
    if(key==='escape'){
      let id=({help:'back',run:'pause',pause:'resume',quit:'stay',transit:'skip',gate:'skip',drop:'skip',ending:'skip',summary:'menu',over:'menu'})[s];
      this.action(id);return;
    }
    if(s==='run')return;
    if(key==='ok'){
      if(this.age<.16)return;
      if(s==='gate'&&this.age<1.38&&!reduced){this.age=1.38;return}
      this.action(this.list[this.selected]?.id);return;
    }
    if(this.list.length){
      const horizontal=key==='left'||key==='right';
      if(s==='title'&&horizontal&&this.hover){
        const index=this.list.findIndex(a=>a.id===this.hover);
        if(index>=0)this.selected=index;
      }
      this.hover=null;
      if(s==='title'&&horizontal&&['start','mode'].includes(this.list[this.selected]?.id)){
        this.action('mode');return;
      }
      this.selected=(this.selected+(key==='up'||key==='left'?-1:1)+this.list.length)%this.list.length;
      if(this.buttons.contains(document.activeElement))this.buttons.children[this.selected]?.focus({preventScroll:true});
      fx('menu');
    }
  }
  button(id,label,x,y,w,h,style='plain',icon=''){
    const c=this.ui,chosen=this.hover===id||(!this.hover&&this.selected===this.list.length&&this.screen!=='run');
    this.list.push({id,label,x,y,w,h});
    if(style==='invisible')return;
    const primary=style==='main',compact=style==='small';
    c.save();
    if(primary){
      c.translate(x+10,y);c.transform(1,0,-.13,1,0,0);
      bevel(c,0,6,w-12,h,8,'#491507','#1b0c08',6);
      bevel(c,0,0,w-12,h,8,lin(c,0,h,'#fff1a0','#ffcc3f','#fa8510'),chosen?'#fff8bd':'#ffd573',4);
      bevel(c,6,6,w-24,h-12,4,null,'#9e490e',1.6);
      polygon(c,[30,h*.28,30,h*.72,54,h/2],INK);
      const bw=w-99;
      if(!this.lang&&label.length<=14){
        const u=min(5,Math.floor(bw/(label.length*6-1)));
        pixel(c,label,w/2+10,h/2-14,u,4,'#250f0d');
      }else print(c,label,w/2+10,h/2+1,32,INK,'center',900,bw);
    }else{
      bevel(c,x,y,w,h,compact?9:12,chosen?'#593421f5':'#101018ef',chosen?'#ffdb87':'#b7834d',chosen?3:2);
      if(icon)utility(c,x+w/2,y+h/2,icon,this.muted);
      else print(c,label,x+w/2,y+h/2+1,compact?23:26,chosen?GOLD:IVORY,'center',800,w-20);
    }
    c.restore();
  }
  soundLabel(){return this.muted?this.tr('Sound on','開啟聲音'):this.tr('Sound off','關閉聲音')}
  toolbar(y){
    const avail=document.fullscreenEnabled;
    let x=avail?1066:1146;
    this.button('lang',this.lang?'EN':'繁中',x,y,86,58,'small');
    this.button('sound',this.soundLabel(),x+98,y,68,58,'small','sound');
    if(avail)this.button('full',this.tr('Fullscreen','全螢幕'),x+178,y,68,58,'small','full');
  }
  title(){
    const c=this.c,u=this.ui;
    c.drawImage(this.img.cover,0,0,1344,756);
    if(!reduced)embers(c,this.clock,756,41);
    c.fillStyle=lin(c,484,756,'#07040b00','#08041026','#03010b7a');c.fillRect(0,484,1344,272);
    this.button('start',this.tr('START GAME','開始遊戲'),87,516,470,81,'main');
    this.button('mode',this.arcade?this.tr('‹  Arcade Mode  ›','‹  街機模式  ›'):this.tr('‹  CASUAL  ›','‹  休閒模式  ›'),85,622,247,58);
    this.button('help',this.tr('HOW TO PLAY','操作說明'),349,622,211,58);
    print(u,'J O L L Y C H U B B Y    S T U D I O     /     0 1',86,720,17,'#f5c798','left',800,474);
    this.toolbar(667);
  }
  hud(g,story=false){
    const c=this.ui;
    c.fillStyle='#040405';c.fillRect(0,0,1344,86);
    const time=max(0,g.left);
    pixel(c,'PLAYER 1',149,10,5,4,'#ff4941');
    pixel(c,pad(g.points,7),149,47,5,4);
    pixel(c,'HI-SCORE',481,10,5,4,'#f8f0d2');pixel(c,pad(max(g.points,this.best[+this.arcade]),7),481,47,5,4);
    pixel(c,'TIME',807,10,5,4,'#ffad52');
    pixel(c,pad(time,3)+':'+pad(time*100%100),807,47,5,4,time<12?'#ff4937':GOLD);
    if(story)return;
    this.button('pause',this.tr('Pause','暫停'),1245,12,74,59,'small','pause');
    this.button('sound',this.soundLabel(),1159,12,70,59,'small','sound');
    if(g.chain>0&&g.combo>1)pixel(c,'X'+min(5,g.combo),1056,29,5,4,'#ff8a49');
    c.fillStyle='#030306';c.fillRect(0,686,1344,70);
    const compact=this.touch&&window.innerWidth>window.innerHeight;
    if(compact){
      if(g.lives>0)c.drawImage(this.img.cast,135,0,458,463,322,691,65,65);
      pixel(c,'X'+g.lives,428,710,3,3);
    }else{
      for(let i=0;i<min(g.lives,3);i++)c.drawImage(this.img.cast,135,0,458,463,22+i*61,692,65,64);
      if(g.lives>3)pixel(c,'X'+g.lives,241,711,4,3);
    }
    for(let i=0;i<5;i++){
      const x=487+i*76,got=g.powers[i];
      bevel(c,x,692,64,58,6,got?'#38201a':'#1d1d21',got?'#ffcf59':'#6f6d70',4);
      c.save();c.globalAlpha=got?1:.2;Relics.icon(c,i,x+32,720,46,g.time);c.restore();
      if(i===4&&got){c.fillStyle='#d193ff';c.fillRect(x,749,64*got/8,5)}
    }
    pixel(c,(compact?'R-':'ROUND-')+pad(g.round),compact?933:1174,695,compact?4:5,3,'#ffe47a');
    pixel(c,'KALAHAN',compact?933:1174,726,compact?3:4,3,IVORY);
    if(g.arena&&!g.boss.dead){
      const name=g.round===5?this.tr('WARLOCK','術士'):this.tr('CALDERA COLOSSUS','熔岩巨像');
      bevel(c,335,98,674,57,10,'#100d18e8','#b97139',2);print(c,name,672,116,21,IVORY);
      c.fillStyle='#54141a';c.fillRect(353,133,638,11);c.fillStyle='#f0493d';c.fillRect(353,133,638*g.boss.hp/g.boss.maxHp,11);
    }
    const p=g.hero,ledge=p.climb||g.ropeInReach();
    const hint=ledge?
      this.touch?this.tr('↑  Climb','↑  攀爬'):this.tr('Hold W / ↑ to climb','按住 W / ↑ 攀爬'):
      g.round===1&&p.x<695&&g.time<10?
      this.touch?this.tr('Hold DISC to throw  ·  JUMP across','按住飛盤攻擊，跳過裂谷'):this.tr('Hold X to throw   ·   Space / Z / K to jump','按住 X 擲出飛盤   ·   空白鍵 / Z / K 跳躍'):null;
    const text=g.toast?.text[this.lang]||(g.banner>0?g.level.name[this.lang]:hint);
    if(text&&(!g.arena||g.toast)){
      font(c,27);const w=clamp(c.measureText(text).width+75,226,936);
      const y=g.arena?170:111;
      bevel(c,672-w/2,y,w,56,16,'#100e17e8','#dc9a4e',2);
      print(c,text,672,y+29,27,IVORY,'center',700,w-32);
    }
  }
  narrative(){
    const c=this.ui,b=this.c,g=this.g,s=this.screen,now=this.clock;
    const end=s==='ending',gate=s==='gate';
    if(end)b.drawImage(this.img.end,0,0,1344,756);
    else if(gate){
      // Let the brass mechanism turn and the traveler step through the arch.
      if(!reduced && this.age<1.38 && this.line===0){
        const a=this.age,u=clamp((a-.51)/.76,0,1);
        world(b,this.img,g,this.lang,'arrive');this.hud(g,true);
        b.save();b.translate(232,393);b.rotate(PI*clamp(a/.55,0,1));
        b.beginPath();b.arc(0,0,46,0,PI*2);b.clip();b.drawImage(this.img.land,396,303,120,120,-46,-46,92,92);b.restore();
        if(a>.24){
          b.save();b.globalAlpha=clamp((a-.24)*4.1,0,1)*(1-u);
          glow(b,89,438,180,'#fbd98aff');bevel(b,46,353,88,185,19,'#fff7c8');b.restore();
        }
        if(a>.47){
          b.save();b.globalAlpha=min(1,(a-.47)*5);
          paintK(b,this.img,u===1?'idle':'run'+(1+Math.floor(6*u)%4),91+u*217,566,1,.52+u*.13);
          b.restore();
        }
        this.button('skip',this.tr('SKIP  »','略過  »'),1164,18,150,55,'small');
        return;
      }
      world(b,this.img,g,this.lang,true);
      this.hud(g,true);curtain(c,.43);
    }else{
      b.fillStyle=lin(b,0,756,'#030518','#0d1c3b','#050517');b.fillRect(0,0,1344,756);
      const cx=792,cy=334;
      glow(b,cx,cy,442,'#135297de');
      for(let i=0;i<125;i++){
        const a=i*2.39,d=40+((i*741+now*(reduced?0:124))%790);
        b.fillStyle=i%3?'#588fc9':'#fff';b.fillRect(cx+cos(a)*d,cy+sin(a)*d,2+i%3,2);
      }
      for(let i=0;i<10;i++){
        b.save();b.translate(cx,cy);b.rotate((reduced?0:now)*.15*(i%2?-1:1));
        const r=170+i*25;b.setLineDash([i*5+8,8,13,4,3,12]);oval(b,0,0,r,r,null,i%2?'#407de95c':'#6be3fc8a',i%3+1);b.restore();
      }
      if(s==='drop'){
        const n=3-Math.floor(this.age/.56);
        pixel(b,String(max(1,n)),cx,211,29,29,IVORY);
        b.fillStyle='rgba(255,249,226,'+clamp((this.age-1.38)*2.8,0,1)+')';b.fillRect(0,0,1344,756);
        this.button('next',this.tr('Land','抵達'),0,0,1344,756,'invisible');return;
      }
      pixel(b,'TRANSIT  /  01',78,52,3,3,'#8dcddf','left');
      pixel(b,'KALAHAN',cx,126,4,3,'#a0f7ff');
      paintK(b,this.img,'watch',cx,517,1,1.06);
      glow(b,cx+54,273,51,'#65fbffc0');
      for(let i=0;i<22;i++){
        const size=7+abs(32*sin(i*7+now*4)*cos(now*3+i*.21));
        b.fillStyle='#53def8';b.fillRect(982+i*10,309-size/2,6,size);
      }
      curtain(c,.15);
    }
    const [who,en,zh]=SCRIPT[s][this.line],txt=this.tr(en,zh),right=who!=='k';
    this.speak(SPEAKERS[who][this.lang]+' — '+txt);
    const off=reduced?0:88*(1-clamp((this.age-(gate?1.38:0))/.28,0,1))**2;
    if(!end){
      c.save();
      c.drawImage(right?this.img.dimCast:this.img.cast,0,0,764,1024,-off,gate?98:66,484,650);
      if(!gate)glow(c,193-off,517,54,'#5aeeffaf');
      if(gate){
        c.drawImage(right?this.img.cast:this.img.dimCast,778,0,758,1024,852+off,72,492,677);
      }
      c.restore();
    }
    metal(c,74,544,1196,174);
    const nx=right?1041:284,nw=who==='k'?165:345;
    bevel(c,nx-nw/2,514,nw,56,22,'#1c1e28','#5b371e',9);
    bevel(c,nx-nw/2,514,nw,56,22,null,'#e5bb7d',3);
    print(c,SPEAKERS[who][this.lang],nx,544,28,'#ffda99','center',800,nw-50,'Georgia');
    font(c,31,500);const lines=wordWrap(c,txt,1050,this.lang);
    for(let i=0;i<lines.length;i++)print(c,lines[i],672,631+(i-(lines.length-1)*.5)*40,31,'#fffcf0','center',500,1060);
    const dy=678+(reduced?0:sin(now*5)*4);
    polygon(c,[1198,dy,1230,dy,1214,dy+18],GOLD,'#fff8bf',2);
    this.button('next',this.tr('Next line','下一句'),0,96,1344,660,'invisible');
    this.button('skip',this.tr('SKIP  »','略過  »'),1164,18,150,55,'small');
    this.button('lang',this.lang?'EN':'繁中',1063,18,85,55,'small');
  }
  panel(){
    const s=this.screen,c=this.ui,g=this.g;
    if(s==='help'&&this.previous==='title')this.c.drawImage(this.img.cover,0,0,1344,756);
    else if(s==='summary')this.c.drawImage(this.img.end,0,0,1344,756);
    else world(this.c,this.img,g,this.lang);
    curtain(c,.62);
    if(s==='help'){
      metal(c,90,45,1164,666);
      print(c,this.tr('HOW TO PLAY','操作說明'),672,114,41,GOLD);
      print(c,this.tr('Rescue the High Priest. Break glowing shrines with your sun-disc.','救出大祭司。用太陽飛盤擊碎發光的聖壇以獲取強化。'),672,174,26,IVORY);
      const rows=[
        ['A  D   /   ←  →','Run left or right','左右移動'],
        ['Z  /  K  /  SPACE','Jump · hold for height','跳躍，按住可跳更高'],
        ['X   /   J','Throw · hold to repeat','擲出飛盤，按住連發'],
        ['W   /   ↑','Climb or aim high','攀爬或向上瞄準'],
        ['S   /   ↓','Crouch or aim low','蹲下或向下瞄準'],
        ['ESC   /   P','Pause   ·   M   Sound','暫停   ·   M   音效']
      ];
      rows.forEach(([k,en,zh],i)=>{
        const y=237+51*i;
        print(c,k,162,y,23,GOLD,'left',800,188);
        print(c,this.tr(en,zh),369,y,24,IVORY,'left',600,303);
      });
      for(let i=0;i<5;i++){
        const y=244+i*60,p=POWERS[i];
        Relics.icon(c,i,733,y,46,this.clock);
        print(c,p[this.lang],772,y,23,GOLD,'left',800,177);
        print(c,p[this.lang+2],969,y,22,IVORY,'left',600,215);
      }
      print(c,this.arcade?this.tr('Arcade Mode  ·  3 lives. Continues reset score and stop at Round 05.','街機模式  ·  三條命。續關分數歸零，最後一關無法續關。'):
        this.tr('Casual  ·  6 lives and unlimited continues. Bounce on enemies to stun them.','休閒模式  ·  六條命，可無限續關。踩在敵人頭上能使其暈眩。'),672,562,24,'#ffc285','center',700,1038);
      this.button('back',this.tr('BACK','返回'),488,605,368,68,'main');
      return;
    }
    metal(c,267,104,810,548);
    pixel(c,'ROUND '+pad(g.round),672,154,4,3,'#d79f63');
    const top=(a,b)=>print(c,this.tr(a,b),672,228,48,GOLD,'center',900,700);
    const subtitle=(a,b,y=301)=>print(c,this.tr(a,b),672,y,28,IVORY,'center',600,708);
    const main=(id,a,b,y=421)=>this.button(id,this.tr(a,b),453,y,438,74,'main');
    const extra=(id,a,b)=>this.button(id,this.tr(a,b),504,527,336,62);
    if(s==='pause'){
      top('PAUSED','暫停');subtitle(...g.level.name,290);
      main('resume','RESUME','繼續',336);
      this.button('help',this.tr('HOW TO PLAY','操作說明'),400,442,265,60);
      this.button('quit',this.tr('QUIT RUN','離開遊戲'),683,442,265,60);
      const full=document.fullscreenEnabled;
      const x=672-(110+11+90+(full?11+90:0))/2;
      this.button('lang',this.lang?'EN':'繁中',x,537,110,60,'small');
      this.button('sound',this.soundLabel(),x+121,537,90,60,'small','sound');
      if(full)this.button('full',this.tr('Fullscreen','全螢幕'),x+222,537,90,60,'small','full');
    }else if(s==='quit'){
      top('END THIS RUN?','結束這局遊戲？');
      subtitle('Your high score will be saved.','會保留最高分紀錄。');
      main('stay','GO BACK','返回');extra('menu','END RUN','結束遊戲');
    }else if(s==='credit'||s==='over'){
      const cont=s==='credit';
      top(cont?'CONTINUE?':'GAME OVER',cont?'要續關嗎？':'遊戲結束');
      subtitle('Score   '+pad(g.points,7),'得分   '+pad(g.points,7));
      subtitle(!cont?'No continues in the Citadel.':this.arcade?'3 lives   /   Score resets':'6 lives   /   Score kept',
        !cont?'要塞內無法續關。':this.arcade?'三條命   /   分數歸零':'六條命   /   保留分數',357);
      if(cont)main('retry','CONTINUE','續關');else main('start','TRY AGAIN','再試一次');
      extra('menu','TITLE SCREEN','回到標題');
    }else if(s==='clear'){
      top('ROUND CLEAR','過關');subtitle(...g.level.name,292);
      subtitle('Time bonus   +'+g.bonus,'時間獎勵   +'+g.bonus,348);
      pixel(c,pad(g.points,7),672,402,7,6);
      if(g.round===5)main('proceed','THE RESCUE','營救大祭司',512);
      else main('proceed','NEXT ROUND','下一關',512);
    }else if(s==='summary'){
      top('CONTRACT COMPLETE','委託完成');
      subtitle(g.kills+' defeated   ·   '+g.research+' finds   ·   '+g.deaths+' deaths',g.kills+' 擊殺   ·   '+g.research+' 件文物   ·   '+g.deaths+' 次陣亡',297);
      pixel(c,pad(g.points,7),672,347,7,6);
      main('menu','TITLE SCREEN','回到標題',442);extra('start','PLAY AGAIN','再玩一次');
    }
  }
  step(dt){
    this.clock+=dt;this.age+=dt;this.lineT+=dt;
    if(this.screen==='drop'){
      if(this.age>=1.79){fx('gate');this.story('gate')}
      else if(Math.floor(this.age/.56)!==Math.floor((this.age-dt)/.56)&&this.age<1.6)fx('count');
    }
    if(this.screen!=='run')return;
    const k={...this.keys,...this.pointer,...this.pad};
    k.jumpPressed=this.jumpQueued;
    k.attack=!!k.attack||this.fireQueued;
    this.jumpQueued=false;this.fireQueued=false;
    this.g.step(dt,k);
    if(this.g.state!=='run')this.switchTo(this.g.state);
  }
  syncButtons(){
    const signature=this.screen+this.lang+this.list.map(a=>a.id+a.label).join('|');
    if(signature===this.signature)return;
    // Updating labels in place preserves native keyboard focus and pointer focus styling.
    const nodesNow=this.buttons.children;
    if(this.signature&&nodesNow.length===this.list.length&&this.list.every((a,i)=>nodesNow[i].dataset.action===a.id)){
      this.signature=signature;
      this.list.forEach((a,i)=>nodesNow[i].setAttribute('aria-label',a.label));
      return;
    }
    this.signature=signature;
    const nodes=this.list.map((a,i)=>{
      const el=document.createElement('button');
      el.type='button';el.dataset.action=a.id;el.setAttribute('aria-label',a.label);
      Object.assign(el.style,{left:a.x/13.44+'%',top:a.y/7.56+'%',width:a.w/13.44+'%',height:a.h/7.56+'%'});
      // A mouse click on the already keyboard-focused button can retain its ring.
      // Let the browser focus it again as a pointer target on mousedown.
      el.addEventListener('pointerdown',()=>{if(document.activeElement===el)el.blur()});
      el.addEventListener('click',()=>{if(el.isConnected)this.action(a.id)});
      el.addEventListener('pointerenter',()=>this.hover=a.id);
      el.addEventListener('pointerleave',()=>this.hover=null);
      el.addEventListener('focus',()=>{this.selected=i;this.hover=null});
      return el;
    });
    if(this.buttons.replaceChildren)this.buttons.replaceChildren(...nodes);
    else {this.buttons.textContent='';this.buttons.append(...nodes)}
    document.body.classList.toggle('playing',this.screen==='run');
    document.body.classList.toggle('touch',this.touch);
  }
  paint(){
    this.list=[];this.c.fillStyle='#040405';this.c.fillRect(0,0,1344,756);this.ui.clearRect(0,0,1344,756);
    const s=this.screen;
    if(s==='title')this.title();
    else if(SCRIPT[s]||s==='drop')this.narrative();
    else if(s==='run'){world(this.c,this.img,this.g,this.lang);this.hud(this.g)}
    else this.panel();
    this.syncButtons();
  }
}
