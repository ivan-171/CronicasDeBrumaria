const fs=require('fs'),vm=require('vm'),A=require('assert/strict'),B=require('./engine'),Old=require('./engine09-reference');
const html=fs.readFileSync('index.html','utf8'),source=fs.readFileSync('engine.js','utf8');A(html.includes(source));
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]);A.equal(scripts.length,1);
function harness(raw){
 let maps=new Map([['brumaria.v1',JSON.stringify(raw)]]),els={},events={},el=id=>els[id]??={innerHTML:'',textContent:'',checked:false,scrollIntoView(){},onclick:null,onchange:null};
 const doc={getElementById:el,addEventListener:(name,fn)=>events[name]=fn,createElement:()=>({click(){}})};
 const ctx=vm.createContext({document:doc,localStorage:{setItem:(k,v)=>maps.set(k,v),getItem:k=>maps.get(k)||null},matchMedia:()=>({matches:true}),console,confirm:()=>true,alert:()=>{throw new Error('unexpected alert')},setTimeout:()=>0,clearTimeout(){}});
 vm.runInContext(scripts[0],ctx);
 function click(dataset){events.click({target:{closest:()=>({dataset})}})}
 return {el,click,read:()=>JSON.parse(maps.get('brumaria.v1')),rest:()=>el('rest').onclick()};
}
let early=Old.create(42,0),x=harness(early);A.match(x.el('guide').innerHTML,/Tu primer encargo/);A(!x.el('right').innerHTML.includes('>Legado</button>'));A.equal(x.read().player.legacy,null);A.equal(x.el('charterRoutes').innerHTML,'');
function fixture(){let s=Old.create(42,0),p=s.player;s.day=25;p.property=true;p.home=1;p.career='Consejero';p.seat=1;p.town=1;p.gold=85;p.rep=60;p.favors=6;p.completed=3;[0,1,2].forEach(i=>s.city[i].fieldBuilt=5+i);return s}
for(let c of [0,1]){
 let old=fixture(),h=harness(old),p=h.read().player;A.equal(p.legacy,null);A.match(h.el('guide').innerHTML,/Tu carta espera el sello/);h.click({guide:'tab',arg:'4'});A.match(h.el('panel').innerHTML,/Tu carta regional/);A.match(h.el('panel').innerHTML,/3\/3/);A.match(h.el('panel').innerHTML,/6\/6/);
 h.click({k:'charter',x:String(c)});let saved=h.read();A.equal(saved.player.legacy.choice,B.charterOptions[c].id);A.match(h.el('panel').innerHTML,/CRÓNICA COMPLETADA/);A.match(h.el('guide').innerHTML,/Legado completo/);
 A.equal(saved.player.gold,85);A.equal(saved.player.ap,1);
 A.equal((h.el('charterRoutes').innerHTML.match(/<path /g)||[]).length,c===1?6:0);
 if(c===1)A.match(h.el('mapHint').textContent,/1 moneda/);else A.match(h.el('panel').innerHTML,/\+11 grano\/día/);
 h.click({k:'charter',x:String(1-c)});A.equal(h.read().player.legacy.choice,B.charterOptions[c].id);A.equal(h.read().player.ap,1);
 h.click({tab:'0'});A.match(h.el('panel').innerHTML,c===0?/\+11 granos diarios/:/1 moneda · carta/);h.click({k:'travel',x:'0'});A.equal(h.read().player.gold,c===1?84:83);h.rest();A.equal(h.read().day,26);A.equal(h.read().player.legacy.day,25);
 let re=harness(h.read());A.equal(re.read().player.legacy.choice,B.charterOptions[c].id);A.match(re.el('guide').innerHTML,/Tu legado está escrito/);re.click({guide:'tab',arg:'4'});A.match(re.el('panel').innerHTML,/CRÓNICA COMPLETADA/);
}
console.log('PASS embedded UI migration, visibility, both final choices, map routes, exact fees, no double claim, continuing saved state');
