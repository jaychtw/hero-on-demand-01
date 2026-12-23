// Build the portable edition with Node alone. All referenced assets stay local.
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root,file),'utf8');
const embed = name => {
  const data = fs.readFileSync(path.join(root,'assets',name));
  return 'data:image/'+path.extname(name).slice(1)+';base64,'+data.toString('base64');
};
const html=read('index.html')
 .replace('<link rel="stylesheet" href="assets/kalahan-tc.css">',()=>'<style>/*'+read('assets/NotoSansTC-OFL.txt')+'*/'+read('assets/kalahan-tc.css')+'</style>')
 .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css')+'</style>')
 .replace(/<script src="([^"]+)"><\/script>/g,(_,file)=>{
    let s=read(file);
    if(file==='src/main.js'){
      s=s.replace(/'(\w+\.(?:webp|png))'/g,(_,name)=>"'"+embed(name)+"'")
         .replace("img.src='assets/'+name","img.src=name");
    }
    return '<script>'+s+'</script>';
 });
if(html.includes('src="src/')||html.includes("img.src='assets/'")||html.split('data:image/png;base64,').length<2)throw Error('Incomplete bundle');
const out=path.join(root,'dist');
fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,'Hero-on-Demand-01.html'),html);
