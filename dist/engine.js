export const PLANT_COUNT=56;
export const CROPS=[
 {name:'荠菜',latin:'Capsella',value:6,dig:2.4,regen:45,color:'#568d51',unlock:0,desc:'根浅叶嫩，适合慢慢练习。每一株都值得耐心。'},
 {name:'马齿苋',latin:'Portulaca',value:12,dig:3.6,regen:65,color:'#7a9e56',unlock:180,desc:'肉乎乎的叶片扎着结实的根，需要多挖一会儿。'},
 {name:'蒲公英',latin:'Taraxacum',value:22,dig:5,regen:85,color:'#d2b346',unlock:600,desc:'挖出后，种子让附近三株野菜增加 20% 生长进度。'},
 {name:'野薄荷',latin:'Mentha',value:38,dig:6.5,regen:110,color:'#548c83',unlock:1800,desc:'溪畔与竹林里的清香。耐心挖出完整的根。'},
 {name:'发光荠菜',latin:'Capsella lucens',value:85,dig:9,regen:150,color:'#b4a145',unlock:6000,desc:'梯田与秘境里的稀有变异，长久等待换来金色收获。'}
];
export const TOOLS=[
 {name:'徒手挖取',cost:0,count:1,speed:1,reach:32,icon:'hand',desc:'从双手开始，一次认真挖一株。'},
 {name:'木柄小铲',cost:120,count:2,speed:1.08,reach:68,icon:'shovel',desc:'铲松根旁的泥土，同时照顾两株。'},
 {name:'短柄锄头',cost:650,count:3,speed:1.2,reach:92,icon:'hoe',desc:'一锄松开一小片，挖菜开始得心应手。'},
 {name:'弧刃镰刀',cost:2400,count:5,speed:1.35,reach:119,icon:'sickle',desc:'轻轻一带，五株野菜一起进筐。'},
 {name:'双刃长镰',cost:8500,count:8,speed:1.5,reach:154,icon:'scythe',desc:'更长的柄，更从容的大范围收获。'},
 {name:'手推割草机',cost:28000,count:12,speed:1.75,reach:190,icon:'mower',desc:'推着走一走，收下一整片春天。'},
 {name:'田野收割车',cost:85000,count:18,speed:2.1,reach:240,icon:'tractor',desc:'大规模收获，但好野菜依然需要时间。'}
];
export const SCENES=[
 {name:'青山村南坡',short:'南坡',cost:0,bonus:1,hardness:1,crops:[0,1,2],weather:'晴空 · 微风',subtitle:'炊烟升起的地方，一切从这里开始。',palette:['#d9e9df','#f4edcc','#c5d396','#809b65','#abc780','#c3d79a'],land:'south'},
 {name:'溪畔花甸',short:'溪畔',cost:800,bonus:1.3,hardness:1.05,crops:[0,1,2,3],weather:'水光 · 花香',subtitle:'沿着清澈的小溪，寻找薄荷的香气。',palette:['#d7ebed','#eef5df','#b3d8c5','#6caaa1','#a4c7a0','#c2dbad'],land:'river'},
 {name:'雾隐竹林',short:'竹林',cost:3500,bonus:1.7,hardness:1.12,crops:[1,2,3],weather:'薄雾 · 竹风',subtitle:'走进竹影深处，让时间再慢一点。',palette:['#b6d1cb','#e4e9cf','#9bbcaf','#508c7d','#85af8c','#b6cba2'],land:'bamboo'},
 {name:'落霞梯田',short:'梯田',cost:12000,bonus:2.3,hardness:1.22,crops:[0,1,3,4],weather:'晚霞 · 山岚',subtitle:'夕阳落在层层田埂上，金色叶片正发亮。',palette:['#dbb6ac','#f7dfb1','#c6b3a0','#918c77','#b2ad73','#d5c58d'],land:'terrace'},
 {name:'萤火秘境',short:'秘境',cost:40000,bonus:3.2,hardness:1.35,crops:[2,3,4],weather:'星夜 · 萤火',subtitle:'越过月光与星河，遇见野菜的另一面。',palette:['#182c42','#526c74','#3d6470','#234e54','#447c67','#739a7c'],land:'night'}
];
export const UPGRADES={soil:{name:'松软的沃土',base:180,factor:2.1,max:8},basket:{name:'换个大竹筐',base:260,factor:2.2,max:8},helper:{name:'挖菜阿姨',base:420,factor:2.25,max:8},sheep:{name:'田间小羊',base:2200,factor:2.4,max:6},drone:{name:'收菜无人机',base:12000,factor:2.6,max:5}};
export function freshState(){return {version:2,coins:0,earned:0,total:0,cut:0,spring:0,season:1,tool:0,ownedTools:[0],scene:0,ownedScenes:[0],fields:{},levels:Object.fromEntries(Object.keys(UPGRADES).map(k=>[k,0])),found:[],counts:[0,0,0,0,0],sound:false,savedAt:Date.now()};}
export const toolOf=s=>TOOLS[s.tool]||TOOLS[0];
export const sceneOf=s=>SCENES[s.scene]||SCENES[0];
export function price(s,key){const u=UPGRADES[key];return !u||s.levels[key]>=u.max?Infinity:Math.ceil(u.base*u.factor**s.levels[key]);}
export function buy(s,key){const p=price(s,key);if(!Number.isFinite(p)||s.coins<p)return false;s.coins-=p;s.levels[key]++;return true;}
export function buyTool(s,id){if(!Number.isInteger(id)||!TOOLS[id])return false;if(s.ownedTools.includes(id)){s.tool=id;return true;}if(!s.ownedTools.includes(id-1)||s.coins<TOOLS[id].cost)return false;s.coins-=TOOLS[id].cost;s.ownedTools.push(id);s.tool=id;return true;}
export function unlockScene(s,id){if(!Number.isInteger(id)||!SCENES[id])return false;if(s.ownedScenes.includes(id)){s.scene=id;return true;}if(s.coins<SCENES[id].cost)return false;s.coins-=SCENES[id].cost;s.ownedScenes.push(id);s.scene=id;return true;}
export function multiplier(s){return (1+s.spring*.1)*(1+s.levels.basket*.18)*sceneOf(s).bonus;}
export function growthSeconds(s,type=0){return CROPS[type].regen/(1+s.levels.soil*.1);}
export function digSeconds(s,type=0){return CROPS[type].dig*sceneOf(s).hardness/toolOf(s).speed;}
export function workerPower(s){return s.levels.helper*.24+s.levels.sheep*.55+s.levels.drone*1.3;}
export function autoRate(s){return workerPower(s)/(CROPS[0].dig*sceneOf(s).hardness);}
export function availableCrops(s){return sceneOf(s).crops.filter((i,j)=>j===0||s.earned>=CROPS[i].unlock);}
export function unlocked(s){return CROPS.filter(c=>s.earned>=c.unlock).length;}
export function harvest(s,type){const value=Math.round(CROPS[type].value*multiplier(s));s.coins+=value;s.earned+=value;s.total+=value;s.cut++;s.counts[type]++;if(!s.found.includes(type))s.found.push(type);return value;}
export function advanceDig(s,plants,ids,dt){const done=[];if(!Number.isFinite(dt)||dt<=0)return done;for(const id of [...new Set(ids)].slice(0,toolOf(s).count)){const p=plants.find(q=>q.id===id);if(!p||p.growth<1||p.work>=1)continue;p.work=Math.min(1,p.work+dt/digSeconds(s,p.type));if(p.work>=1)done.push(p.id);}return done;}
export function advanceWorker(s,plants,exclude,dt){const p=plants.find(q=>q.growth>=1&&q.work<1&&!exclude.includes(q.id));if(!p||workerPower(s)===0)return [];p.work=Math.min(1,p.work+dt*workerPower(s)/(CROPS[p.type].dig*sceneOf(s).hardness));return p.work>=1?[p.id]:[];}
export function springReward(s){return Math.floor(Math.sqrt(s.earned/18000));}
export function prestige(s){const reward=springReward(s);if(reward<1)return null;const n=freshState();n.spring=s.spring+reward;n.season=s.season+1;n.total=s.total;n.found=[...s.found];n.counts=[...s.counts];n.ownedScenes=[...s.ownedScenes];n.sound=s.sound;return n;}
const validIds=(p,max,includeZero=true)=>[...new Set([...(includeZero?[0]:[]),...(Array.isArray(p)?p.filter(i=>Number.isInteger(i)&&i>=0&&i<max):[])])];
export function restore(raw){try{const p=JSON.parse(raw);if(!p||![1,2].includes(p.version))return freshState();const s=freshState();for(const k of ['coins','earned','total','cut','spring','season'])if(Number.isFinite(p[k])&&p[k]>=0)s[k]=p[k];s.season=Math.max(1,Math.floor(s.season));for(const k in UPGRADES)if(Number.isInteger(p.levels?.[k])&&p.levels[k]>=0)s.levels[k]=Math.min(p.levels[k],UPGRADES[k].max);s.found=validIds(p.found,5,false);s.counts=s.counts.map((_,i)=>Number.isFinite(p.counts?.[i])?Math.max(0,Math.floor(p.counts[i])):0);s.sound=!!p.sound;s.savedAt=Number.isFinite(p.savedAt)?p.savedAt:Date.now();if(p.version===2){s.ownedTools=validIds(p.ownedTools,TOOLS.length);s.tool=s.ownedTools.includes(p.tool)?p.tool:0;s.ownedScenes=validIds(p.ownedScenes,SCENES.length);s.scene=s.ownedScenes.includes(p.scene)?p.scene:0;for(const [id,list] of Object.entries(p.fields||{})){if(!s.ownedScenes.includes(Number(id))||!Array.isArray(list)||list.length!==PLANT_COUNT)continue;s.fields[id]=list.map((q,i)=>({id:i,type:Number.isInteger(q.type)&&q.type>=0&&q.type<5?q.type:0,growth:Number.isFinite(q.growth)?Math.max(0,Math.min(1,q.growth)):0,work:Number.isFinite(q.work)?Math.max(0,Math.min(.999,q.work)):0}));}}else{const blade=Math.min(10,Math.max(0,Number(p.levels?.blade)||0));for(let i=0;i<blade;i++)s.coins+=Math.ceil(25*1.7**i);}return s;}catch{return freshState();}}
export function offline(s,now=Date.now()){const seconds=Math.min(7200,Math.max(0,(now-s.savedAt)/1000));if(seconds<1)return 0;const cap=PLANT_COUNT/Math.max(...CROPS.map((c,i)=>growthSeconds(s,i)));const count=Math.floor(Math.min(autoRate(s),cap)*seconds*.5);const reward=Math.round(count*6*multiplier(s));if(seconds>=30){s.coins+=reward;s.earned+=reward;s.total+=reward;}for(const list of Object.values(s.fields))for(const p of list)p.growth=Math.min(1,p.growth+seconds/growthSeconds(s,p.type));s.savedAt=now;return seconds>=30?reward:0;}
