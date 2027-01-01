'use strict';
const B=require('./engine12-reference'),assert=require('node:assert/strict');
function campaign(seed,choice){let s=B.create(seed,0);for(let k=0;k<1200;k++){let g=B.guide(s);if(g.kind==='tab'){if(g.arg===3){assert(B.voteReady(s));assert(B.act(s,'vote',B.petitions(s)[0].family))}else if(g.arg===4){assert(B.act(s,'charter',choice));return s}else if(g.arg===0){B.day(s)}else throw Error(JSON.stringify(g))}else assert(B.act(s,g.kind,g.arg),JSON.stringify(g));}throw Error('no charter '+seed)}
function options(s){
 let relief=[],security=[];
 for(let i=0;i<5;i++){const c=s.city[i];for(let g=0;g<3;g++){
  if(c.stock[g]<B.desired[g]-8)for(const j of B.towns[i].adj)if(s.city[j].stock[g]>=B.desired[g]+10)relief.push({src:j,city:i,g});
 }
 if(c.unrest>=20)security.push(i);
 }
 return {relief,security};
}
function median(a){a.sort((x,y)=>x-y);return a[Math.floor(a.length/2)]}
let rows=[];
for(let seed=1;seed<=120;seed++){
 let s=campaign(seed,seed%2),init=B.clone(s),days=90;
 let hunger=0,unrest=0,shortage=0,plans=0,both=0,work=0,gold=s.player.gold,first=options(s);
 for(let d=0;d<days;d++){
  const o=options(s);hunger+=s.city.filter(c=>c.stock[0]<10).length;unrest+=s.city.filter(c=>c.unrest>=55).length;shortage+=s.city.filter(c=>c.stock[0]<35).length;if(o.relief.length||o.security.length)plans++;if(o.relief.length&&o.security.length)both++;
  for(let j=0;j<s.player.ap;j++){} // actually act until exhausted
  while(s.player.ap>0){assert(B.act(s,'work'));work++}
  B.day(s);
 }
 rows.push({seed,choice:init.player.legacy.choice,charterDay:init.day,initialGold:gold,initialRelief:first.relief.length,initialSecurity:first.security.length,hunger,unrest,shortage,plans,both,work,goldEnd:s.player.gold,repEnd:s.player.rep,guide:B.guide(s).title,stagnant:B.guide(s).kind==='tab'&&B.guide(s).arg===4});
 if(seed===1)require('fs').writeFileSync('legacy_fixture_seed1.json',JSON.stringify(init));
}
require('fs').writeFileSync('postlegacy-audit.json',JSON.stringify(rows,null,2));
for(let ch of ['harvest','roads']){let r=rows.filter(x=>x.choice===ch);let mean=k=>r.reduce((a,v)=>a+v[k],0)/r.length;console.log(ch,r.length,{charter:median(r.map(x=>x.charterDay)),initialGold:median(r.map(x=>x.initialGold)),goldEnd:median(r.map(x=>x.goldEnd)),initialMandates:r.filter(x=>x.initialRelief+x.initialSecurity>0).length,daysPlans:mean('plans'),daysBoth:mean('both'),hungerTownDays:mean('hunger'),scarcityTownDays:mean('shortage'),tenseTownDays:mean('unrest'),stagnant:r.filter(x=>x.stagnant).length});}
