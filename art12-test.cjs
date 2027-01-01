'use strict';
const fs=require('fs'),assert=require('assert/strict'),vm=require('vm'),B=require('./engine');
const html=fs.readFileSync('index.html','utf8'),eng=fs.readFileSync('engine.js','utf8');
assert(html.includes(eng));assert.equal(require('crypto').createHash('sha256').update(eng).digest('hex'),'e93992637fe5b8e7e9769fb38c5105a6d3d0ab7d0de7f937a9d52d432c084775');assert.equal((html.match(/brumaria\.v1/g)||[]).length,1);
let script=html.slice(html.indexOf('function townSceneFallback('),html.indexOf('function legacySeal('));
let s=B.create(171,0);
const ctx=vm.createContext({B,s,esc:x=>String(x).replace(/[&<>"']/g,'?')});vm.runInContext(script,ctx);
const families=['puerto','valde','puente','bosque','pena'];let checks=0;
for(let i=0;i<5;i++)for(const [state,grain,prosperity,unrest] of [['Hambruna',0,0,100],['Escasez',20,30,55],['Recuperación',40,20,70],['Estable',45,50,12],['Próspero',100,85,12]])for(const fieldBuilt of [0,8]){
 const city=s.city[i];Object.assign(city,{stock:[grain,50,50],prosperity,unrest,fieldBuilt});const before=JSON.stringify(s);
 const out=ctx.townScene(i,city);const suffix=(state==='Hambruna'?'-crisis':'')+(fieldBuilt?'-garden':'');const file='town-'+families[i]+suffix+'.webp';
 assert(out.includes('src="'+file+'"'),[i,state,fieldBuilt]);assert(out.includes(state));assert.equal(JSON.stringify(s),before);assert(out.includes('data-region-photo="1"'));assert(out.includes('region-fallback'));if(fieldBuilt)assert(out.includes('Huerto comunal · +8 grano/día'));assert.equal(B.townState(city),state);checks++;
 if(process.argv.includes('--assets')){const data=fs.readFileSync(file);assert(data.subarray(8,12).toString()==='WEBP');assert(data.length<230000); }
}
console.log('PASS '+checks+' paths for 5 towns × 5 states × garden, exact engine/save keys and fallback');
