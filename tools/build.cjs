// Build the portable edition with Node alone. All referenced assets stay local.
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root,file),'utf8');
const embed = name => {
  const compact=path.join(root,'assets','compact',path.parse(name).name+'.webp');
  const asset=name==='sky.webp'?path.join(root,'assets',name):compact;
  name=path.basename(asset);
  const data=fs.readFileSync(asset);
  return 'data:image/'+path.extname(name).slice(1)+';base64,'+data.toString('base64');
};
const html=read('index.html')
 .replace('<link rel="stylesheet" href="assets/kalahan-tc.css">',()=>'<style>/*'+read('assets/NotoSansTC-OFL.txt')+'*/'+read('assets/kalahan-tc.css')+'</style>')
 .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css')+'</style>')
 .replace(/<script src="([^"]+)"><\/script>/g,(_,file)=>{
    let s=read(file);
    if(file==='src/main.js'){
      s=s.replace(/'(\w+\.(?:webp|png))'/g,(_,name)=>"'"+embed(name)+"'");
    }
    return '<script>'+s+'</script>';
 });
if(html.includes('src="src/')||html.includes('<link rel="stylesheet"')||html.split('data:image/webp;base64,').length!==8)throw Error('Incomplete bundle');
if(/<script[^>]+src=/.test(html))throw Error('A script was left external');
const out=path.join(root,'dist');
fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,'Hero-on-Demand-01.html'),html);
