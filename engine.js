(function(root,factory){if(typeof module==='object')module.exports=factory();else root.Bruma=factory()})(globalThis,function(){
'use strict';
const towns=[{name:'Puerto de Sal',icon:'⚓',x:19,y:72,base:[8,4,0],trade:'pesca',adj:[1,2]},{name:'Valdetrigo',icon:'🌾',x:36,y:37,base:[14,1,1],trade:'cosecha',adj:[0,2,3]},{name:'Puentegris',icon:'⛨',x:56,y:61,base:[5,5,3],trade:'mercado',adj:[0,1,3,4]},{name:'Bosquealto',icon:'🌲',x:72,y:22,base:[5,13,0],trade:'madera',adj:[1,2,4]},{name:'Peñalumbre',icon:'⛰',x:84,y:70,base:[3,2,12],trade:'minería',adj:[2,3]}];
const goods=['grano','madera','hierro'],base=[4,6,9],jobs=['labrador','artesana','mercader','guardia','sanadora','minero','barquero','carpintera'],first=['Inés','Darío','Lía','Bruno','Mara','Gael','Ada','Nuno','Elsa','Hugo','Vera','Tomás','Alba','Samuel','Nora','Rui'],last=['del Río','de Olmo','Salgado','Tejera','Ferrán','de Mar','Robledo','Vidal'];
const desired=[65,55,50];
const cap=(v,l,h)=>Math.max(l,Math.min(h,v)), clone=x=>JSON.parse(JSON.stringify(x));
function rand(s){s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;return s.rng/4294967296}
function pick(s,a){return a[Math.floor(rand(s)*a.length)]}
function log(s,t,type='world'){s.log.unshift({day:s.day,t,type});s.log=s.log.slice(0,100)}
function price(s,i,g){return cap(Math.round(base[g]*(1.5-s.city[i].stock[g]/120)),2,base[g]*3)}
function bid(s,i,g){return Math.max(1,price(s,i,g)-1)}
function reserved(s,i){let q=s.player.contract;return q&&q.target===i?(q.escrow||0):0}
function credit(s,i,n){s.city[i].treasury=Math.min(500-reserved(s,i),s.city[i].treasury+n)}
function trade(s,n,dest,g){let i=n.town,a=s.city[i],b=s.city[dest],cost=price(s,i,g),sale=bid(s,dest,g),qty=Math.min(4,a.stock[g],160-b.stock[g],Math.floor(n.wealth/cost),Math.floor(b.treasury/sale),Math.floor((300-n.wealth)/Math.max(1,sale-cost)),Math.floor((500-reserved(s,i)-a.treasury)/cost));if(qty<1||sale<=cost||!towns[i].adj.includes(dest))return 0;a.stock[g]-=qty;b.stock[g]+=qty;a.treasury+=qty*cost;b.treasury-=qty*sale;n.wealth+=qty*(sale-cost);a.shipped+=qty;b.received+=qty;return qty}
function create(seed=7841,now=Date.now()){let s={version:1,rng:seed>>>0,day:1,city:towns.map((t,i)=>({stock:[60+i*3,45+i,32+i*2],prosperity:50,unrest:12,leader:i*12,treasury:100,lastContract:0,shipped:0,received:0,votes:0,lastVote:0,policy:null,relations:[0,0,0],lastMediation:[0,0,0],lastFavor:0,fieldBuilt:0})),npc:[],player:{town:1,gold:24,goods:[0,0,0],rep:0,property:false,home:null,contract:null,completed:0,ap:2,contacts:{},career:'Vecino',patron:null,standing:Array(15).fill(0),seat:null,favors:0,legacy:null},log:[],last:now,offline:false};s.city[1].stock[2]=22;s.city[2].stock[2]=72;s.city[3].stock[1]=80;for(let i=0;i<60;i++)s.npc.push({id:i,name:first[(i+Math.floor(i/12)*3)%16]+' '+last[Math.floor(i/4)%8],town:Math.floor(i/12),family:Math.floor(i/4),job:jobs[i%jobs.length],tradeJob:jobs[i%jobs.length],generation:0,age:18+Math.floor(rand(s)*46),wealth:18+Math.floor(rand(s)*52),influence:Math.floor(rand(s)*35),mood:50,hunger:0,ambition:Math.floor(rand(s)*100),alive:true,rival:null});for(let i=0;i<5;i++){s.npc[s.city[i].leader].influence=45;s.npc[s.city[i].leader].job='regente'}log(s,'Has llegado a Valdetrigo con 24 monedas. La feria de cosecha es tu primera oportunidad.','player');return s}
function migrate(s){if(s.version!==1)throw Error('version');let p=s.player;p.home=p.home??(p.property?p.town:null);p.contract=p.contract??null;p.completed=p.completed??0;p.patron=p.patron??null;p.standing=p.standing??Array(15).fill(0);p.seat=p.seat??null;p.favors=p.favors??0;p.legacy=p.legacy??null;for(let n of s.npc){n.tradeJob=n.tradeJob??(n.job==='regente'?jobs[n.id%jobs.length]:n.job);n.generation=n.generation??0;}for(let c of s.city){c.lastContract=c.lastContract??0;c.shipped=c.shipped??0;c.received=c.received??0;c.votes=c.votes??0;c.lastVote=c.lastVote??0;c.policy=c.policy??null;c.relations=c.relations??[0,0,0];c.lastMediation=c.lastMediation??[0,0,0];c.lastFavor=c.lastFavor??0;c.fieldBuilt=c.fieldBuilt??0}if(p.contract)p.contract.escrow=p.contract.escrow??0;return s}
function validate(s){try{let int=(v,l,h)=>Number.isInteger(v)&&v>=l&&v<=h, txt=v=>typeof v==='string'&&v.length<=250&&!/[<>]/.test(v),vec=(a,n,l,h)=>Array.isArray(a)&&a.length===n&&a.every(v=>int(v,l,h));if(!s||s.version!==1||!int(s.day,1,10000000)||!int(s.rng,0,4294967295)||!Number.isFinite(s.last)||!Array.isArray(s.city)||s.city.length!==5||!Array.isArray(s.npc)||s.npc.length<60||s.npc.length>2000||!Array.isArray(s.log)||s.log.length>100||typeof s.offline!=='boolean')return null;for(let c of s.city)if(!vec(c.stock,3,0,160)||!int(c.leader,0,s.npc.length-1)||!int(c.unrest,0,100)||!int(c.prosperity,0,100)||!int(c.treasury,0,500)||!(c.lastContract===undefined||int(c.lastContract,0,10000000))||!['shipped','received'].every(k=>c[k]===undefined||int(c[k],0,1000000000)))return null;for(let [i,n] of s.npc.entries())if((n.tradeJob!==undefined&&!jobs.includes(n.tradeJob))||(n.generation!==undefined&&!int(n.generation,0,10000000))||n.id!==i||!txt(n.name)||!txt(n.job)||!int(n.town,0,4)||!int(n.family,0,14)||!int(n.age,18,1000000)||!int(n.wealth,0,300)||!int(n.influence,0,100)||!int(n.mood,0,100)||!int(n.hunger,0,100)||!int(n.ambition,0,100)||typeof n.alive!=='boolean'||!(n.rival===null||int(n.rival,0,s.npc.length-1)))return null;for(let l of s.log)if(!int(l.day,1,s.day)||!txt(l.t)||!['world','player','politics'].includes(l.type))return null;let p=s.player;if(!p||!int(p.town,0,4)||!int(p.gold,0,1000000000)||!vec(p.goods,3,0,1000000)||!int(p.rep,0,1000000000)||typeof p.property!=='boolean'||!int(p.ap,0,2)||!txt(p.career)||!p.contacts||typeof p.contacts!=='object'||Array.isArray(p.contacts)||!Object.entries(p.contacts).every(([k,v])=>/^\d+$/.test(k)&&int(+k,0,s.npc.length-1)&&int(v,0,100)))return null;if(p.patron!==undefined&&p.patron!==null&&!int(p.patron,0,s.npc.length-1))return null;if(p.home!==undefined&&p.home!==null&&!int(p.home,0,4))return null;if(p.completed!==undefined&&!int(p.completed,0,10000000))return null;if(p.standing!==undefined&&!vec(p.standing,15,-100,100))return null;if(p.favors!==undefined&&!int(p.favors,0,10000000))return null;if(p.seat!=null&&(!int(p.seat,0,4)||p.career!=='Consejero'||!p.property))return null;if(p.career==='Consejero'&&p.seat==null)return null;for(let c of s.city){if(!(c.votes===undefined||int(c.votes,0,10000000))||!(c.lastVote===undefined||int(c.lastVote,0,s.day)))return null;if(c.fieldBuilt!==undefined&&!int(c.fieldBuilt,0,s.day))return null;if(c.lastFavor!==undefined&&!int(c.lastFavor,0,s.day))return null;if(c.relations!==undefined&&!vec(c.relations,3,-60,60))return null;if(c.lastMediation!==undefined&&!vec(c.lastMediation,3,0,s.day))return null;let v=c.policy;if(v!=null&&(!['abasto','guardia'].includes(v.kind)||!int(v.good,0,2)||!int(v.until,1,10000000)||!int(v.family,0,14)))return null}if(p.legacy!=null){let l=p.legacy;if(typeof l!=='object'||Array.isArray(l)||!['harvest','roads'].includes(l.choice)||!int(l.day,1,s.day)||p.career!=='Consejero'||p.seat==null||s.city.filter(c=>c.fieldBuilt&&c.fieldBuilt<=l.day).length<3||(p.favors||0)<6)return null}if(!validMandates(s,int))return null;if(p.contract!=null){let q=p.contract;if(!int(q.target,0,4)||!int(q.source,0,4)||!int(q.good,0,2)||!int(q.qty,1,10)||!int(q.reward,1,200)||!int(q.issuer,0,s.npc.length-1)||!int(q.deadline,1,10000000)||!(q.escrow===undefined||q.escrow===0||q.escrow===q.reward)||s.city[q.target].treasury+(q.escrow||0)>500)return null}return migrate(s)}catch{return null}}
function family(s,n){return s.npc.filter(m=>m.alive&&m.family===n.family&&m.id!==n.id)}
function recruit(s,i){let local=s.npc.filter(n=>n.town===i),alive=local.filter(n=>n.alive);if(alive.length>=10||s.npc.length>=2000)return null;let counts=[0,1,2].map(j=>({f:i*3+j,n:alive.filter(n=>n.family===i*3+j).length})).sort((a,b)=>a.n-b.n);let f=counts[0].f,kin=local.filter(n=>n.family===f),elder=kin.filter(n=>n.alive).sort((a,b)=>b.influence-a.influence)[0],id=s.npc.length,generation=kin.reduce((a,n)=>Math.max(a,n.generation||0),0)+1,job=pick(s,jobs),name=pick(s,first)+' '+last[f%8];let n={id,name,town:i,family:f,job,tradeJob:job,generation,age:18+Math.floor(rand(s)*5),wealth:elder?Math.min(50,Math.floor(elder.wealth/4)):18,influence:elder?Math.floor(elder.influence/3):5,mood:50,hunger:0,ambition:Math.floor(rand(s)*100),alive:true,rival:null};if(elder){elder.wealth-=n.wealth;s.player.contacts[id]=Math.floor((s.player.contacts[elder.id]||0)/3)}s.npc.push(n);log(s,n.name+' llega al pueblo como nueva generación de su casa.');return n}
function death(s,n){n.alive=false;let heirs=family(s,n).sort((a,b)=>b.influence-a.influence);if(heirs.length){let h=heirs[0],amount=Math.min(n.wealth,300-h.wealth);h.wealth+=amount;n.wealth-=amount;h.influence=cap(h.influence+Math.floor(n.influence/5),0,100);for(let k of heirs){k.mood=cap(k.mood-10,0,100)}log(s,n.name+' fallece. '+h.name+' recibe '+amount+' monedas de su herencia.')}else log(s,n.name+' ha fallecido. Su casa queda sin parientes.');}
function wage(s){return 5+Math.floor(s.city[s.player.town].prosperity/30)+(s.player.career==='Consejero'?s.player.seat===s.player.town?5:3:s.player.career==='Mercader jurado'?3:0)}
function eligibleCareer(s){let p=s.player,c=s.city[p.town];return p.property&&p.career==='Propietario'&&p.completed>=3&&p.rep>=24&&(p.contacts[c.leader]||0)>=30}
function houses(s,i=s.player.town){let live=s.npc.filter(n=>n.alive&&n.town===i),ids=[i*3,i*3+1,i*3+2];return ids.map(f=>{let people=live.filter(n=>n.family===f),head=people.slice().sort((a,b)=>b.influence-a.influence||a.id-b.id)[0];return {f,name:last[f%8],head,people,power:people.reduce((n,x)=>n+x.influence,0),standing:s.player.standing[f]}})}
const pairs=[[0,1],[0,2],[1,2]];
function relationName(v){return v>=20?'Pacto':v<=-20?'Disputa':'Trato neutral'}
function relations(s,i=s.player.town){let hs=houses(s,i),c=s.city[i];return pairs.map(([a,b],k)=>({k,a:hs[a],b:hs[b],score:c.relations[k],active:!!(hs[a].head&&hs[b].head),last:c.lastMediation[k]}))}
function changeRelation(s,i,k,delta){let c=s.city[i],old=c.relations[k],next=cap(old+delta,-60,60);c.relations[k]=next;if(relationName(old)!==relationName(next)){let r=relations(s,i)[k];if(r.active)log(s,towns[i].name+': '+r.a.name+' y '+r.b.name+' '+(next>=20?'sellan un pacto.':next<=-20?'entran en disputa.':'vuelven a negociar.'),'politics')}return next}
function diplomacy(s,i){let c=s.city[i];for(let r of relations(s,i)){let noise=Math.floor(rand(s)*25)-12;if(!r.active){c.relations[r.k]=0;continue}let bias=(c.stock[0]>=10?3:-2)+(c.unrest>=45?-2:0)+((r.a.head.rival===r.b.head.id||r.b.head.rival===r.a.head.id)?-3:0);let decay=Math.trunc(r.score/8);changeRelation(s,i,r.k,noise+bias-decay)}}
function relationEffect(s,i){let balance=relations(s,i).filter(r=>r.active).reduce((n,r)=>n+(r.score>=20?1:r.score<=-20?-1:0),0);return cap(balance,-2,2)}
function coalition(s,n,rs=relations(s,n.town)){return rs.reduce((v,r)=>v+(r.active&&r.score>=20&&(r.a.f===n.family||r.b.f===n.family)?4:0),0)}
function mediationReady(s,k){let r=relations(s)[k],p=s.player;if(!r||!r.active||r.score>=0||p.ap<1||p.gold<3||(r.last&&s.day-r.last<7))return false;return (p.contacts[r.a.head.id]||0)>=12&&(p.contacts[r.b.head.id]||0)>=12}
function petitions(s){let p=s.player,c=s.city[p.town],hs=houses(s).filter(h=>h.head),r=hs.find(h=>h.f===s.npc[c.leader].family),rival=hs.filter(h=>h!==r).sort((a,b)=>b.power-a.power||a.f-b.f)[0];if(!r||!rival)return [];let g=desired.map((v,i)=>(v-c.stock[i])/v).reduce((a,v,i,ar)=>v>ar[a]?i:a,0);let urgency=c.unrest>=25;return [r,rival].map((h,i)=>({family:h.f,name:h.name,head:h.head.id,kind:(i===0?urgency:!urgency)?'guardia':'abasto',good:g,cost:12}))}
function voteReady(s){let p=s.player,c=s.city[p.town];return ['Mercader jurado','Consejero'].includes(p.career)&&p.ap>0&&c.treasury+p.gold>=12&&(!c.lastVote||s.day-c.lastVote>=7)&&petitions(s).length===2}
function councilReady(s){let p=s.player,c=s.city[p.town];return p.career==='Mercader jurado'&&p.ap>0&&c.votes>=2&&p.rep>=45&&(p.contacts[c.leader]||0)>=40}
function vote(s,f){if(!voteReady(s))return false;let p=s.player,c=s.city[p.town],opts=petitions(s),q=opts.find(v=>v.family===f);if(!q)return false;let other=opts.find(v=>v!==q),head=s.npc[q.head],opp=s.npc[other.head];let paid=Math.min(12,300-head.wealth),publicFunds=Math.min(12,c.treasury);c.treasury-=publicFunds;p.gold-=12-publicFunds;head.wealth+=paid;head.influence=cap(head.influence+8,0,100);opp.influence=cap(opp.influence-4,0,100);for(let n of s.npc.filter(n=>n.alive&&n.town===p.town)){if(n.family===f)p.contacts[n.id]=cap((p.contacts[n.id]||0)+10,0,100);else if(n.family===other.family)p.contacts[n.id]=cap((p.contacts[n.id]||0)-6,0,100)}p.standing[f]=cap(p.standing[f]+20,-100,100);p.standing[other.family]=cap(p.standing[other.family]-15,-100,100);c.policy={kind:q.kind,good:q.good,until:s.day+7,family:f};c.lastVote=s.day;c.votes++;let pair=pairs.findIndex(([a,b])=>[a,b].includes(f%3)&&[a,b].includes(other.family%3));if(pair>=0)changeRelation(s,p.town,pair,-12);p.rep+=4;log(s,'El consejo de '+towns[p.town].name+' aprueba la propuesta de la casa '+q.name+': '+(q.kind==='abasto'?'abastecimiento de '+goods[q.good]:'guardias en los caminos')+'. La casa '+other.name+' se opone.'+(publicFunds<12?' Aportaste '+(12-publicFunds)+' monedas de tu bolsillo.':''),'politics');return true}
// Local favors are derived from the actual resident, their trade and shortages.
// One completed errand per town per day; no rerolls, no unpaid reward, no expiry penalty.
const crafts={labrador:['Preparar la cosecha',0],artesana:['Ordenar el taller',1],mercader:['Clasificar los pedidos',2],guardia:['Revisar el puesto de guardia',2],sanadora:['Ayudar en la enfermería',0],minero:['Preparar las herramientas',2],barquero:['Revisar las amarras',1],carpintera:['Reparar el banco de trabajo',1]};
function favor(s,i=s.player.town){
 let c=s.city[i];if(c.lastFavor===s.day)return null;
 let people=s.npc.filter(n=>n.alive&&n.town===i&&n.job!=='regente'&&n.wealth>=6);
 if(!people.length)return null;
 // Each day rotates the neighborhood; urgent hunger is prioritized if it is severe.
 let urgent=people.filter(n=>n.hunger>=35).sort((a,b)=>b.hunger-a.hunger||a.id-b.id);
 let n=urgent[0]||people[(s.day+i*3-1)%people.length], spec=crafts[n.tradeJob]||crafts.artesana;
 let g=n.hunger>=35?0:spec[1], shortage=c.stock[g]<desired[g]-12;
 let supply=(n.hunger>=35||((s.day+i)%3===0&&shortage))&&c.stock[g]<160&&n.wealth>=price(s,i,g)+5;
 let reward=supply?Math.min(n.wealth,price(s,i,g)+5):Math.min(n.wealth,6+Math.floor(n.mood/40));
 return {issuer:n.id,kind:supply?'supply':'service',good:g,reward,title:supply?(g===0&&n.hunger>=35?'Llevar alimento':'Llevar '+goods[g]+' para '+n.tradeJob):spec[0],urgent:n.hunger>=35};
}
function favorReady(s,id){let p=s.player,q=favor(s);return !!q&&q.issuer===id&&p.ap>0&&(q.kind==='service'||(p.goods[q.good]>0&&s.city[p.town].stock[q.good]<160))}
function completeFavor(s,id){
 if(!favorReady(s,id))return false;
 let p=s.player,c=s.city[p.town],q=favor(s),n=s.npc[id];
 n.wealth-=q.reward;p.gold+=q.reward;
 if(q.kind==='supply'){p.goods[q.good]--;c.stock[q.good]++;if(q.good===0)n.hunger=Math.max(0,n.hunger-12)}
 else if(n.tradeJob==='guardia')c.unrest=Math.max(0,c.unrest-1);
 n.mood=cap(n.mood+8,0,100);p.rep+=2;p.favors++;p.contacts[id]=cap((p.contacts[id]||0)+12,0,100);
 for(let kin of family(s,n))p.contacts[kin.id]=cap((p.contacts[kin.id]||0)+3,0,100);
 c.lastFavor=s.day;
 return n.name+' te agradece la ayuda: '+q.reward+' monedas, +2 reputación y +12 confianza.';
}
function offer(s,town=s.player.town){let p=s.player,c=s.city[town];if(p.contract||c.lastContract&&s.day-c.lastContract<4)return null;let options=[];for(let g=0;g<3;g++){let need=desired[g]-c.stock[g];if(need<8)continue;for(let source of towns[town].adj){let src=s.city[source],qty=2,reward=qty*price(s,source,g)+28+Math.floor(need/10);if(src.stock[g]<Math.max(12,c.stock[g]+8)||c.treasury<reward)continue;options.push({target:town,source,good:g,qty,reward,issuer:c.leader,deadline:s.day+8,escrow:reward,need,priority:need/desired[g]+(src.stock[g]-c.stock[g])/400})}}options.sort((a,b)=>b.priority-a.priority);if(!options.length)return null;let {priority,need,...q}=options[0];return q}
function fundReturn(s){let q=s.player.contract;if(!q)return;s.player.contract=null;credit(s,q.target,q.escrow||0)}
const fieldCost={gold:24,wood:2,iron:1};
const charterOptions=[
 {id:'harvest',name:'Carta de las Cosechas',effect:'Cada huerto comunal produce 3 granos adicionales al día.'},
 {id:'roads',name:'Carta de los Caminos',effect:'Viajar entre dos pueblos con huerto cuesta 1 moneda en vez de 2.'}
];
function legacyState(s){
 let p=s.player,fields=s.city.map((c,i)=>({town:i,day:c.fieldBuilt||0})),gardens=fields.filter(c=>c.day>0).length,
 routes=towns.flatMap((t,a)=>t.adj.filter(b=>b>a&&s.city[a].fieldBuilt&&s.city[b].fieldBuilt).map(b=>[a,b]));
 const choice=charterOptions.find(c=>c.id===p.legacy?.choice)||null;
 return {gardens,fields,favors:p.favors||0,requiredGardens:3,requiredFavors:6,seat:p.seat,qualified:p.career==='Consejero'&&p.seat!=null&&gardens>=3&&(p.favors||0)>=6,choice,day:choice?p.legacy.day:null,routes};
}
function legacyReady(s){const l=legacyState(s),p=s.player;return !p.legacy&&l.qualified&&p.town===p.seat&&p.ap>0}
function fieldYield(s,i){return s.city[i]?.fieldBuilt?8+(s.player.legacy?.choice==='harvest'?3:0):0}
function travelCost(s,to,from=s.player.town){return s.player.legacy?.choice==='roads'&&towns[from]?.adj.includes(to)&&s.city[from].fieldBuilt&&s.city[to].fieldBuilt?1:2}
function proclaim(s,arg){
 if(!legacyReady(s)||!Number.isInteger(arg)||arg<0||arg>=charterOptions.length)return false;
 let c=charterOptions[arg];s.player.legacy={choice:c.id,day:s.day};return 'Proclamaste la '+c.name+' en '+towns[s.player.seat].name+'. '+c.effect+' Tu crónica continúa.';
}

// Optional post-charter regional initiatives. One active initiative, no new rules before choosing one.
const mandateCost=24,mandateDays=7,mandateCargo=6,mandateGuard=4;
function mandateOptions(s){
 if(!s.player.legacy)return [];
 let supply=[],guards=[];
 for(let target=0;target<towns.length;target++){
  let c=s.city[target];
  for(let good=0;good<3;good++){
   let need=desired[good]-c.stock[good];
   if(need<8)continue;
   for(let source of towns[target].adj){
    let surplus=s.city[source].stock[good]-desired[good];
    if(surplus<10)continue;
    supply.push({id:0,kind:'supply',source,target,good,need,score:need/desired[good]+surplus/320+(good===0&&c.stock[0]<35?.55:0)});
   }
  }
  if(c.unrest>=20)guards.push({id:1,kind:'guard',source:null,target,good:null,need:c.unrest,score:c.unrest+(c.stock[0]>=10?6:0)});
 }
 supply.sort((a,b)=>b.score-a.score||a.target-b.target||a.source-b.source||a.good-b.good);
 guards.sort((a,b)=>b.score-a.score||a.target-b.target);
 return [supply[0],guards[0]].filter(Boolean);
}
function mandateState(s){let m=s.player.mandates;return {active:m?.active||null,history:m?.history||[],options:mandateOptions(s)}}
function mandateReady(s,id){let p=s.player;return !!p.legacy&&p.town===p.seat&&p.ap>0&&p.gold>=mandateCost&&s.day<=10000000-mandateDays&&!p.mandates?.active&&Number.isInteger(id)&&mandateOptions(s).some(q=>q.id===id)}
function mandateStart(s,id){
 if(!mandateReady(s,id))return false;
 let p=s.player,q=mandateOptions(s).find(q=>q.id===id),c=s.city[q.target];
 p.gold-=mandateCost;p.mandates=p.mandates||{active:null,history:[]};
 p.mandates.active={kind:q.kind,source:q.source,target:q.target,good:q.good,start:s.day,until:s.day+mandateDays,days:0,units:0,reduced:0,initialStock:q.good==null?c.stock[0]:c.stock[q.good],initialUnrest:c.unrest,endStock:null,endUnrest:null};
 return q.kind==='supply'?'Financiaste una caravana de '+towns[q.source].name+' a '+towns[q.target].name+' durante siete días.':'Financiaste guardias regionales en '+towns[q.target].name+' durante siete días.';
}
function mandateTick(s){
 let q=s.player.mandates?.active;
 if(!q||s.day<=q.start||s.day>q.until)return 0;
 let c=s.city[q.target];q.days++;
 if(q.kind==='supply'){
  let src=s.city[q.source],g=q.good,reserve=desired[g]-10;
  let amount=Math.max(0,Math.min(mandateCargo,src.stock[g]-reserve,desired[g]-c.stock[g]));
  src.stock[g]-=amount;c.stock[g]+=amount;src.shipped+=amount;c.received+=amount;q.units+=amount;return amount;
 }
 let reduced=Math.min(mandateGuard,c.unrest);c.unrest-=reduced;q.reduced+=reduced;return reduced;
}
function mandateFinish(s){
 let state=s.player.mandates,q=state?.active;if(!q||s.day<q.until)return;
 let c=s.city[q.target];q.endStock=c.stock[q.good==null?0:q.good];q.endUnrest=c.unrest;
 state.history.unshift(q);state.history=state.history.slice(0,8);state.active=null;
 log(s,(q.kind==='supply'?'Caravana regional: '+q.units+' de '+goods[q.good]+' entregados en ':'Guardias regionales: '+q.reduced+' puntos de tensión retirados en ')+towns[q.target].name+' en siete días.','politics');
}
function validMandates(s,int){
 let p=s.player,m=p.mandates;if(m===undefined)return true;
 if(!p.legacy||!m||typeof m!=='object'||Array.isArray(m)||!Array.isArray(m.history)||m.history.length>8)return false;
 function rec(q,active){
  if(!q||typeof q!=='object'||Array.isArray(q)||!['supply','guard'].includes(q.kind)||!int(q.target,0,4)||!int(q.start,p.legacy.day,s.day)||q.until!==q.start+mandateDays||q.until>10000000||!int(q.days,0,mandateDays)||!int(q.units,0,mandateCargo*q.days)||!int(q.reduced,0,mandateGuard*q.days)||!int(q.initialStock,0,160)||!int(q.initialUnrest,0,100))return false;
  if(q.kind==='supply'){if(!int(q.source,0,4)||!towns[q.target].adj.includes(q.source)||!int(q.good,0,2)||q.reduced!==0)return false}
  else if(q.source!==null||q.good!==null||q.units!==0)return false;
  if(active)return s.day<q.until&&q.days===s.day-q.start&&q.endStock===null&&q.endUnrest===null;
  return q.until<=s.day&&q.days===mandateDays&&int(q.endStock,0,160)&&int(q.endUnrest,0,100);
 }
 if(m.active!==null&&!rec(m.active,true))return false;
 let last=m.active?.start??s.day;
 for(let q of m.history){if(!rec(q,false)||q.until>last)return false;last=q.start}
 return true;
}

function fieldReady(s){let p=s.player,c=s.city[p.town];return !c.fieldBuilt&&p.ap>0&&p.rep>=8&&p.gold>=fieldCost.gold&&p.goods[1]>=fieldCost.wood&&p.goods[2]>=fieldCost.iron}
function townState(c){return c.stock[0]<10?'Hambruna':c.stock[0]<35?'Escasez':c.prosperity<35||c.unrest>=55?'Recuperación':c.prosperity>=75&&c.unrest<25?'Próspero':'Estable'}
function buildField(s){if(!fieldReady(s))return false;let p=s.player,c=s.city[p.town];p.gold-=fieldCost.gold;p.goods[1]-=fieldCost.wood;p.goods[2]-=fieldCost.iron;c.fieldBuilt=s.day;p.rep+=8;p.contacts[c.leader]=cap((p.contacts[c.leader]||0)+12,0,100);return true}
function day(s){s.day++;s.player.ap=2;if(s.player.contract&&s.day>s.player.contract.deadline){log(s,'El plazo del encargo ha vencido. Conservas tus mercancías.','player');fundReturn(s)}const season=Math.floor((s.day-1)/30)%4;mandateTick(s);
for(let i=0;i<towns.length;i++){let c=s.city[i],pop=s.npc.filter(n=>n.alive&&n.town===i).length;
for(let g=0;g<3;g++){let prod=towns[i].base[g]+Math.floor(rand(s)*5)-2;if(g===0&&season===3)prod=Math.floor(prod*.65);if(g===0&&c.fieldBuilt)prod+=fieldYield(s,i);c.stock[g]=cap(c.stock[g]+prod-(g===0?Math.ceil(pop*.60):2),0,160)}
if(c.policy&&s.day<=c.policy.until&&c.policy.kind==='abasto')c.stock[c.policy.good]=cap(c.stock[c.policy.good]+3,0,160);
let hungry=c.stock[0]<10;c.unrest=cap(c.unrest+(hungry?5:-1)+(rand(s)<.07?3:0),0,100);c.prosperity=cap(c.prosperity+(hungry?-3:c.stock[0]>35?1:0),0,100);if(c.policy&&s.day<=c.policy.until&&c.policy.kind==='guardia')c.unrest=cap(c.unrest-3,0,100);if(c.policy&&s.day>c.policy.until)c.policy=null;let accord=relationEffect(s,i);c.unrest=cap(c.unrest-accord,0,100);c.prosperity=cap(c.prosperity+Math.sign(accord),0,100);if(c.fieldBuilt&&c.stock[0]>=10)c.unrest=cap(c.unrest-2,0,100);if(c.fieldBuilt&&c.stock[0]>=35)c.prosperity=cap(c.prosperity+1,0,100);credit(s,i,Math.floor(c.prosperity/25));
if(rand(s)<.075){let g=pick(s,[0,1,2]),n=6+Math.floor(rand(s)*12);c.stock[g]=Math.max(0,c.stock[g]-n);log(s,towns[i].name+': una mala jornada reduce las reservas de '+goods[g]+'.')}
}
for(let n of s.npc.filter(n=>n.alive)){let c=s.city[n.town];n.hunger=cap(n.hunger+(c.stock[0]<10?3:-2),0,100);n.mood=cap(n.mood+(n.hunger>40?-3:1),0,100);n.wealth=cap(n.wealth+(c.prosperity>30?1:-1),0,300);if(s.day%120===0)n.age++;
if(n.tradeJob==='mercader'&&rand(s)<.4){let dest=pick(s,towns[n.town].adj),g=pick(s,[0,1,2]),qty=trade(s,n,dest,g);if(qty&&rand(s)<.22)log(s,n.name+' vende '+qty+' de '+goods[g]+' en '+towns[dest].name+'.')}
if(rand(s)<.045){let o=pick(s,s.npc.filter(m=>m.alive&&m.town===n.town&&m.id!==n.id));if(o&&n.ambition>55){n.rival=o.id;n.influence=cap(n.influence+2,0,100);if(rand(s)<.3)log(s,n.name+' disputa el prestigio de '+o.name+' en '+towns[n.town].name+'.')}}
if(n.age>65&&rand(s)<.002+(n.age-65)*.0004)death(s,n)
}
for(let i=0;i<5;i++){if(s.day%30===0||!s.npc.some(n=>n.alive&&n.town===i))recruit(s,i);let c=s.city[i],lead=s.npc[c.leader],rs=relations(s,i),candidates=s.npc.filter(n=>n.town===i&&n.alive).map(n=>({n,power:n.influence+coalition(s,n,rs)})).sort((a,b)=>b.power-a.power||a.n.id-b.n.id).map(x=>x.n);if(candidates.length&&(!lead.alive||(c.unrest>45&&candidates[0].id!==lead.id&&candidates[0].influence+coalition(s,candidates[0],rs)>lead.influence+coalition(s,lead,rs)+5))){if(lead.alive)lead.job=lead.tradeJob||jobs[lead.id%jobs.length];c.leader=candidates[0].id;candidates[0].job='regente';c.unrest=Math.max(0,c.unrest-10);log(s,candidates[0].name+' toma el gobierno de '+towns[i].name+' tras '+lead.name+'.','politics')}}
if(s.day%7===0){for(let i=0;i<5;i++)diplomacy(s,i);let dest=pick(s,towns.map((_,i)=>i));let c=s.city[dest];c.stock[0]=cap(c.stock[0]+16,0,160);log(s,'La feria semanal de '+towns[dest].name+' trae nuevas reservas.')}
mandateFinish(s);return s}
function act(s,kind,arg){let p=s.player,c=s.city[p.town];if(kind==='rest'){day(s);return true}if(p.ap<=0)return false;let msg='',cost=1;
if(kind==='work'){let pay=wage(s);p.gold+=pay;p.rep+=1;msg='Trabajaste en '+towns[p.town].trade+' y ganaste '+pay+' monedas.'}
else if(kind==='buy'||kind==='sell'){let g=arg;if(!Number.isInteger(g)||g<0||g>2)return false;let pr=price(s,p.town,g);if(kind==='buy'){if(p.gold<pr||c.stock[g]<1)return false;p.gold-=pr;p.goods[g]++;c.stock[g]--;credit(s,p.town,pr);msg='Compraste '+goods[g]+' por '+pr+'.'}else{let sale=bid(s,p.town,g);if(!p.goods[g]||c.stock[g]>=160||c.treasury<sale)return false;p.gold+=sale;c.treasury-=sale;p.goods[g]--;c.stock[g]++;msg='Vendiste '+goods[g]+' por '+Math.max(1,pr-1)+'.'}}
else if(kind==='travel'){let fee=travelCost(s,arg);if(!towns[p.town].adj.includes(arg)||p.gold<fee)return false;p.gold-=fee;p.town=arg;msg='Viajaste a '+towns[arg].name+(fee===1?' por 1 moneda gracias a tu carta.':'.')}
else if(kind==='talk'){let n=s.npc[arg];if(!n||!n.alive||n.town!==p.town)return false;p.contacts[arg]=cap((p.contacts[arg]||0)+12,0,100);n.mood=cap(n.mood+2,0,100);for(let kin of family(s,n))p.contacts[kin.id]=cap((p.contacts[kin.id]||0)+3,0,100);p.rep++;msg=n.name+' habla contigo sobre '+(n.rival!==null&&s.npc[n.rival].alive?'su rival '+s.npc[n.rival].name:n.job)+'. Confianza '+p.contacts[arg]+'%.'}
else if(kind==='aid'){if(p.goods[0]<2||c.stock[0]>158)return false;p.goods[0]-=2;c.stock[0]+=2;c.unrest=Math.max(0,c.unrest-4);p.rep+=4;msg='Donaste grano a las familias. La tensión disminuye.'}
else if(kind==='field'){if(!buildField(s))return false;msg='Financiaste el huerto comunal de '+towns[p.town].name+'. Cada día producirá '+fieldYield(s,p.town)+' granos extra. +8 reputación.'}
else if(kind==='mandate'){let result=mandateStart(s,arg);if(!result)return false;msg=result}
else if(kind==='charter'){let result=proclaim(s,arg);if(!result)return false;msg=result}
else if(kind==='favor'){let result=completeFavor(s,arg);if(!result)return false;msg=result}
else if(kind==='contract'){let q=offer(s);if(!q)return false;p.contract=q;c.treasury-=q.escrow;c.lastContract=s.day;msg='Aceptaste un encargo: '+q.qty+' de '+goods[q.good]+' para '+towns[q.target].name+'. Puedes adquirirlas en '+towns[q.source].name+'.'}
else if(kind==='cancel'){if(!p.contract)return false;fundReturn(s);msg='Renunciaste al encargo. El depósito regresa a la tesorería.'}
else if(kind==='deliver'){let q=p.contract;if(!q||p.town!==q.target||p.goods[q.good]<q.qty||s.day>q.deadline||c.stock[q.good]+q.qty>160)return false;p.goods[q.good]-=q.qty;c.stock[q.good]+=q.qty;p.gold+=q.reward;p.rep+=5;p.completed++;p.contacts[q.issuer]=cap((p.contacts[q.issuer]||0)+20,0,100);c.unrest=Math.max(0,c.unrest-3);p.contract=null;msg='Entrega completada: '+q.reward+' monedas, 5 de reputación y confianza del regente.'}
else if(kind==='mediate'){if(!mediationReady(s,arg))return false;let r=relations(s)[arg];p.gold-=3;credit(s,p.town,3);changeRelation(s,p.town,arg,18);c.lastMediation[arg]=s.day;p.rep+=2;msg='Mediación entre '+r.a.name+' y '+r.b.name+'. Relación +18, reputación +2.'}
else if(kind==='vote'){if(!vote(s,arg))return false;msg='Tu voto cambia las relaciones entre las casas. +4 reputación.'}
else if(kind==='council'){if(!councilReady(s))return false;p.career='Consejero';p.seat=p.town;p.patron=c.leader;p.rep+=6;msg='El regente te concede un asiento en el consejo de '+towns[p.town].name+'. Tus jornadas aquí pagan 5 monedas extra.'}
else if(kind==='guild'){if(!eligibleCareer(s))return false;p.career='Mercader jurado';p.patron=c.leader;p.rep+=5;msg='Has jurado ante '+s.npc[c.leader].name+'. Eres mercader jurado: tus jornadas pagan 3 monedas más.'}
else if(kind==='house'){if(p.gold<65||p.rep<8||p.property)return false;p.gold-=65;p.property=true;p.home=p.town;p.career='Propietario';msg='Compraste tu primera casa. Ahora tienes un lugar en Brumaria.'}
else return false;p.ap-=cost;log(s,msg,'player');return true}
function tick(s,now=Date.now()){if(!s.offline){s.last=now;return 0}let n=cap(Math.floor((now-s.last)/3600000),0,30);for(let i=0;i<n;i++)day(s);if(n){s.last=now;log(s,'Han transcurrido '+n+' días mientras estabas fuera.','player')}return n}
// A suggestion, never a rule: derives the next sensible action from the current save.
function guide(s){
 const p=s.player,c=s.city[p.town],q=p.contract,here=p.town,lead=s.npc[c.leader];
 const stage=!p.property?1:p.career==='Propietario'?2:p.career==='Mercader jurado'?3:4;
 const chapter=['','Un lugar en Brumaria','El gremio mercantil','Una voz en el consejo','Tu legado'][stage];
 const make=(title,detail,kind,arg=0,label=title)=>({stage,chapter,title,detail,kind,arg,label});
 const work=(why='Gana '+wage(s)+' monedas y 1 reputación.')=>make('Gánate una jornada',why,'work',0,'Trabajar · +'+wage(s)+' ◈');
 const path=(to)=>{let queue=[[here]],seen=new Set([here]);while(queue.length){let r=queue.shift(),last=r.at(-1);if(last===to)return r;for(let i of towns[last].adj)if(!seen.has(i)){seen.add(i);queue.push([...r,i])}}return []};
 const travel=(to,why)=>{const next=path(to)[1];if(next===undefined)return work();const fee=travelCost(s,next);return p.gold<fee?work('Necesitas '+fee+' monedas para el camino.'):make('Continúa hacia '+towns[to].name,why,'travel',next,'Viajar a '+towns[next].name+' · '+fee+' ◈')};
 if(!p.ap)return make('Descansa hasta mañana',q?'Pedido en curso · vence el día '+q.deadline+'.':'Recupera tus dos acciones. El reino seguirá su curso.','rest',0,'Dormir');
 if(q){
  let g=goods[q.good],have=p.goods[q.good],due='Día límite '+q.deadline+' · '+have+'/'+q.qty+' '+g+'.';
  if(have>=q.qty){
   if(here!==q.target)return travel(q.target,due+' Lleva la carga al destino.');
   if(c.stock[q.good]+q.qty<=160)return make('Entrega el pedido',due+' Cobra '+q.reward+' monedas y +5 reputación.','deliver',0,'Entregar · +'+q.reward+' ◈');
   return make('El almacén está lleno',due+' Espera consumo o renuncia al pedido.','tab',0,'Ver encargo');
  }
  if(c.stock[q.good]>0 && p.gold>=price(s,here,q.good) && (here===q.source||here!==q.target))return make('Consigue '+g,due+' Precio local: '+price(s,here,q.good)+' monedas por unidad.','buy',q.good,'Comprar '+g+' · '+price(s,here,q.good)+' ◈');
  let sources=towns.map((_,i)=>i).filter(i=>i!==here&&s.city[i].stock[q.good]>=q.qty-have).sort((a,b)=>path(a).length-path(b).length||price(s,a,q.good)-price(s,b,q.good));
  if(!sources.length){if(c.stock[q.good]>0)return p.gold>=price(s,here,q.good)?make('Compra lo que queda',due,'buy',q.good,'Comprar '+g+' · '+price(s,here,q.good)+' ◈'):work(due+' Reúne dinero para comprar.');return make('No hay reservas suficientes',due+' Revisa el pedido o espera suministros.','tab',0,'Ver encargo')}
  let dest=sources.includes(q.source)?q.source:sources[0],route=path(dest),distanceCost=route.slice(1).reduce((n,i,j)=>n+travelCost(s,i,route[j]),0);
  if(p.gold<distanceCost+price(s,dest,q.good))return work(due+' Reúne dinero para el viaje y la compra.');
  return travel(dest,due+' Allí hay '+s.city[dest].stock[q.good]+' unidades.');
 }
 if(!p.property&&p.gold>=65&&p.rep>=8)return make('Tu propio hogar','65 monedas · has ganado tu lugar en '+towns[here].name+'.','house',0,'Comprar una casa · 65 ◈');
 if(eligibleCareer(s))return make('Entra en el gremio','Tres encargos, reputación y confianza suficientes. +3 monedas por jornada.','guild',0,'Jurar ante el regente');
 if(councilReady(s))return make('Ocupa tu asiento','El regente te reconoce. +5 monedas por jornada aquí.','council',0,'Entrar en el consejo');
 let offerHere=offer(s),favorHere=favor(s);
 const job=()=>make(p.completed?'Acepta un encargo':'Tu primer encargo',offerHere.qty+' de '+goods[offerHere.good]+' para '+towns[here].name+'. Cobra '+offerHere.reward+' monedas al entregar.','contract',0,'Aceptar encargo');
 const neighbor=()=>make('Ayuda a '+s.npc[favorHere.issuer].name,favorHere.title+' · +'+favorHere.reward+' monedas y +2 reputación.','favor',favorHere.issuer,'Echar una mano');
 if(!p.property){
  if(p.completed===0&&offerHere&&p.gold>=offerHere.qty*price(s,offerHere.source,offerHere.good)+4)return job();
  if(favorHere&&favorReady(s,favorHere.issuer))return neighbor();
  if(p.rep>=8&&p.gold<65&&offerHere&&p.gold>=offerHere.qty*price(s,offerHere.source,offerHere.good)+4)return job();
  return work('Para tu casa te faltan '+Math.max(0,65-p.gold)+' monedas y '+Math.max(0,8-p.rep)+' reputación.');
 }
 if(stage===2){
  if(p.completed>=3&&(p.contacts[c.leader]||0)<30)return make('Conoce al regente',lead.name+' · confianza '+(p.contacts[c.leader]||0)+'/30%.','talk',c.leader,'Hablar con '+lead.name);
  if(p.completed<3){if(offerHere&&p.gold>=offerHere.qty*price(s,offerHere.source,offerHere.good)+4)return job();let dest=towns[here].adj.find(i=>offer(s,i));if(dest!==undefined&&p.gold>=2)return travel(dest,'Hay un pedido financiado en ese pueblo.');}
  if(favorHere&&favorReady(s,favorHere.issuer))return neighbor();
  return work('Gremio: '+Math.min(p.completed,3)+'/3 encargos · '+p.rep+'/24 reputación.');
 }
 if(stage===3){
  if(c.votes<2&&voteReady(s))return make('Las casas esperan tu voto','Elige libremente cómo cambiará el pueblo durante una semana.','tab',3,'Ver propuestas');
  if((p.contacts[c.leader]||0)<40)return make('Gánate al regente',lead.name+' · confianza '+(p.contacts[c.leader]||0)+'/40%.','talk',c.leader,'Hablar con '+lead.name);
  // A week between votes is a chance to leave a visible legacy, not just grind wages.
  // Stay in the council town; reserve the full next-vote cost and all remaining materials.
  if(c.votes===1&&c.lastVote&&s.day<c.lastVote+7&&!c.fieldBuilt&&legacyState(s).gardens<3){
   const needWood=Math.max(0,fieldCost.wood-p.goods[1]),needIron=Math.max(0,fieldCost.iron-p.goods[2]);
   const remaining=fieldCost.gold+needWood*price(s,here,1)+needIron*price(s,here,2)+12;
   const steps=needWood+needIron+1,available=p.ap+Math.max(0,c.lastVote+7-s.day-1)*2;
   const detail='El debate vuelve el día '+(c.lastVote+7)+'. Un huerto mejora el abasto y cuenta para tu legado.';
   if(p.gold>=remaining&&c.stock[1]>=needWood&&c.stock[2]>=needIron&&steps<=available){
    if(fieldReady(s))return make('Siembra antes del próximo debate',detail,'field',0,'Financiar huerto · 24 ◈');
    const g=needWood?1:2;return make('Prepara el huerto del pueblo',detail,'buy',g,'Comprar '+goods[g]+' · '+price(s,here,g)+' ◈');
   }
  }
  if(favorHere&&favorReady(s,favorHere.issuer))return neighbor();
  return work(c.votes<2?(c.lastVote&&s.day<c.lastVote+7?'Próximo debate: día '+(c.lastVote+7)+'. Gana monedas o explora otras acciones.':'Aún faltan votos; reúne recursos para el consejo.'):'Te faltan '+Math.max(0,45-p.rep)+' puntos de reputación para el consejo.');
 }
 const legacy=legacyState(s),progress=Math.min(legacy.gardens,3)+'/3 huertos · '+Math.min(legacy.favors,6)+'/6 favores.';
 if(legacy.choice){
  const m=mandateState(s),a=m.active;
  if(a)return make('Una iniciativa en marcha',(a.kind==='supply'?a.units+' '+goods[a.good]+' entregados a ':a.reduced+' puntos de tensión retirados en ')+towns[a.target].name+' · '+a.days+'/7 días. Puedes seguir jugando.','tab',4,'Ver consejo regional');
  if(m.options.length){
   if(p.gold<mandateCost)return work('Las nuevas iniciativas regionales cuestan 24 monedas. Puedes financiar una cuando quieras.');
   if(here!==p.seat)return travel(p.seat,'Los pueblos presentan nuevas necesidades en tu consejo. La iniciativa es opcional.');
   return make('El reino necesita una decisión',m.options.map(q=>q.kind==='supply'?'Abastecer '+towns[q.target].name:'Proteger '+towns[q.target].name).join(' · ')+'. Financia una durante siete días.','tab',4,'Ver iniciativas');
  }
  return make('Tu legado está escrito',legacy.choice.name+' · no hay urgencias regionales que financiar ahora. Puedes seguir eligiendo tu camino.','tab',4,'Ver tu carta');
 }
 if(legacy.gardens<3){
  if(fieldReady(s))return make('Deja tu huella',progress+' Construye un huerto en '+towns[here].name+': ocho granos más al día.','field',0,'Financiar huerto · 24 ◈');
  if(legacy.favors<6&&favorHere&&favorReady(s,favorHere.issuer)&&p.gold<40)return neighbor();
  const missing=p.goods[1]<fieldCost.wood?1:p.goods[2]<fieldCost.iron?2:-1;
  if(missing>=0){
   const gName=goods[missing],localPrice=price(s,here,missing);
   if(c.stock[missing]>0){if(p.gold<localPrice+24)return work(progress+' Ahorra para materiales y la obra (24 monedas).');return make('Reúne '+gName,progress+' El huerto requiere 2 maderas y 1 hierro.','buy',missing,'Comprar '+gName+' · '+localPrice+' ◈')}
   const sources=towns.map((_,i)=>i).filter(i=>i!==here&&s.city[i].stock[missing]>0).sort((a,b)=>path(a).length-path(b).length||price(s,a,missing)-price(s,b,missing));
   if(sources.length){const dest=sources[0],route=path(dest),fee=route.slice(1).reduce((n,i,j)=>n+travelCost(s,i,route[j]),0);if(p.gold<24+fee+price(s,dest,missing))return work(progress+' Ahorra para la obra y el viaje.');return travel(dest,'Allí hay '+gName+' para la próxima obra. '+progress)}
   return work(progress+' Todavía no hay '+gName+' en la región. Reúne fondos mientras se reponen las reservas.');
  }
  if(p.gold<24)return work(progress+' Necesitas 24 monedas para financiar el huerto.');
  const next=legacy.fields.filter(f=>!f.day&&f.town!==here).sort((a,b)=>path(a.town).length-path(b.town).length||s.city[a.town].stock[0]-s.city[b.town].stock[0]||a.town-b.town)[0];
  if(next)return travel(next.town,'Visita otro pueblo para financiar su huerto. '+progress);
 }
 if(legacy.favors<6){
  if(favorHere&&favorReady(s,favorHere.issuer))return neighbor();
  if(favorHere?.kind==='supply'&&c.stock[favorHere.good]>0){const gName=goods[favorHere.good],fee=price(s,here,favorHere.good);return p.gold>=fee?make('Consigue material para un vecino',progress+' '+s.npc[favorHere.issuer].name+' necesita '+gName+'.','buy',favorHere.good,'Comprar '+gName+' · '+fee+' ◈'):work(progress+' Ahorra para ayudar al vecino.')}
  const other=towns.map((_,i)=>i).filter(i=>i!==here).map(i=>({i,q:favor(s,i)})).filter(x=>x.q&&(x.q.kind==='service'||p.goods[x.q.good]>0||s.city[x.i].stock[x.q.good]>0)).sort((a,b)=>path(a.i).length-path(b.i).length)[0];
  if(other)return travel(other.i,'Un vecino de allí necesita ayuda. '+progress);
  return work(progress+' Mañana aparecerán nuevas oportunidades.');
 }
 if(here!==p.seat)return travel(p.seat,'Tus tres huertos y tus favores ya permiten proclamar una carta en tu consejo.');
 if(legacyReady(s))return make('Tu carta espera el sello',progress+' Elige una mejora regional permanente; luego podrás seguir jugando.','tab',4,'Proclamar una carta');
 return work(progress);
}

return {guide,mandateOptions,mandateState,mandateReady,legacyState,legacyReady,fieldYield,travelCost,charterOptions,towns,goods,desired,price,bid,reserved,trade,create,day,act,tick,clone,offer,validate,migrate,wage,eligibleCareer,family,recruit,death,houses,petitions,voteReady,councilReady,relations,relationEffect,relationName,mediationReady,coalition,favor,favorReady,fieldCost,fieldReady,townState}
});
