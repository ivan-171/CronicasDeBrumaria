'use strict';
const A=require('assert/strict'),B=require('./engine'),Old=require('./engine09-reference');
const state=x=>JSON.stringify(x);
const valid=s=>A(B.validate(B.clone(s)));
function matured(seed=42){
 let s=B.create(seed,0),p=s.player;
 p.property=true;p.home=1;p.career='Consejero';p.seat=1;p.town=1;p.gold=100;p.rep=60;p.favors=6;p.completed=3;
 s.city[0].fieldBuilt=1;s.city[1].fieldBuilt=1;s.city[2].fieldBuilt=1;
 return s;
}
let attempts=0,rejections=0;
for(let i=1;i<=100;i++){
 let s=Old.create(i,0);for(let j=0;j<5;j++)Old.day(s);
 let original=Old.clone(s),m=B.validate(B.clone(s));A(m);A.equal(m.player.legacy,null);delete m.player.legacy;A.deepEqual(m,original,'migration changes no other field');
}
for(const choice of [0,1]){
 let s=matured(),p=s.player,gold=p.gold;
 A(B.legacyReady(s));A(B.act(s,'charter',choice));A.equal(p.gold,gold);A.equal(p.ap,1);A.equal(p.legacy.choice,B.charterOptions[choice].id);A.equal(p.legacy.day,s.day);A(!B.legacyReady(s));A.equal(B.legacyState(s).gardens,3);A.equal(B.legacyState(s).favors,6);
 let after=state(s);A(!B.act(s,'charter',1-choice));A.equal(state(s),after);valid(s);
 B.day(s);A.equal(p.ap,2);A(B.act(s,'work'));A(B.act(s,'travel',0));A.equal(p.town,0);valid(s);
 let clone=B.validate(B.clone(s));A.equal(state(clone),state(s));
 for(let i=0;i<5;i++){
  A.equal(B.fieldYield(s,i),s.city[i].fieldBuilt?(choice===0?11:8):0);
  for(let j of B.towns[i].adj)A.equal(B.travelCost(s,j,i),choice===1&&s.city[i].fieldBuilt&&s.city[j].fieldBuilt?1:2);
 }
 attempts++;
}
for(const [name,change] of [
 ['not counselor',s=>{s.player.career='Mercader jurado';s.player.seat=null}],
 ['too few fields',s=>s.city[2].fieldBuilt=0],
 ['too few favors',s=>s.player.favors=5],
 ['not seat',s=>s.player.town=0],
 ['no actions',s=>s.player.ap=0],
 ['invalid charter',s=>{}],
]){let s=matured();change(s);let before=state(s);A.equal(B.act(s,'charter',name==='invalid charter'?2:0),false,name);A.equal(state(s),before,name);rejections++}
for(const [change,desc] of [
 [s=>s.player.legacy={choice:'other',day:1},'unknown'],
 [s=>s.player.legacy={choice:'roads',day:2},'future'],
 [s=>{s.player.legacy={choice:'harvest',day:1};s.city[2].fieldBuilt=0},'fewer gardens'],
 [s=>{s.player.legacy={choice:'harvest',day:1};s.player.favors=5},'fewer favors'],
]){let s=matured();change(s);A.equal(B.validate(B.clone(s)),null,desc);rejections++}
// Paired worlds: with charter, only stated field output changes; same seed and RNG on identical day.
let gains=0;for(let seed=1;seed<=200;seed++){
 let a=matured(seed),b=B.clone(a);a.player.legacy={choice:'harvest',day:1};a.city.forEach(c=>c.stock[0]=40);b.city.forEach(c=>c.stock[0]=40);B.day(a);B.day(b);
 A.equal(a.rng,b.rng);
 for(let i=0;i<5;i++){let delta=a.city[i].stock[0]-b.city[i].stock[0];if(a.city[i].fieldBuilt){A(delta>=0&&delta<=3);gains+=delta}else A.equal(delta,0)}
 valid(a);valid(b);
}
A(gains>1500,'harvest charter adds regional supply');
let feeChecks=0;
for(let seed=1;seed<=50;seed++)for(let from=0;from<5;from++)for(let to of B.towns[from].adj){
 let a=matured(seed),b=B.clone(a);a.player.legacy={choice:'roads',day:1};a.player.town=b.player.town=from;let cost=B.travelCost(a,to);A(B.act(a,'travel',to));A(B.act(b,'travel',to));A.equal(a.player.gold-b.player.gold,2-cost);A.equal(a.player.ap,b.player.ap);A.equal(a.player.town,to);feeChecks++;
}
// Guide follows actual rule actions (no save mutation). Simulate from earned counselor
// milestone and from fresh saves; no rich-fixture claim presented as a human playthrough.
let days=[],steps=0,failed=[],full=[],fullSteps=0;
function drive(s,limit,choice){let p=s.player,stageDays={};for(let k=0;k<limit;k++){
 let before=state(s),g=B.guide(s);A.equal(state(s),before);A(g.detail&&g.title&&g.label);
 if(g.kind==='tab'){
  if(g.arg===3){A(B.voteReady(s));A(B.act(s,'vote',B.petitions(s)[0].family))}
  else if(g.arg===4){A(B.legacyReady(s));A(B.act(s,'charter',choice));valid(s);return {day:s.day,steps:k+1,stageDays}}
  else if(g.arg===0){A(B.act(s,'rest'))}else throw Error(JSON.stringify(g))
 }else A(B.act(s,g.kind,g.arg),JSON.stringify({day:s.day,g,p}));
 if(!stageDays.home&&p.property)stageDays.home=s.day;
 if(!stageDays.guild&&['Mercader jurado','Consejero'].includes(p.career))stageDays.guild=s.day;
 if(!stageDays.council&&p.career==='Consejero')stageDays.council=s.day;
 if(k%10===0)valid(s);
 }
 return null;
}
for(let seed=1;seed<=200;seed++){
 let s=B.create(seed,0),p=s.player;
 p.property=true;p.home=1;p.career='Consejero';p.seat=1;p.gold=seed%2===0?65:0;p.rep=52;p.completed=3;p.favors=seed%4;p.town=seed%5;
 let r=drive(s,600,seed%2);if(!r){failed.push({seed,day:s.day,g:B.guide(s),p:s.player,fields:B.legacyState(s)});continue;}days.push(r.day);steps+=r.steps;
}
A.equal(failed.length,0,JSON.stringify(failed.slice(0,3)));
for(let seed=1;seed<=100;seed++){
 let s=B.create(seed,0),r=drive(s,1200,seed%2);if(!r){failed.push({seed,day:s.day,g:B.guide(s),p:s.player,fields:B.legacyState(s)});continue}full.push(r);fullSteps+=r.steps;
}
A.equal(failed.length,0,JSON.stringify(failed.slice(0,3)));
console.log('PASS legacy migration, two permanent charters, exact rejections and continued saves',{attempts,rejections,gains,feeChecks,legacySeeds:days.length,minDays:Math.min(...days),maxDays:Math.max(...days),steps,fullSeeds:full.length,fullMin:Math.min(...full.map(x=>x.day)),fullMax:Math.max(...full.map(x=>x.day)),fullSteps,homeMin:Math.min(...full.map(x=>x.stageDays.home)),homeMax:Math.max(...full.map(x=>x.stageDays.home)),guildMin:Math.min(...full.map(x=>x.stageDays.guild)),guildMax:Math.max(...full.map(x=>x.stageDays.guild)),councilMin:Math.min(...full.map(x=>x.stageDays.council)),councilMax:Math.max(...full.map(x=>x.stageDays.council))})
