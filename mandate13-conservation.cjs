'use strict';
const A=require('node:assert/strict'),vm=require('vm'),fs=require('fs'),B=require('./engine');
let code=fs.readFileSync('engine.js','utf8').replace('return {guide,mandateOptions,','return {__tick:mandateTick,__finish:mandateFinish,guide,mandateOptions,');
const ctx=vm.createContext({module:{exports:{}},globalThis:{}});vm.runInContext(code,ctx);const X=ctx.module.exports;
let checks=0;
for(let seed=1;seed<=50;seed++)for(let g=0;g<3;g++)for(let source=0;source<5;source++)for(let target of B.towns[source].adj){
 let s=B.create(seed,0),p=s.player;p.legacy={choice:'harvest',day:1};p.career='Consejero';p.seat=1;p.property=true;p.home=1;p.favors=6;s.city[0].fieldBuilt=1;s.city[1].fieldBuilt=1;s.city[2].fieldBuilt=1;
 s.city[source].stock[g]=Math.max(0,B.desired[g]-15+seed);s.city[target].stock[g]=Math.max(0,B.desired[g]-seed);
 p.mandates={active:{kind:'supply',source,target,good:g,start:1,until:8,days:0,units:0,reduced:0,initialStock:s.city[target].stock[g],initialUnrest:s.city[target].unrest,endStock:null,endUnrest:null},history:[]};
 s.day=2;
 let a=s.city[source].stock[g],b=s.city[target].stock[g],rs=s.city[source].shipped,rd=s.city[target].received,gold=p.gold,treasury=s.city.map(c=>c.treasury),m=X.__tick(s),expect=Math.max(0,Math.min(6,a-(B.desired[g]-10),B.desired[g]-b));
 A.equal(m,expect);A.equal(a+b,s.city[source].stock[g]+s.city[target].stock[g]);A.equal(s.city[source].stock[g],a-m);A.equal(s.city[target].stock[g],b+m);A(s.city[source].stock[g]>=Math.min(a,B.desired[g]-10));A(s.city[target].stock[g]<=Math.max(b,B.desired[g]));A.equal(s.city[source].shipped,rs+m);A.equal(s.city[target].received,rd+m);A.equal(p.gold,gold);A.deepEqual(s.city.map(c=>c.treasury),treasury);checks++;
}
console.log('PASS',checks,'isolated redistribution cases: exact goods conservation, no treasury mutation, source and target limits');
