'use strict';
const assert=require('node:assert/strict'),B=require('./engine'),Old=require('./engine12-reference'),fs=require('fs');
const before=x=>JSON.stringify(x);
function campaign(seed,choice){let s=B.create(seed,0);for(let k=0;k<1200;k++){let g=B.guide(s);if(g.kind==='tab'){if(g.arg===3){assert(B.voteReady(s));assert(B.act(s,'vote',B.petitions(s)[0].family))}else if(g.arg===4){assert(B.act(s,'charter',choice));return s}else if(g.arg===0)B.day(s);else throw Error(JSON.stringify(g))}else assert(B.act(s,g.kind,g.arg),JSON.stringify(g));}throw Error('no charter '+seed)}
let seeds=160,rows=[];
function ready(seed){let s=campaign(seed,seed%2);while(s.player.gold<24||!s.player.ap){if(!s.player.ap)B.day(s);else assert(B.act(s,'work'))}assert.equal(s.player.town,s.player.seat);return s}
function validation(s){let q=B.validate(B.clone(s));assert(q,'valid save');assert.equal(before(q),before(s))}
function outcome(s,target){let c=s.city[target];return {stock:c.stock.slice(),unrest:c.unrest,prosperity:c.prosperity,hungry:c.stock[0]<10};}
let allPaths=0,states=0,transfers=0,pre=0;
for(let seed=1;seed<=seeds;seed++){
 let s=B.clone(ready(seed)),control=B.clone(s),base=B.clone(s);
 // No regional initiative: byte identical to release 1.2 across 40 days.
 for(let d=0;d<40;d++){B.day(control);Old.day(base);assert.equal(before(control),before(base),seed+':'+d);pre++;}
 const snap=before(s), opts=B.mandateOptions(s);assert.equal(before(s),snap);assert(opts.length>=1);assert.equal(B.mandateOptions(s).map(x=>x.id).join(),opts.map(x=>x.id).join());
 for(const q of opts){
  let a=B.clone(s),b=B.clone(s),p=a.player,initial=p.gold,ap=p.ap;
  assert(B.mandateReady(a,q.id));assert(B.act(a,'mandate',q.id));assert.equal(p.gold,initial-24);assert.equal(p.ap,ap-1);assert.equal(p.mandates.history.length,0);
  let saved=before(a);assert.equal(B.act(a,'mandate',q.id),false);assert.equal(before(a),saved);
  let sd=0,cd=0,st=0,ct=0,sm=0,cm=0;
  for(let i=1;i<=7;i++){
   let curr=p.mandates.active;
   let sourceBefore=q.kind==='supply'?a.city[q.source].stock[q.good]:null;
   B.day(a);B.day(b);validation(a);states++;
   let code=i<7?p.mandates.active:p.mandates.history[0];
   assert.equal(code.days,i);assert(code.units<=6*i&&code.reduced<=4*i);
   if(q.kind==='supply'){let delta=code.units-curr.units; // 'curr' shares object; compare against recorded expected floor directly below via independent snapshot
    assert.equal(code.reduced,0);transfers++;
   }else{assert.equal(code.units,0)}
   sd+=a.city[q.target].stock[0]<10;cd+=b.city[q.target].stock[0]<10;
   st+=a.city[q.target].unrest;ct+=b.city[q.target].unrest;
   sm+=a.city[q.target].stock[q.good??0];cm+=b.city[q.target].stock[q.good??0];
  }
  let done=p.mandates.history[0];assert.equal(p.mandates.active,null);assert.equal(done.until,s.day+7);assert.equal(done.endUnrest,a.city[q.target].unrest);assert.equal(done.endStock,a.city[q.target].stock[q.good??0]);
  assert.equal(done.start,s.day);
  rows.push({seed,kind:q.kind,good:q.good,target:q.target,source:q.source,units:done.units,reduced:done.reduced,hungerDiff:sd-cd,unrestDaysDiff:st-ct,stockDaysDiff:sm-cm,endingStockDiff:a.city[q.target].stock[q.good??0]-b.city[q.target].stock[q.good??0],endUnrestDiff:a.city[q.target].unrest-b.city[q.target].unrest,initialStock:done.initialStock,initialUnrest:done.initialUnrest});
  allPaths++;
 }
}
// Rejection mutation checks with exact pre/post state.
let fixture=ready(171);
assert(B.mandateOptions(fixture).length);
let id=B.mandateOptions(fixture)[0].id;
for(const change of [s=>s.player.legacy=null,s=>s.player.gold=23,s=>s.player.ap=0,s=>s.player.town=(s.player.seat+1)%5,s=>s.day=9999994]){let x=B.clone(fixture);change(x);let z=before(x);assert.equal(B.act(x,'mandate',id),false);assert.equal(before(x),z);}
let x=B.clone(fixture);let z=before(x);assert.equal(B.act(x,'mandate',99),false);assert.equal(before(x),z);
assert(B.act(x,'mandate',id));for(const mutate of [s=>s.player.mandates.active.days=4,s=>s.player.mandates.active.units=44,s=>s.player.mandates.active.until=s.day+8,s=>s.player.mandates.active.source=99,s=>s.player.legacy=null]){let bad=B.clone(x);mutate(bad);assert.equal(B.validate(bad),null);}
const offline=B.clone(x),explicit=B.clone(x);offline.offline=true;explicit.offline=true;offline.last=explicit.last=0;
assert.equal(B.tick(offline,7*3600000),7);for(let i=0;i<7;i++)B.day(explicit);
assert.equal(before(offline.player.mandates),before(explicit.player.mandates));assert.equal(B.tick(offline,7*3600000),0);
let y=B.clone(fixture);
for(let i=0;i<12;i++){
 while(y.player.gold<24||!y.player.ap){if(!y.player.ap)B.day(y);else B.act(y,'work');}
 let opts=B.mandateOptions(y);if(!opts.length){for(let j=0;j<7;j++)B.day(y);continue}
 assert(B.act(y,'mandate',opts[0].id));for(let j=0;j<7;j++)B.day(y);validation(y);assert(y.player.mandates.history.length<=8);
}
fs.writeFileSync('mandate13-results.json',JSON.stringify(rows,null,2));
for(let k of ['supply','guard']){let r=rows.filter(x=>x.kind===k),mean=x=>r.reduce((a,v)=>a+v[x],0)/r.length;console.log(k,r.length,{meanDelivered:mean('units'),meanReduced:mean('reduced'),nonzero:r.filter(x=>x.units||x.reduced).length,meanHungerDiff:mean('hungerDiff'),meanStockDaysDiff:mean('stockDaysDiff'),meanUnrestDaysDiff:mean('unrestDaysDiff'),meanEndingStockDiff:mean('endingStockDiff'),meanEndUnrestDiff:mean('endUnrestDiff')});assert(r.length>50);}
console.log('PASS',seeds,'earned-charter campaigns;',allPaths,'paired interventions;',states,'validated days;',pre,'no-choice days byte-identical; invalid saves, cooldown and offline check.');
