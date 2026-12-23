// A hand-set bitmap alphabet for the two cabinet strips.
const LETTERS={
 A:'0e11111f111111',B:'1e11111e11111e',C:'0f10101010100f',D:'1e11111111111e',E:'1f10101e10101f',F:'1f10101e101010',
 G:'0f10101711110f',H:'1111111f111111',I:'1f04040404041f',J:'0702020212120c',K:'11121418141211',L:'1010101010101f',
 M:'111b1515111111',N:'11191513111111',O:'0e11111111110e',P:'1e11111e101010',Q:'0e11111115120d',R:'1e11111e141211',
 S:'0f10100e01011e',T:'1f040404040404',U:'1111111111110e',V:'11111111110a04',W:'1111111515150a',X:'11110a040a1111',
 Y:'11110a04040404',Z:'1f01020408101f',0:'0e11131519110e',1:'040c040404040e',2:'0e11010204081f',3:'1e01010e01011e',
 4:'02060a121f0202',5:'1f10101e01011e',6:'0e10101e11110e',7:'1f010204080808',8:'0e11110e11110e',9:'0e11110f01010e',
 '-':'0000001f000000',':':'00040400040400','!':'04040404040004','.':'00000000000c0c','/':'01010204081010',
 '+':'0004041f040400','>':'00100804081000','<':'00010204020100','?':'0e110102040004'
};
const glyphs=Object.fromEntries(Object.entries(LETTERS).map(([k,v])=>[k,v.match(/../g).map(x=>parseInt(x,16))]));
const pad=(num,len=2)=>String(Math.max(0,num|0)).padStart(len,'0');
function pixel(c,s,x,y,w,h,color='#fff',align='center'){
  const str=String(s).toUpperCase(),width=w*(str.length*6-1);
  x=Math.round(x-(align==='center'?width/2:align==='right'?width:0));y=Math.round(y);
  c.fillStyle=color;
  for(let i=0;i<str.length;i++){
    const g=glyphs[str[i]];
    if(g)for(let row=0;row<7;row++)for(let j=0;j<5;j++)if(g[row]&(16>>j))c.fillRect(x+w*(6*i+j),y+h*row,w+(w>3?1:0),h);
  }
}
function font(c,size,bold=700,family='Arial'){
  c.font=bold+' '+size+'px '+family+', "PingFang TC", "Microsoft JhengHei", KalahanTC, sans-serif';c.textBaseline='middle';
}
function print(c,text,x,y,size,color='#fff',align='center',weight=700,width=1344,family){
  font(c,size,weight,family);c.textAlign=align;c.fillStyle=color;c.fillText(text,x,y,width);
}
function polygon(c,p,fill,stroke,w=1){
  c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();
  if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
}
function lin(c,a,b,...colors){
  const g=c.createLinearGradient(0,a,0,b);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
}
function bevel(c,x,y,w,h,r,fill,stroke,l=2){
  polygon(c,[x+r,y,x+w-r,y,x+w,y+r,x+w,y+h-r,x+w-r,y+h,x+r,y+h,x,y+h-r,x,y+r],fill,stroke,l);
}
function oval(c,x,y,w,h,color,stroke,line=1){
  c.beginPath();c.ellipse(x,y,w,h,0,0,PI*2);
  if(color){c.fillStyle=color;c.fill()}if(stroke){c.lineWidth=line;c.strokeStyle=stroke;c.stroke()}
}
function glow(c,x,y,r,color){
  const grad=c.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,color);grad.addColorStop(1,color.slice(0,7)+'00');
  c.fillStyle=grad;c.fillRect(x-r,y-r,r*2,r*2);
}
function stars(c,x,y,r,tint,n=12){
  const p=[];for(let i=0;i<n*2;i++){const a=PI*i/n,sz=r*(i%2?.41:i%4?1:.83);p.push(x+sz*cos(a),y+sz*sin(a))}
  polygon(c,p,tint,'#813020',2);
}
function paintK(c,img,pose,x,y,facing=1,scale=SCALE){
  const [a,b,w,h,ox,oy]=K_FRAMES[pose];
  c.save();c.translate(x,y);c.scale(facing*scale,scale);c.drawImage(img.k,a,b,w,h,-ox,-oy,w,h);c.restore();
}
function paintFoe(c,img,e){
  const type=e.type,t=e.t;
  if(e.hidden){
    oval(c,e.x,e.y-9,64,15,'#1a0d0c','#974123',3);
    const color=sin(t*18)>0?'#fffb96':'#ff3a14';
    for(let side of [-1,1]){glow(c,e.x+side*20,e.y-20,29,'#ff4110bd');oval(c,e.x+side*20,e.y-20,9,4,color)}
    return;
  }
  let name=type,h=e.h*1.1,oy=0,rot=0,ox=.5;
  if(type==='drake'){
    if(sin(t*9)<0)name='drakeDown';
    h=name==='drake'?165:175;oy=h*(name==='drake'?.30:.72)-39;
  }else if(type==='raider'){
    if(e.vy)name='raiderJump';h=198;
  }else if(type==='roller'){rot=t*e.dir*5;h=e.h+8}
  else if(type==='warlock'){h=276;ox=.66}
  else if(type==='magma')h+=10*sin(5*t);
  else if(type==='giant'){rot=e.vy?-.13:e.cd<.4?.13:0;h=315}
  else if(type==='wraith'){h=234;oy=sin(t*8)*11}
  else if(type==='beast')h=221;
  else if(type==='viper'){h=136;rot=e.dir*sin(e.act*PI)*.45}
  if(['scuttler','beast','raider','giant'].includes(type)){
    oy-=abs(sin(t*(type==='giant'?5:13)))*8;rot+=sin(t*11)*.034;
  }
  if(!e.tier&&type!=='drake'&&type!=='wraith')oval(c,e.x,e.floor[2],e.w*.74,10,'#2e080bb0');
  if(e.stun>0){h*=.68;stars(c,e.x,e.y-h-18,12,'#fff984',5)}
  const [a,b,sw,sh]=FOE_FRAMES[name],w=h*sw/sh;
  c.save();c.translate(e.x,e.y+oy-h/2);c.rotate(rot);c.scale(-e.dir,1);
  if(e.hot>0)c.globalAlpha=.67;
  c.drawImage(img.foes,a,b,sw,sh,-ox*w,-h/2,w,h);
  c.restore();
  if(type==='warlock')glow(c,e.x+e.dir*w*.54,e.y-h*.81,52+12*sin(t*7),'#f079ffba');
  if((type==='magma'||type==='beast'||type==='giant')&&e.cd<.42&&e.cd>0)glow(c,e.x,e.y-h*.74,66,'#ffaf39bb');
}
function paintShot(c,s,t){
  const {x,y,r,type}=s;
  c.save();c.translate(x,y);c.rotate(t*10);
  if(type==='axe'){
    bevel(c,-3,-32,6,64,1,'#bd6934','#331905',3);
    polygon(c,[-3,-26,21,-36,30,-24,23,-8,-5,-14],'#d5ecfa','#271718',4);
  }else{
    const hex=type==='hex';
    glow(c,0,0,r*2.4,hex?'#f433ffdd':'#ff650cee');
    stars(c,0,0,r*1.46,hex?'#de52f4':'#ff6813',10);oval(c,0,0,r*.83,r*.83,hex?'#7221ec':'#ffb512','#32102a',3);
    oval(c,0,0,r*.51,r*.51,hex?'#ffc1ff':'#fffdba');
  }
  c.restore();
}
function rope(c,x,a,b){
  c.fillStyle='#231417';c.fillRect(x-8,a-60,16,b-a+55);
  c.strokeStyle='#c08047';c.lineWidth=9;c.beginPath();c.moveTo(x,a-60);c.lineTo(x,b);c.stroke();
  for(let y=a-53;y<b;y+=12)polygon(c,[x-8,y+5,x+6,y-2,x+8,y+4,x-5,y+11],'#fabe6a','#5e3220',1);
  c.fillStyle='#422014';c.fillRect(x,a-66,171,17);c.fillRect(x+124,a-80,18,105);
  c.fillStyle='#bd7c40';c.fillRect(x,a-64,168,5);c.fillRect(x+125,a-78,7,98);
  oval(c,x,a-58,26,26,'#ac6436','#351712',5);oval(c,x,a-58,14,14,'#ffe49e','#7d4029',5);
}
function terrain(c,img,g){
  const l=g.level,land=img.land;
  for(let [x,type] of l.decor){
    if(abs(x-g.cam-672)>962)continue;
    const h=floorAt(l,x)[2];
    if(type==='bones')c.drawImage(land,1025,130,511,461,x-219,h-369,438,388);
    else {
      // The arch and skeleton share one illustration. Mirror it inside the ruin's footprint.
      c.save();
      c.translate(x+198,h-330);
      c.scale(-1,1);
      c.drawImage(land,1025,130,511,461,0,0,385,346);
      c.restore();
    }
  }
  if(g.cam<570){
    c.drawImage(land,0,42,553,546,-118,l.shelves[0][2]-428,425,437);
  }
  if(g.end-g.cam<1960){
    const y=l.shelves[l.shelves.length-1][2],last=g.round===5;
    c.drawImage(land,553,0,470,589,g.end-(last?414:207),y-(last?585:474),last?690:421,last?600:480);
    if(!g.boss){
      glow(c,g.end,y-106,135,'#ffb921af');
      const a=g.end-105+10*sin(g.time*6);
      polygon(c,[a,y-144,a+41,y-144,a+41,y-165,a+85,y-131,a+41,y-96,a+41,y-117,a,y-117],'#ffeb69','#441c13',5);
    }
  }
  for(const [x,y,z] of l.ropes||[])if(x>g.cam-200&&x<g.cam+1400)rope(c,x,y,z);
  for(const [a,b,y] of l.shelves){
    if(a>g.cam+1360||b<g.cam-18)continue;
    const w=b-a,top=y-42,h=max(138,g.viewY+610-y);
    c.drawImage(land,0,652,1536,118,a-2,top,w+4,68);
    c.drawImage(land,0,770,1536,254,a-2,top+68,w+4,h);
  }
}
function embers(c,t,tall=600,n=51){
  for(let i=0;i<n;i++){
    const x=((i*891.67+t*(23+i%9))%1420)-38+sin(t+i*.93)*18,y=tall-((t*(25+i*.69)+i*373.6)%tall);
    c.fillStyle=i%2?'#ffcc59b3':'#fc6a25aa';c.fillRect(x,y,i%3+1.4,i%4+1.7);
  }
}
function world(c,img,g,lang,still=false){
  const p=g.hero,t=g.time;
  c.save();c.translate(0,86);c.beginPath();c.rect(0,0,1344,600);c.clip();
  Backdrop.draw(c,img,g.round,g.cam,t,p.x/g.end,max(0,-g.left));
  const shake=reduced?0:g.shake;c.translate(-Math.round(g.cam)+shake*sin(t*72),-Math.round(g.viewY)+shake*cos(t*61));
  terrain(c,img,g);
  for(let s of g.stones)if(!s.dead&&abs(s.x-g.cam-672)<762)Relics.stone(c,s.id,s.x,s.y,t);
  for(let o of g.loot){glow(c,o.x,o.y,58,'#fff563a0');Relics.icon(c,o.id,o.x,o.y+sin(t*6)*6,68,t)}
  for(let e of g.foes)if(!e.dead&&abs(e.x-g.cam-672)<967)paintFoe(c,img,e);
  for(let s of g.shots)paintShot(c,s,t);
  if(p.ground)oval(c,p.x,p.y+1,77,11,'#32111999');
  if(g.powers[4]||p.safe>0){
    const col=g.powers[4]?'#d392ff':'#8deaff';
    glow(c,p.x,p.y-96,149,col+'90');oval(c,p.x,p.y-96,93+sin(t*14)*4,117,null,col+'cf',3);
  }
  if(still!=='arrive')paintK(c,img,still?'watch':p.pose,p.x,p.y,g.disc?.dir||p.dir);
  const d=g.disc;
  if(d){
    c.beginPath();c.moveTo(d.ax,d.ay);c.lineTo(d.x,d.y);
    c.strokeStyle='#260d0a';c.lineWidth=5;c.stroke();c.strokeStyle='#ffca78';c.lineWidth=2;c.stroke();
    c.save();c.setLineDash([3,5]);c.strokeStyle='#fffcdd';c.lineWidth=2;c.stroke();c.restore();
    Relics.disc(c,d.x,d.y,d.r*1.23,t*29,d.dir);
  }
  for(let f of g.fx){
    c.save();c.globalAlpha=min(1,f.life*4);
    if(f.words){
      c.shadowColor='#1a0a0e';c.shadowOffsetY=3;c.shadowBlur=3;
      print(c,f.words[lang],f.x,clamp(f.y,g.viewY+36,g.viewY+523),31,f.color);
    }else if(f.spark){stars(c,f.x,f.y,50+f.life*200,'#ffb836',11);stars(c,f.x,f.y,40+f.life*119,'#fffacd',9)}
    else polygon(c,[f.x,f.y,f.x+6,f.y+5,f.x-f.vx*.047,f.y-f.vy*.047],f.color);
    c.restore();
  }
  c.restore();
  c.save();c.translate(0,86);if(!reduced)embers(c,t);
  if(g.flash>0&&!reduced){c.fillStyle='rgba(255,244,186,'+g.flash+')';c.fillRect(0,0,1344,600)}
  c.restore();
}
