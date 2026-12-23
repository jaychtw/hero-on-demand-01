// All artwork uses local space. The HUD, shrine inlays and drops share the same glyphs.
const Relics = (() => {
  const TAU = Math.PI * 2, ink = '#230f1a', umber = '#6e2918', ivory = '#fff5af';
  const colors = ['#44dafa', '#fe4b36', '#7fff7c', '#ff9f1e', '#c683ff', '#5bfcd4', '#ffda76', '#ff96b3'];

  function grad(c,x,y,u,v,...stops) {
    const g = c.createLinearGradient(x,y,u,v);
    stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));
    return g;
  }
  function paint(c,fill,stroke,width) {
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.lineWidth = width; c.strokeStyle = stroke; c.stroke(); }
  }
  function shape(c,p,fill,s,w) {
    c.beginPath(); c.moveTo(p[0],p[1]);
    for (let i=2;i<p.length;i+=2) c.lineTo(p[i],p[i+1]);
    if (fill) c.closePath();
    paint(c,fill,s,w);
  }
  function circle(c,x,y,r,f,s,w) {
    c.beginPath(); c.arc(x,y,r,0,TAU); paint(c,f,s,w);
  }
  function halo(c,x,y,r,color,strength) {
    const g = c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color); g.addColorStop(1,color+'00');
    const a = c.globalAlpha;
    c.globalAlpha *= strength; circle(c,x,y,r,g); c.globalAlpha = a;
  }
  function flare(c,x,y,s) {
    shape(c,[x-s,y,x-s*.17,y-s*.17,x,y-s*1.3,x+s*.17,y-s*.17,x+s,y,
      x+s*.17,y+s*.17,x,y+s*1.3,x-s*.17,y+s*.17],'#ffffdd');
  }
  // Tapered speed lines in the disc plane.
  function ribbon(c,r,a,span,thickness,color) {
    c.beginPath(); c.arc(0,0,r,a,a+span);
    // A short circular inset preserves the curvature even at steep tilts.
    c.arc(0,0,r-thickness,a+span*.72,a+span*.24,true);
    c.closePath(); c.fillStyle=color; c.fill();
  }
  function disc(c,x,y,radius,angle=0,dir=1) {
    if (!(radius>0)) return;
    c.save(); c.translate(x,y); c.scale((dir<0?-1:1)*radius/100,radius/100);
    c.lineJoin='round'; c.rotate(-.42+.045*Math.cos(angle*.81));
    c.scale(1,.53+.033*Math.sin(angle*.57));
    halo(c,0,0,146,'#ffbc28',.68);
    const edge = grad(c,-95,0,95,0,'#ffd18b','#7c2414','#c26a25','#ffdb7b','#7b290d','#3f1920','#f9ba4d');
    const gold = grad(c,-66,-68,68,62,'#ffda84','#fffbcb','#dc812f','#9a431b','#ffdb79','#fffac2','#c86522');
    const bronze = grad(c,-42,-75,42,78,'#d0772d','#ffd282','#d57933','#943612','#da772b');
    circle(c,0,16,95,edge,ink,5);
    // Six broad sweeping teeth behind the decorated brass face.
    c.save(); c.rotate(angle);
    for (let i=0;i<6;i++) {
      c.beginPath(); c.moveTo(73,-36); c.quadraticCurveTo(94,-31,96,0);
      c.quadraticCurveTo(98,26,85,42); c.quadraticCurveTo(100,26,103,8);
      c.quadraticCurveTo(112,58,67,78); c.lineTo(31,62); c.closePath();
      paint(c,gold,ink,3.8);
      shape(c,[89,46,97,39,83,61,75,66],umber);
      c.rotate(TAU/6);
    }
    c.restore();
    circle(c,0,0,89,gold,ink,3.3);
    circle(c,0,0,80,bronze,umber,3);
    circle(c,0,0,75,null,'#fff0a4',1.6);
    c.save(); c.rotate(angle);
    for (let i=0;i<12;i++) {
      const len=i%2 ? 60 : 72;
      shape(c,[-11,-33,0,-len,11,-33,0,-28],gold,umber,3.4);
      shape(c,[0,-len+6,0,-34,8,-34],'#9b471a');
      c.rotate(TAU/12);
    }
    c.restore();
    // Small engraving cuts and displaced rim glints break the radial symmetry.
    c.save(); c.rotate(angle*.65);
    for (let i=0;i<4;i++) {
      ribbon(c,87,0,.6,2.3,'#ffffd8');
      ribbon(c,74,.18,.58,1.9,'#803413');
      c.rotate(TAU/4);
    }
    c.restore();
    circle(c,0,0,36,gold,ink,3.5);
    const cap = c.createRadialGradient(-11,-15,0,0,0,29);
    ['#ffffc6','#ffce6b','#cf7324','#793213'].forEach((s,i)=>cap.addColorStop(i/3,s));
    circle(c,0,0,28,cap,umber,2.7);
    c.beginPath(); c.arc(0,0,21,3.47,4.75); paint(c,null,'#fffad7',4);
    for (let i=0;i<3;i++) {
      const a=-angle*.6+TAU*i/3;
      ribbon(c,108,a,1.58,5.3,'#fffbb6');
      ribbon(c,117,a+.23,1.22,3.1,'#fffffa');
      ribbon(c,127,a+.57,.87,1.8,'#ffdb69');
    }
    c.scale(1,1.6);
    flare(c,58,-41,9+4*Math.cos(angle)); flare(c,-54,44,6-3*Math.cos(angle));
    c.restore();
  }

  function icon(c,index,x,y,size,t=0) {
    if (!(size>0)) return;
    c.save(); c.translate(x,y); c.scale(size/100,size/100);
    c.lineJoin='round'; c.lineCap='round';
    const gold = grad(c,-13,-45,19,45,ivory,'#ffcf56',ivory,'#db7a1a','#ffe894');
    const color = colors[index] || colors[0];
    const gem = grad(c,-25,-34,14,31,'#fffcef',color,color,'#722954');
    const jewel = (p,f=gem) => {
      shape(c,p,f,ink,11); paint(c,f,gold,6); paint(c,null,umber,1.6);
    };
    const markings = (points,col=umber,width=3.5) => shape(c,points,null,col,width);
    const glint = 5+3*Math.cos(3*t+index);
    switch (index) {
      case 0: // Tether Star
        jewel([0,-43,12,-14,43,-13,19,7,28,39,0,21,-28,39,-19,7,-43,-13,-12,-14]);
        shape(c,[0,-34,0,1,-11,-10],'#efffff');
        shape(c,[0,1,33,-10,14,5,21,29],'#1370bb');
        shape(c,[0,1,-21,29,0,15,21,29],'#1949a1');
        flare(c,0,-4,glint+4); break;
      case 1: // Solar Crown
        jewel([-42,-21,-20,-4,0,-33,20,-4,42,-21,31,25,-31,25]);
        shape(c,[-30,16,31,16,30,32,-29,32],gold,ink,4);
        for (const a of [-1,0,1]) {
          circle(c,a*39,a===0?-35:-22,6.5,gold,ink,3);
          circle(c,a*19,24,3,'#bd1f39',umber,2);
        }
        shape(c,[0,-15,9,-1,0,11,-9,-1],gold,umber,3); flare(c,0,-3,glint); break;
      case 2: // Sand Fang
        c.rotate(.36);
        jewel([-23,-21,24,-21,19,10,5,32,-18,42,-6,19,-5,3],
          grad(c,-22,-8,17,13,'#8be790','#fffff1','#d2ffbf','#5caa6d'));
        jewel([-26,-35,-17,-41,17,-41,26,-34,24,-15,-24,-15]);
        shape(c,[0,-38,10,-28,0,-19,-10,-28],'#14774a',ivory,3);
        flare(c,-14,-31,glint); break;
      case 3: // Zenith Sun
        c.rotate(t*.31);
        for(let i=0;i<8;i++){
          shape(c,[-11,-21,0,i%2===0?-44:-38,11,-21],gold,ink,3.5);
          c.rotate(Math.PI/4);
        }
        circle(c,0,0,24,gem,ink,8); paint(c,null,gold,4);
        circle(c,0,0,14,'#ff6f0d','#bb300e',3);
        flare(c,-5,-5,glint+5); break;
      case 4: // Relic Cross
        jewel([-15,-41,15,-41,11,-16,37,-20,37,9,11,6,15,41,-15,41,-11,6,-37,9,-37,-20,-11,-16]);
        shape(c,[0,-24,16,-5,0,16,-16,-5],'#7024c4',gold,4);
        flare(c,0,-6,glint+4); break;
      case 5: // Painted clay jar
        jewel([-14,-30,14,-30,15,-19,28,-8,29,13,19,33,16,39,-16,39,-19,33,-29,13,-28,-8,-15,-19],
          grad(c,-29,2,27,5,'#ad4c20','#f8984e','#ffd59f','#d06232','#8c3019'));
        shape(c,[-22,-39,22,-39,20,-27,-20,-27],gold,ink,4);
        shape(c,[-28,-5,28,-5,26,13,-26,13],gem,umber,3);
        markings([-23,0,-11,10,0,0,11,10,23,0]); markings([-16,25,16,25]);
        flare(c,-12,-14,glint); break;
      case 6: // Carved comb
        c.rotate(-.45);
        for(let i=-3;i<=3;i++)
          shape(c,[i*11-5,0,i*11+5,0,i*11,34],ivory,ink,3);
        jewel([-37,1,-37,-13,-24,-17,0,-28,24,-17,37,-13,37,1]);
        markings([-24,-8,0,-16,24,-8]); circle(c,0,-12,6,'#1ca597',ink,3);
        flare(c,4,-16,glint); break;
      case 7: // Recipe tablet
        c.rotate(.18);
        jewel([-29,-29,-19,-39,20,-39,29,-30,29,38,-29,38],
          grad(c,-24,-36,25,37,'#ffd58f','#ff9973','#b75947'));
        shape(c,[-17,-25,-4,-16,-17,-7],'#7d2829'); markings([5,-23,16,-23,5,-11,16,-11]);
        markings([-17,0,17,0]); markings([-17,12,-7,12,-7,25]); markings([4,25,4,12,17,12,17,25]);
        flare(c,-18,-29,glint); break;
    }
    c.restore();
  }

  function stone(c,index,x,feetY,t=0) {
    c.save(); c.translate(x,feetY); c.lineJoin='round';
    const color=colors[index]||colors[0], glow=.78+.19*Math.sin(t*3+x);
    const stoneFace=grad(c,-26,-90,21,-10,'#ffc57f','#dc8852','#ac5230','#7d392a');
    const slab=(p,f,s=ink,w=2.6)=>shape(c,p,f,s,w);
    // Chipped sandstone, cream cut edges and a dark return on the right.
    slab([-26,-12,-28,-85,-9,-104,8,-104,28,-86,28,-13],'#76362a');
    slab([-27,-13,-28,-85,-9,-104,2,-104,21,-85,20,-15],stoneFace);
    slab([-27,-85,-9,-103,0,-103,19,-85], '#ffd090',umber,1.5);
    slab([-27,-86,-21,-79,-20,-21,-26,-14],'#ffc682',umber,1.5);
    slab([-18,-81,13,-81,17,-77,17,-30,12,-25,-17,-25,-23,-30,-23,-75],'#44212a','#6b2b22',3);
    slab([-19,-77,11,-77,14,-74,14,-31,11,-28,-16,-28,-20,-31,-20,-74],'#201523','#ffa75b',1.7);
    slab([-11,-91,-5,-98,2,-91,-5,-86],color,umber,2);
    slab([-4,-97,-5,-88,-9,-91],'#fff0a4',null);
    slab([-26,-72,-19,-67,-24,-63,-16,-56,-27,-63],'#652723',null);
    slab([28,-56,21,-51,25,-45,17,-39,21,-45,18,-52],'#3a1720',null);
    slab([-33,-13,-27,-21,26,-21,33,-14,33,-8,-33,-8],stoneFace);
    slab([-36,-1,-35,-10,-30,-13,29,-13,36,-8,36,-1],'#813627');
    slab([-35,-9,-31,-13,27,-13,23,-8,-35,-7],'#ffc57f',null);
    for (const i of [-1,0,1])
      slab([i*13-8,-17,i*13-3,-14,i*13+2,-17,i*13-3,-20],color,umber,1.3);
    slab([-31,-9,-26,-10,-13,-9,-21,-8],'#ffe5ac',null);
    slab([-16,-93,-15,-88,-22,-88],'#dc7a45',null);
    slab([-18,-94,-20,-88,-10,-95,-14,-95],'#ffe4a6',null);
    slab([14,-94,21,-86,25,-84,17,-91],'#bf7040',null);
    slab([26,-80,23,-75,23,-79],'#c07350',null);
    slab([28,-76,23,-68,27,-71],'#442027',null);
    slab([28,-72,23,-64,27,-66],'#442027',null);
    slab([-28,-57,-23,-49,-27,-51],'#8c3b28',null);
    slab([-26,-48,-23,-47,-25,-40],'#ffde95',null);
    slab([-26,-36,-24,-40,-23,-35],'#984326',null);
    slab([20,-2,25,-8,31,-9,27,-2],'#3d1f23',null);
    halo(c,-3,-53,39,color,glow*.79);
    icon(c,index,-3,-53,36,t);
    c.restore();
  }
  return {disc,icon,stone};
})();
