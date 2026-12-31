const fs=require('node:fs'),path=require('node:path');
const d=__dirname;
const read=f=>fs.readFileSync(path.join(d,f),'utf8');
const assets=Object.fromEntries(fs.readdirSync(path.join(d,'assets')).filter(x=>x.endsWith('.webp')).map(f=>[f.slice(0,-5),'data:image/webp;base64,'+fs.readFileSync(path.join(d,'assets',f)).toString('base64')]));
const modules=['mesh.mjs','expanded-sitters.mjs','calibration.mjs','grooming.mjs','face.mjs','finish.mjs'].map(f=>read(f).replace(/^import .*;\s*$/gm,'').replace(/^export /gm,'')).join('\n');
const app=read('app.mjs').replace(/^import .*;\s*$/gm,'').replace('const ASSETS={};','const ASSETS='+JSON.stringify(assets)+';');
const html=read('index.html').replace('<script type="module" src="app.mjs"></script>','<script type="module">'+modules+'\n'+app+'</script>');
fs.writeFileSync(process.argv[2]||path.join(d,'PE4-review.html'),html);
