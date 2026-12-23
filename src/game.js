// Fixed-step simulation. Positions are pixels, speeds are pixels per second.
// Combat and scoring deliberately run independently of the rendering layer.
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x)), mix=(a,b,t)=>a+(b-a)*t;
const {sin,cos,abs,sign,hypot,min,max,PI}=Math;
const STEP=1/120, V=480, G=2090, JUMP=948, SCALE=.705;
const floorAt=(level,x)=>level.shelves.find(([a,b])=>x>=a&&x<=b);
const near=(x,y,w,h,e)=>abs(x-e.x)<(w+e.w)*.5 && y>e.y-e.h && y-h<e.y;
const fx=name=>Sound.fx(name);
class Run {
  constructor(arcade=false){
    this.arcade=arcade; this.points=0; this.extra=10000;
    this.lives=arcade?3:6; this.powers=[0,0,0,0,0]; this.research=0;
    this.deaths=0; this.kills=0; this.continues=0; this.load(1);
  }
  load(n){
    const level=this.level=ROUNDS[n-1]; this.round=n;
    this.time=0; this.left=level.seconds+(this.arcade?0:20); this.cam=0;
    this.viewY=level.shelves[0][2]-480; this.end=level.shelves[level.shelves.length-1][1]-194;
    this.foes=[]; this.shots=[]; this.loot=[]; this.fx=[]; this.disc=null;
    this.stones=level.stones.map(([x,id])=>({x,id,y:floorAt(level,x)[2],w:72,h:108}));
    this.state='run'; this.hitStop=0; this.shake=0; this.flash=0; this.fade=0;
    this.combo=0; this.chain=0; this.banner=2.15; this.toast=null;
    this.boss=null; this.arena=false; this.victory=0; this.wraith=null;
    this.powers[4]=0; this.respawnAt={x:308,y:level.shelves[0][2]};
    this.hero={}; this.spawn(true);
    for(let [x,type] of level.spawns){
      const floor=floorAt(level,x);
      if(type==='stack')for(let i=0;i<3;i++)this.add(x,'raider',floor,{tier:i,stack:x});
      else this.add(x,type,floor);
    }
  }
  spawn(start=false){
    Object.assign(this.hero,this.respawnAt,{vx:0,vy:0,dir:1,ground:true,climb:null,
      pose:'idle',safe:start?0:2.65,low:false,coyote:.09,buffer:0,wait:0,walk:0,ropeWait:0});
    this.disc=null; this.dying=0; this.shots=[];
    if(!start){
      this.cam=clamp(this.hero.x-415,this.arena?this.end-1130:0,this.end-1130);
      this.viewY=this.hero.y-480;
      this.burst(this.hero.x,this.hero.y-80,'#89efff',29,360);fx('respawn');
    }
  }
  add(x,type,floor,props={}){
    const [w,h,hp,value]=FOE_STATS[type];
    const e={type,x,w,h,hp,maxHp:hp,value,floor,dir:-1,y:floor[2],
      home:x,t:0,cd:type==='magma'?1.1:1.6,vx:0,vy:0,stun:0,hot:0,act:0,...props};
    if(e.tier)e.y-=e.tier*145;
    if(type==='drake')e.y-=225;
    if(type==='viper')e.hidden=true;
    if(type==='warlock'||type==='giant'){
      this.boss=e;if(this.arcade)e.hp=e.maxHp+=3;
    }
    this.foes.push(e); return e;
  }
  burst(x,y,color='#ffb82a',n=13,speed=310){
    for(let i=0;i<n;i++){
      const a=Math.random()*PI*2,v=(.32+Math.random())*speed;
      this.fx.push({x,y,vx:v*cos(a),vy:v*sin(a)-80,color,life:.16+Math.random()*.3});
    }
  }
  label(x,y,words,color='#fff8ac'){this.fx.push({x,y,vx:0,vy:-91,words,color,life:.81})}
  note(text,life=1.75){this.toast={text,life}}
  score(n){
    this.points+=n;
    if(this.points>=this.extra){this.extra+=this.arcade?20000:10000;this.lives++;fx('pickup');this.label(this.hero.x,this.hero.y-200,['1 UP','加一命'],'#aaf9ff')}
  }
  die(pit=false){
    const p=this.hero;
    if(this.dying||(!pit&&(p.safe>0||this.powers[4]>0))||this.victory)return;
    this.dying=1.08; this.lives--; this.deaths++; this.disc=null;
    this.chain=0; this.powers.fill(0); this.shake=10; this.flash=.24;
    this.note(QUIPS[(this.deaths-1)%QUIPS.length],2.1);
    p.pose='hurt';p.vy=-410;p.ground=false;
    this.burst(p.x,p.y-90,'#96e6ff',35,350);fx('death');
  }
  resumeCredit(){
    this.continues++; this.lives=this.arcade?3:6; this.state='run';
    if(this.arcade){this.points=0;this.extra=10000}
    this.spawn(); this.refreshClock();
  }
  refreshClock(){
    if(this.wraith){this.wraith.dead=true; this.wraith=null}
    this.left=max(this.left,30);
  }
  hit(e,force=false,leg=0){
    if(e.dead||e.type==='wraith'||e.hidden)return;
    if(leg && e===this.boss && e.hot>.05)return;
    e.hp-=force&&e!==this.boss?e.hp:force?3:1;
    e.hot=.135;this.hitStop=.032;this.shake=3;
    this.burst(e.x,e.y-e.h*.6);fx('hit');
    if(e.hp>0)return;
    e.dead=true;this.kills++; this.combo=this.chain>0?this.combo+1:1;this.chain=1.45;
    let reward=e.value*min(this.combo,5);
    if(e.stack){
      for(let other of this.foes)if(other.stack===e.stack&&!other.dead){
        other.dead=true;this.kills++;reward+=550; this.burst(other.x,other.y-75,'#fd8221',22,435);
      }
    }
    this.score(reward);this.label(e.x,e.y-e.h,[String(reward),String(reward)]);
    this.fx.push({x:e.x,y:e.y-.56*e.h,spark:1,vx:0,vy:0,life:.19});
    this.burst(e.x,e.y-60,'#ffe885',20,440);fx('kill');
    if(e===this.boss){
      this.victory=1.65;this.shake=16;this.flash=.38;this.shots=[];fx('boom');
      this.burst(e.x,e.y-160,'#ffbc48',75,630);
    }
  }
  collect(o){
    o.dead=true;const i=o.id;fx('pickup');this.burst(o.x,o.y-30,'#fff078',18);
    if(i<5){
      const had=this.powers[i];this.powers[i]=i===4?8:1;
      const full=this.powers.every(Boolean)&&!had;
      this.score(full?2000:had?500:150);
      const p=POWERS[i];
      this.note(full?['Full set   +2000','全套聖物   +2000']:[p[0]+'  ·  '+p[2],p[1]+'  ·  '+p[3]]);
    }else{
      this.research++; const value=500*min(this.research,5);
      this.score(value);this.note(POWERS[i].map(s=>s+'   +'+value));
    }
  }
  throwDisc(keys){
    const p=this.hero,up=keys.up&&!p.climb,sky=up&&this.powers[3],low=p.low;
    const reach=this.powers[0]?494:365,dir=p.dir;
    this.disc={dir,reach,up,sky,low,age:0,dy:keys.down&&!p.ground?225:low?-48:-93,
      leg:1,hits:new Set(),turned:false,turn:.25,back:.135,r:12,x:p.x,y:p.y-110};
    p.wait=.438;fx('throw');
  }
  stepDisc(dt){
    const d=this.disc,p=this.hero;if(!d)return;
    d.age+=dt;
    if(d.age>d.turn+d.back){this.disc=null;return}
    const returning=d.age>=d.turn;
    if(returning&&!d.turned){d.leg=2;d.turned=true;d.hits.clear();fx('return')}
    const t=returning?clamp((d.turn+d.back-d.age)/d.back,0,1):min(d.age/.128,1);
    const f=(1-(1-t)**2)*(d.extension??1);
    const [, , , , , ,wx,wy]=K_FRAMES[p.pose];
    const x=d.ax=p.x+wx*d.dir*SCALE, y=d.ay=p.y+wy*SCALE;
    d.r=12+f*(this.powers[0]?71:57);
    if(d.up){
      d.x=x+d.dir*(d.sky?0:sin(f*PI*.93)*d.reach*.68);
      d.y=y-(d.sky?325*f:(1-cos(PI*f))*148);
    }else{
      d.x=x+d.dir*f*d.reach;d.y=mix(y,p.y+d.dy,f)-sin(PI*f)*10;
    }
    for(let s of this.stones){
      if(!s.dead&&near(d.x,d.y+d.r,d.r*2,d.r*2,s)){
        s.dead=true;this.burst(s.x,s.y-50,'#f7a648',22);fx('stone');
        this.loot.push({x:s.x,y:s.y-45,vy:-345,age:0,id:s.id,base:s.y});
      }
    }
    for(let shot of this.shots){
      if(!shot.dead&&hypot(shot.x-d.x,shot.y-d.y)<d.r+shot.r){
        shot.dead=true;this.burst(shot.x,shot.y);this.score(50);fx('hit');
      }
    }
    for(let e of this.foes){
      if(e.dead||e.hidden||d.hits.has(e)||e.type==='wraith'||!near(d.x,d.y+d.r,2*d.r,2*d.r,e))continue;
      d.hits.add(e);this.hit(e,false,d.leg);
      if(!this.powers[1]&&!returning){d.extension=f;d.turn=d.age;break}
    }
  }
  ropeInReach(){
    const p=this.hero;
    return this.level.ropes?.find(([x,a,b])=>abs(p.x-x)<77&&p.y<=b+19&&p.y>=a-20);
  }
  player(dt,k){
    const p=this.hero,dir=Number(!!k.right)-Number(!!k.left),lastY=p.y;
    p.safe=max(0,p.safe-dt);p.wait-=dt;p.ropeWait-=dt;
    p.buffer=k.jumpPressed ? .14 : p.buffer-dt;
    p.coyote=p.ground ? .101 : p.coyote-dt;
    if(!p.climb&&p.ropeWait<=0&&k.up){
      const rope=this.ropeInReach();
      if(rope){p.climb=rope;p.dir=1;p.vx=p.vy=0;p.ground=false}
    }
    p.low=!!(p.ground&&k.down);
    if(p.buffer>0&&(p.coyote>0||p.climb)){
      p.vy=-JUMP;p.ground=false;p.climb=null;p.low=false;p.buffer=p.coyote=0;
      p.ropeWait=.32;this.burst(p.x,p.y,'#e69d5d',6,105);fx('jump');
    }
    if(p.climb){
      const [rx,top,bottom]=p.climb;
      p.x=rx-36;p.y+=(Number(!!k.down)-Number(!!k.up))*345*dt;p.vy=0;
      if(p.y<=top||p.y>bottom||dir<0){
        const high=p.y<=top;
        p.y=high?top:clamp(p.y,top,bottom);p.x=high?rx+137:rx-36;
        p.climb=null;p.ropeWait=.25;p.ground=high||p.y>=bottom;
        if(high){p.vx=170;this.respawnAt={x:p.x,y:top};fx('land')}
      }
    }else{
      const speed=p.low?132:V;
      p.vx+=clamp(dir*speed-p.vx,-dt*4100,dt*4100);
      if(dir&&!this.disc)p.dir=dir;
      p.x=clamp(p.x+p.vx*dt,this.arena?this.end-1065:54,this.end+65);
      p.walk+=abs(p.vx)*dt;
      // Keep boots on the approach ledge until the player catches the rope.
      for(const [x,top,bottom] of this.level.ropes||[]){
        if(p.y>top+15&&p.y<=bottom+1&&p.x>=x&&p.x<=x+77){p.x=x;p.vx=0}
      }
      if(!k.jump&&p.vy< -560)p.vy+=dt*1850;
      p.vy+=dt*G;p.y+=dt*p.vy;
      const was=p.ground;p.ground=false;
      for(const [a,b,h] of this.level.shelves){
        if(p.x>=a-12&&p.x<=b+12&&lastY<=h+.01&&p.y>=h&&p.vy>=0){
          if(!was&&p.vy>390){fx('land');this.burst(p.x,h,'#eda55c',7,117)}
          p.ground=true;p.y=h;p.vy=0;
          if(!this.arena&&p.x>a+65&&p.x<b-72){
            const x=clamp(p.x,a+80,b-105);
            if(x>this.respawnAt.x+65)this.respawnAt={x,y:h};
          }
          break;
        }
      }
    }
    if(k.attack&&!this.disc&&p.wait<=0)this.throwDisc(k);
    const d=this.disc;
    p.pose=d&&(!d.turned||d.age<d.turn+.045)?(d.up?'up':d.low?'low':!p.ground?'air':'throw'):p.climb?'climb'+(1+(Math.floor(p.y/45)&1)):
      !p.ground?p.vy<0?'jump':'fall':p.low?'crouch':abs(p.vx)>25?'run'+(1+(Math.floor(p.walk/41)%4)):'idle';
    this.stepDisc(dt);
    if(p.y>this.viewY+671)this.die(true);
    const ledge=floorAt(this.level,p.x);
    const target=p.climb?p.y:ledge?ledge[2]:this.viewY+480;
    this.viewY=mix(this.viewY,target-480,1-Math.exp(-8*dt));
    const to=this.arena?this.end-1130:clamp(p.x-421,0,this.end-1130);
    this.cam=mix(this.cam,to,1-Math.exp(-10*dt));
  }
  fire(e,type='fire',slope=0){
    const x=e.x+e.dir*e.w*.37,y=e.y-e.h*.64;
    const speed=(this.arcade?1.12:1)*(type==='fire'?233:type==='hex'?302:346);
    const angle=Math.atan2(this.hero.y-93-y,this.hero.x-x)+slope;
    this.shots.push({x,y,type,r:type==='axe'?26:19,vx:speed*cos(angle),vy:speed*sin(angle),life:5});
    fx('fire');
  }
  enemy(e,dt){
    const p=this.hero,dx=p.x-e.x,dist=abs(dx),s=sign(dx)||1,[l,r,h]=e.floor;
    if(e.type==='wraith'){
      const chase=(this.arcade?215:172)+min(420,-this.left*22);
      e.x+=chase*dt;e.y=mix(e.y,p.y-8,dt*3);e.dir=1;
      if(e.x>p.x+119)e.x=p.x-862;
      return;
    }
    if(e===this.boss&&!this.arena){
      if(p.x<this.end-1075)return;
      this.arena=true;this.powers[4]=min(this.powers[4],.4);Sound.scene('boss',this.round);fx('warning');
      this.shots=[]; this.foes.forEach(other=>{if(other!==e&&other!==this.wraith)other.dead=true});
      this.respawnAt={x:this.end-995,y:h};
    }
    if(dist>1010&&e!==this.boss)return;
    e.t+=dt; e.hot=max(0,e.hot-dt);e.cd-=dt;
    if(e.stun>0){e.stun-=dt;return}
    const mult=this.arcade?1.16:1;
    switch(e.type){
      case 'scuttler':
        if(e.cd<0){e.dir=s;e.cd=.51}
        e.x+=e.dir*mult*211*dt;
        if(e.x<l+35||e.x>r-35)e.dir*=-1;
        break;
      case 'roller':
        if(e.vy===0){e.dir=s;e.vy=-529}
        e.x+=e.dir*174*dt;
        if(e.x<l+41||e.x>r-41)e.dir*=-1;
        break;
      case 'viper':
        if(e.hidden){
          if(dist<515&&e.cd>0)e.cd=min(e.cd,.59);
          if(dist<515&&e.cd<=0){e.hidden=false;e.dir=s;e.act=.9;e.cd=2.15;fx('warning')}
        }else{
          e.act-=dt;
          e.x=e.home+e.dir*210*sin(PI*clamp(e.act/.9,0,1));
          if(e.act<=0){e.hidden=true;e.x=e.home}
        }
        break;
      case 'magma':
        e.dir=s;
        if(e.cd<=0&&dist<691&&abs(p.y-e.y)<330){this.fire(e);e.cd=2.35/mult}
        break;
      case 'drake':
        e.y=h-215-58*sin(3*e.t);e.x-=148*mult*dt;
        if(!e.dropped&&dx>-349&&floorAt(this.level,e.x)){
          e.dropped=true;this.add(e.x,'raider',floorAt(this.level,e.x),{y:e.y,vy:132,cd:1.7});
        }
        if(dx>975)e.dead=true;
        return;
      case 'raider':
        if(e.stack){e.dir=s;return}
        if(e.vy===0){
          e.dir=s;e.vx=e.dir*87;
          if(dist<435&&e.cd<=0){e.vy=-688;e.vx=e.dir*267;e.cd=2.1}
        }
        e.x+=e.vx*dt*mult;break;
      case 'beast':
        if(e.cd<0){e.dir=s;e.cd=2.34;this.fire(e,'axe');e.act=.34}
        if(e.act>0){e.act-=dt;e.x-=e.dir*dt*36}
        else {e.x+=e.dir*(e.cd>1.37?342:64)*dt*mult;if(e.x<l+83||e.x>r-83)e.dir=s}
        break;
      case 'giant':
        if(!e.vy){
          e.dir=s;e.vx=s*63;
          if(e.cd<=0){e.vy=-740;e.vx=s*min(540,dist*1.23);e.cd=2.74}
        }
        e.x+=e.vx*dt;break;
      case 'warlock':{
        e.dir=s;e.y=h-35-34*cos(e.t*2.5);e.x=e.home+52*sin(1.48*e.t);
        if(e.cd<=0){
          e.act++; this.fire(e,'hex');
          if(e.hp<=8){this.fire(e,'hex',.38);this.fire(e,'hex',-.38)}
          if(e.act%3===0){
            this.burst(e.x,e.y-112,'#df74ff',41,380);
            e.home=this.end-(e.home>this.end-538?847:147);
          }else if(e.act%3===2)this.add(e.x,'scuttler',e.floor,{dir:s});
          e.cd=e.hp>6?1.72:1.16;
        }
        break;
      }
    }
    if(e.vy||e.type==='raider'&&e.y<h){
      e.vy+=dt*1850;e.y+=dt*e.vy;
      if(e.y>=h){
        if(e.type==='giant'){
          this.shake=11;this.burst(e.x,h,'#ffa044',36,401);fx('boom');
          for(const dir of [-1,1])this.shots.push({x:e.x,y:h-26,type:'wave',vx:dir*342,vy:0,r:26,life:2.7});
        }
        e.vy=0;e.y=h;
      }
    }
    e.x=clamp(e.x,l+e.w*.35,r-e.w*.35);
  }
  bounce(e){
    const p=this.hero;p.vy=-688;p.ground=false;p.coyote=0;p.climb=null;fx('bounce');
    this.burst(p.x,p.y,'#ffee96');
    if(e){if(this.powers[2])this.hit(e,true);else{e.stun=.91;e.hot=.1}}
  }
  step(dt,k){
    if(this.state!=='run')return;
    if(this.hitStop>0){this.hitStop-=dt;if(k.jumpPressed)this.hero.buffer=.15;return}
    this.time+=dt;this.shake=max(0,this.shake-dt*36);this.flash=max(0,this.flash-dt);
    this.banner-=dt;this.chain-=dt;if(this.toast&&(this.toast.life-=dt)<=0)this.toast=null;
    this.fx=this.fx.filter(f=>{f.x+=dt*f.vx;f.y+=dt*f.vy;if(!f.words&&!f.spark)f.vy+=dt*880;return(f.life-=dt)>0});
    if(this.victory){
      if((this.victory-=dt)<=0)this.finish();
      return;
    }
    const p=this.hero;
    if(this.dying){
      p.vy+=dt*1350;p.y+=dt*p.vy;
      if((this.dying-=dt)<=0){
        if(this.lives<=0){this.state=this.arcade&&this.round===5?'over':'credit';return}
        this.spawn();this.refreshClock();
      }
      return;
    }
    this.powers[4]=max(0,this.powers[4]-dt);this.left-=dt;
    if(this.left<=0&&!this.wraith){
      this.wraith=this.add(p.x-680,'wraith',[0,this.end,p.y]);
      this.note(['The Wraith is coming. Run!','蝕日幽魂來了，快跑！']);fx('warning');
    }
    const prevY=p.y;this.player(dt,k);
    if(this.dying||this.victory)return;
    const ph=p.low?106:174;
    for(let e of this.foes){
      if(e.dead)continue;
      this.enemy(e,dt);
      if(e.dead||e.hidden||e.stun>0||!near(p.x,p.y,52,ph,e))continue;
      if(this.powers[4]&&e.type!=='wraith'){if(!e.hot)this.hit(e,true)}
      else if(p.vy>0&&prevY<=e.y-e.h+30&&e.type!=='wraith'&&!p.ground){
        this.bounce(e);
      }else this.die();
    }
    this.foes=this.foes.filter(e=>!e.dead);
    this.shots=this.shots.filter(s=>{
      if(s.dead||(s.life-=dt)<=0)return false;
      s.x+=dt*s.vx;s.y+=dt*s.vy;
      if(abs(p.x-s.x)<22+s.r&&p.y>s.y-s.r&&p.y-ph<s.y+s.r){
        if(p.vy>0&&prevY<=s.y+6)this.bounce();else this.die();
        return false;
      }return true;
    });
    for(const o of this.loot){
      o.age+=dt;o.vy+=dt*1020;o.y=min(o.base-44,o.y+o.vy*dt);
      if(o.age>.14&&abs(p.x-o.x)<240&&abs(p.y-80-o.y)<246){
        o.x=mix(o.x,p.x,dt*12);o.y=mix(o.y,p.y-80,dt*12);
      }
      if(abs(p.x-o.x)<95&&abs(p.y-85-o.y)<155&&!this.dying)this.collect(o);
    }
    this.loot=this.loot.filter(o=>!o.dead);
    if(!this.boss&&p.x>=this.end-16&&p.ground&&!this.dying)this.finish();
  }
  finish(){
    this.bonus=max(0,Math.ceil(this.left))*25;this.score(this.bonus);
    this.state='clear';this.disc=null;
  }
}
