'use strict';
const assert=require('node:assert/strict'),Old=require('./engine10-reference'),B=require('./engine');
function drive(E,seed,choice){
 const s=E.create(seed,0),p=s.player,counts={},stages={},byStage={},visited=new Set();let fieldAt=null,daysToVote=[],maxWork=0,workrun=0;
 for(let k=0;k<1800;k++){
  const before=JSON.stringify(s),g=E.guide(s);assert.equal(JSON.stringify(s),before);
  counts[g.kind]=(counts[g.kind]||0)+1;let a=byStage[g.stage]??={};a[g.kind]=(a[g.kind]||0)+1;visited.add(p.town);
  if(g.kind==='work'){workrun++;maxWork=Math.max(maxWork,workrun)}else if(g.kind!=='rest')workrun=0;
  if(g.kind==='tab'){
   if(g.arg===3){assert(E.voteReady(s));assert(E.act(s,'vote',E.petitions(s)[choice%2].family));daysToVote.push(s.day);}
   else if(g.arg===4){assert(E.legacyReady(s));assert(E.act(s,'charter',choice));assert(E.validate(E.clone(s)));return {seed,day:s.day,steps:k+1,counts,byStage,stages,firstField:fieldAt,daysToVote,maxWork,visited:visited.size,gold:p.gold,rep:p.rep}}
   else if(g.arg===0){assert(E.act(s,'rest'))}else throw Error('unexpected tab');
  } else {assert(E.act(s,g.kind,g.arg),JSON.stringify(g));}
  if(!stages.home&&p.property)stages.home=s.day;
  if(!stages.guild&&['Mercader jurado','Consejero'].includes(p.career))stages.guild=s.day;
  if(!stages.council&&p.career==='Consejero')stages.council=s.day;
  if(g.kind==='field'&&fieldAt===null)fieldAt=s.day;
  if(k%20===0)assert(E.validate(E.clone(s)));
 }
 return {seed,failed:true,day:s.day,counts};
}
const n=+(process.argv[2]||300),start=+(process.argv[3]||1),a=[],b=[];
for(let i=start;i<start+n;i++){a.push(drive(Old,i,i%2));b.push(drive(B,i,i%2));}
assert(a.every(x=>!x.failed),'baseline failures '+JSON.stringify(a.filter(x=>x.failed)));assert(b.every(x=>!x.failed),'candidate failures '+JSON.stringify(b.filter(x=>x.failed)));
const mean=x=>+(x.reduce((a,b)=>a+b,0)/x.length).toFixed(2),q=(x,p)=>[...x].sort((a,b)=>a-b)[Math.floor((x.length-1)*p)];
function summarize(x){return {days:[q(x.map(z=>z.day),0),q(x.map(z=>z.day),.5),q(x.map(z=>z.day),.9),q(x.map(z=>z.day),1)],meanDays:mean(x.map(z=>z.day)),meanSteps:mean(x.map(z=>z.steps)),councilDay:mean(x.map(z=>z.stages.council)),stage3Works:mean(x.map(z=>z.byStage[3]?.work||0)),stage3Favors:mean(x.map(z=>z.byStage[3]?.favor||0)),maxWorkRun:mean(x.map(z=>z.maxWork)),prefield:x.filter(z=>z.firstField<z.stages.council).length,meanFieldDay:mean(x.map(z=>z.firstField)),towns:mean(x.map(z=>z.visited)),gold:mean(x.map(z=>z.gold)),rep:mean(x.map(z=>z.rep))}}
console.log(JSON.stringify({n,start,old:summarize(a),candidate:summarize(b),candidateEarlier:b.filter((x,i)=>x.day<a[i].day).length,candidateEqual:b.filter((x,i)=>x.day===a[i].day).length,candidateLater:b.filter((x,i)=>x.day>a[i].day).length,largestDelays:b.map((x,i)=>({seed:x.seed,delta:x.day-a[i].day})).sort((a,b)=>b.delta-a.delta).slice(0,8)},null,2));
