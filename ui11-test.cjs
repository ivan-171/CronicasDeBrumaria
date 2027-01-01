'use strict';
const fs=require('fs'),vm=require('vm'),A=require('assert/strict'),B=require('./engine'),Old=require('./engine10-reference');
const html=fs.readFileSync('index.html','utf8'),source=fs.readFileSync('engine.js','utf8');A(html.includes(source));
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
function harness(raw){
 let maps=new Map([['brumaria.v1',JSON.stringify(raw)]]),els={},events={},scroll=[],el=id=>els[id]??={innerHTML:'',textContent:'',checked:false,scrollIntoView(o){scroll.push({id,...o})},onclick:null,onchange:null};
 const doc={getElementById:el,addEventListener:(name,fn)=>events[name]=fn,createElement:()=>({click(){}})};
 const ctx=vm.createContext({document:doc,localStorage:{setItem:(k,v)=>maps.set(k,v),getItem:k=>maps.get(k)||null},matchMedia:()=>({matches:true}),console,confirm:()=>true,alert:()=>{throw Error('alert')},setTimeout:()=>0,clearTimeout(){}});
 vm.runInContext(script,ctx);
 function click(dataset){events.click({target:{closest:()=>({dataset})}})}
 return {el,click,scroll,read:()=>JSON.parse(maps.get('brumaria.v1')),rest:()=>el('rest').onclick()};
}
let s=Old.create(1,0),h=harness(s),a=JSON.stringify(h.read());
h.click({town:'4'});A.match(h.el('mapHint').textContent,/Para llegar a Peñalumbre, pasa primero por Puentegris/);A.equal(JSON.stringify(h.read()),a);
h.click({guide:'tab',arg:'0'});A.equal(h.scroll.at(-1).id,'townTabs');A.match(h.el('panel').innerHTML,/Encargo por escasez/);
h.el('historyJump').onclick();A.equal(h.scroll.at(-1).id,'folio');A.equal(JSON.stringify(h.read()),a);
h.click({town:'2'});A.equal(h.read().player.town,2);A.equal(h.read().player.gold,22);A.equal(h.read().player.ap,1);
s=Old.create(1,0);s.player.gold=0;h=harness(s);a=JSON.stringify(h.read());h.click({town:'2'});A.match(h.el('mapHint').textContent,/cuesta 2 monedas/);A.equal(JSON.stringify(h.read()),a);
s.player.gold=24;s.player.ap=0;h=harness(s);a=JSON.stringify(h.read());h.click({town:'2'});A.match(h.el('mapHint').textContent,/no quedan acciones/);A.equal(JSON.stringify(h.read()),a);
function council(){let s=Old.create(11,0),p=s.player;s.day=17;p.property=true;p.home=1;p.career='Mercader jurado';p.town=1;p.gold=90;p.rep=34;p.contacts[s.city[1].leader]=50;p.completed=3;p.favors=2;s.city[1].votes=1;s.city[1].lastVote=15;return s}
s=council();h=harness(s);A.match(h.el('guide').innerHTML,/Prepara el huerto/);A.match(h.el('guide').innerHTML,/40\/40% confianza/);A.match(h.el('guide').innerHTML,/Explorar el pueblo/);
h.click({guide:'buy',arg:'1'});A.equal(h.read().player.goods[1],1);h.click({guide:'buy',arg:'1'});A.equal(h.read().player.goods[1],2);h.rest();h.click({guide:'buy',arg:'2'});A.equal(h.read().player.goods[2],1);h.click({guide:'field',arg:'0'});A.equal(h.read().city[1].fieldBuilt,18);A.equal(h.read().player.rep,42);A(h.read().player.gold>=12);A.equal(h.read().player.ap,0);
s=council();s.day=22;h=harness(s);A.match(h.el('guide').innerHTML,/Las casas esperan tu voto/);h.click({guide:'tab',arg:'3'});A.equal(h.scroll.at(-1).id,'townTabs');const panel=h.el('panel').innerHTML;A(panel.indexOf('Debate de esta semana')<panel.indexOf('El consejo de las tres casas'));A(panel.indexOf('data-k="vote"')<panel.indexOf('El consejo de las tres casas'));h.click({k:'vote',x:String(B.petitions(s)[0].family)});A.equal(h.read().city[1].votes,2);
s=council();for(const [label,modify] of [['too little time',x=>{x.day=21;x.player.ap=1}],['reserve vote',x=>{x.player.gold=28}],['missing wood',x=>{x.city[1].stock[1]=0}],['already built',x=>{x.city[1].fieldBuilt=14}],['no vote yet',x=>{x.city[1].votes=0;x.city[1].lastVote=0}]]){let z=B.clone(s);modify(z);let g=B.guide(z);A(!['buy','field'].includes(g.kind),label)}
s=council();s.day=25;s.player.career='Consejero';s.player.seat=1;s.player.favors=10;[0,1,2,3].forEach(i=>s.city[i].fieldBuilt=20);h=harness(s);A.match(h.el('guide').innerHTML,/3\/3 huertos · 6\/6 favores/);A(!/4\/3 huertos|10\/6 favores/.test(h.el('guide').innerHTML));
console.log('PASS voluntary garden guidance, preserved funds and deadline, no changes to rules; vote order; map navigation messages without save mutation; direct return and progress indicators');
