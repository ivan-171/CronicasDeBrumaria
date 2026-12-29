(function(root,factory){if(typeof module==='object')module.exports=factory();else root.Bruma=factory()})(globalThis,function(){
'use strict';
const towns=[{name:'Puerto de Sal',icon:'⚓',x:19,y:72,base:[8,4,0],trade:'pesca',adj:[1,2]},{name:'Valdetrigo',icon:'🌾',x:36,y:37,base:[14,1,1],trade:'cosecha',adj:[0,2,3]},{name:'Puentegris',icon:'⛨',x:56,y:61,base:[5,5,3],trade:'mercado',adj:[0,1,3,4]},{name:'Bosquealto',icon:'🌲',x:72,y:22,base:[5,13,0],trade:'madera',adj:[1,2,4]},{name:'Peñalumbre',icon:'⛰',x:84,y:70,base:[3,2,12],trade:'minería',adj:[2,3]}];
const goods=['grano','madera','hierro'],base=[4,6,9],jobs=['labrador','artesana','mercader','guardia','sanadora','minero','barquero','carpintera'],first=['Inés','Darío','Lía','Bruno','Mara','Gael','Ada','Nuno','Elsa','Hugo','Vera','Tomás','Alba','Samuel','Nora','Rui'],last=['del Río','de Olmo','Salgado','Tejera','Ferrán','de Mar','Robledo','Vidal'];
const cap=(v,l,h)=>Math.max(l,Math.min(h,v)), clone=x=>JSON.parse(JSON.stringify(x));
function rand(s){s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;return s.rng/4294967296}
function pick(s,a){return a[Math.floor(rand(s)*a.length)]}
function log(s,t,type='world'){s.log.unshift({day:s.day,t,type});s.log=s.log.slice(0,100)}
function price(s,i,g){return cap(Math.round(base[g]*(1.5-s.city[i].stock[g]/120)),2,base[g]*3)}
function create(seed=7841,now=Date.now()){let s={version:1,rng:seed>>>0,day:1,city:towns.map((t,i)=>({stock:[60+i*3,45+i,32+i*2],prosperity:50,unrest:12,leader:i*12,treasury:100})),npc:[],player:{town:1,gold:24,goods:[0,0,0],rep:0,property:false,ap:2,contacts:{},career:'Vecino'},log:[],last:now,offline:false};for(let i=0;i<60;i++)s.npc.push({id:i,name:first[(i+Math.floor(i/12)*3)%16]+' '+last[Math.floor(i/4)%8],town:Math.floor(i/12),family:Math.floor(i/4),job:jobs[i%jobs.length],age:18+Math.floor(rand(s)*46),wealth:18+Math.floor(rand(s)*52),influence:Math.floor(rand(s)*35),mood:50,hunger:0,ambition:Math.floor(rand(s)*100),alive:true,rival:null});for(let i=0;i<5;i++){s.npc[s.city[i].leader].influence=45;s.npc[s.city[i].leader].job='regente'}log(s,'Has llegado a Valdetrigo con 24 monedas. La feria de cosecha es tu primera oportunidad.','player');return s}
function day(s){s.day++;s.player.ap=2;const season=Math.floor((s.day-1)/30)%4;
for(let i=0;i<towns.length;i++){let c=s.city[i],pop=s.npc.filter(n=>n.alive&&n.town===i).length;
for(let g=0;g<3;g++){let prod=towns[i].base[g]+Math.floor(rand(s)*5)-2;if(g===0&&season===3)prod=Math.floor(prod*.65);c.stock[g]=cap(c.stock[g]+prod-(g===0?Math.ceil(pop*.60):2),0,160)}
let hungry=c.stock[0]<10;c.unrest=cap(c.unrest+(hungry?5:-1)+(rand(s)<.07?3:0),0,100);c.prosperity=cap(c.prosperity+(hungry?-3:c.stock[0]>35?1:0),0,100);c.treasury=cap(c.treasury+Math.floor(c.prosperity/25),0,500);
if(rand(s)<.075){let g=pick(s,[0,1,2]),n=6+Math.floor(rand(s)*12);c.stock[g]=Math.max(0,c.stock[g]-n);log(s,towns[i].name+': una mala jornada reduce las reservas de '+goods[g]+'.')}
}
for(let n of s.npc.filter(n=>n.alive)){let c=s.city[n.town];n.hunger=cap(n.hunger+(c.stock[0]<10?3:-2),0,100);n.mood=cap(n.mood+(n.hunger>40?-3:1),0,100);n.wealth=cap(n.wealth+(c.prosperity>30?1:-1),0,300);if(s.day%120===0)n.age++;
if(n.job==='mercader'&&rand(s)<.4){let dest=pick(s,towns[n.town].adj),g=pick(s,[0,1,2]);if(price(s,dest,g)>price(s,n.town,g)&&c.stock[g]>=4){c.stock[g]-=4;s.city[dest].stock[g]=cap(s.city[dest].stock[g]+4,0,160);n.wealth=cap(n.wealth+3,0,300);if(rand(s)<.22)log(s,n.name+' lleva '+goods[g]+' a '+towns[dest].name+'.')}}
if(rand(s)<.045){let o=pick(s,s.npc.filter(m=>m.alive&&m.town===n.town&&m.id!==n.id));if(o&&n.ambition>55){n.rival=o.id;n.influence=cap(n.influence+2,0,100);if(rand(s)<.3)log(s,n.name+' disputa el prestigio de '+o.name+' en '+towns[n.town].name+'.')}}
if(n.age>65&&rand(s)<.002+(n.age-65)*.0004){n.alive=false;log(s,n.name+' ha fallecido. Su familia guarda luto.')}
}
for(let i=0;i<5;i++){let c=s.city[i],lead=s.npc[c.leader],candidates=s.npc.filter(n=>n.town===i&&n.alive).sort((a,b)=>b.influence-a.influence);if(candidates.length&&(!lead.alive||(c.unrest>45&&candidates[0].id!==lead.id&&candidates[0].influence>lead.influence+5))){c.leader=candidates[0].id;c.unrest=Math.max(0,c.unrest-10);log(s,candidates[0].name+' toma el gobierno de '+towns[i].name+' tras '+lead.name+'.','politics')}}
if(s.day%7===0){let dest=pick(s,towns.map((_,i)=>i));let c=s.city[dest];c.stock[0]=cap(c.stock[0]+16,0,160);log(s,'La feria semanal de '+towns[dest].name+' trae nuevas reservas.')}
return s}
function act(s,kind,arg){let p=s.player,c=s.city[p.town];if(kind==='rest'){day(s);return true}if(p.ap<=0)return false;let msg='',cost=1;
if(kind==='work'){let wage=5+Math.floor(c.prosperity/30);p.gold+=wage;p.rep+=1;msg='Trabajaste en '+towns[p.town].trade+' y ganaste '+wage+' monedas.'}
else if(kind==='buy'||kind==='sell'){let g=arg;if(!Number.isInteger(g)||g<0||g>2)return false;let pr=price(s,p.town,g);if(kind==='buy'){if(p.gold<pr||c.stock[g]<1)return false;p.gold-=pr;p.goods[g]++;c.stock[g]--;msg='Compraste '+goods[g]+' por '+pr+'.'}else{if(!p.goods[g]||c.stock[g]>=160)return false;p.gold+=Math.max(1,pr-1);p.goods[g]--;c.stock[g]++;msg='Vendiste '+goods[g]+' por '+Math.max(1,pr-1)+'.'}}
else if(kind==='travel'){if(!towns[p.town].adj.includes(arg)||p.gold<2)return false;p.gold-=2;p.town=arg;msg='Viajaste a '+towns[arg].name+'.'}
else if(kind==='talk'){let n=s.npc[arg];if(!n||!n.alive||n.town!==p.town)return false;p.contacts[arg]=cap((p.contacts[arg]||0)+12,0,100);n.mood=cap(n.mood+2,0,100);p.rep++;msg=n.name+' habla contigo sobre '+(n.rival!==null&&s.npc[n.rival].alive?'su rival '+s.npc[n.rival].name:n.job)+'. Confianza '+p.contacts[arg]+'%.'}
else if(kind==='aid'){if(p.goods[0]<2||c.stock[0]>158)return false;p.goods[0]-=2;c.stock[0]+=2;c.unrest=Math.max(0,c.unrest-4);p.rep+=4;msg='Donaste grano a las familias. La tensión disminuye.'}
else if(kind==='house'){if(p.gold<65||p.rep<8||p.property)return false;p.gold-=65;p.property=true;p.career='Propietario';msg='Compraste tu primera casa. Ahora tienes un lugar en Brumaria.'}
else return false;p.ap-=cost;log(s,msg,'player');return true}
function tick(s,now=Date.now()){if(!s.offline){s.last=now;return 0}let n=cap(Math.floor((now-s.last)/3600000),0,30);for(let i=0;i<n;i++)day(s);if(n){s.last=now;log(s,'Han transcurrido '+n+' días mientras estabas fuera.','player')}return n}
return {towns,goods,price,create,day,act,tick,clone}
});
