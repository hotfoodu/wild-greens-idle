export const CROPS=[
 {name:'荠菜',latin:'Capsella',value:3,color:'#568d51',unlock:0,desc:'春天的第一口鲜。小小一棵，也是大事业的开始。'},
 {name:'马齿苋',latin:'Portulaca',value:6,color:'#7a9e56',unlock:65,desc:'肉乎乎的叶片，藏着双倍的快乐。'},
 {name:'蒲公英',latin:'Taraxacum',value:9,color:'#d2b346',unlock:180,desc:'收割后撒出种子，让附近三株野菜立即成熟。'},
 {name:'野薄荷',latin:'Mentha',value:16,color:'#548c83',unlock:450,desc:'清新的小叶片，让这一镰刀格外值钱。'},
 {name:'发光荠菜',latin:'Capsella lucens',value:40,color:'#b4a145',unlock:900,desc:'变异成功！连夜色也藏不住它的金色光芒。'}
];
export const UPGRADES={blade:{name:'磨一磨镰刀',base:25,factor:1.7,max:10},soil:{name:'松软的沃土',base:40,factor:1.8,max:8},basket:{name:'换个大竹筐',base:55,factor:1.85,max:8},helper:{name:'挖菜阿姨',base:75,factor:1.85,max:8},sheep:{name:'田间小羊',base:220,factor:1.9,max:6},drone:{name:'收菜无人机',base:650,factor:2,max:5}};
export function freshState(){return {version:1,coins:0,earned:0,total:0,cut:0,spring:0,season:1,levels:Object.fromEntries(Object.keys(UPGRADES).map(k=>[k,0])),found:[0],counts:[0,0,0,0,0],sound:false,savedAt:Date.now()};}
export function price(s,key){const u=UPGRADES[key];return s.levels[key]>=u.max?Infinity:Math.ceil(u.base*u.factor**s.levels[key]);}
export function buy(s,key){const p=price(s,key);if(!Number.isFinite(p)||s.coins<p)return false;s.coins-=p;s.levels[key]++;return true;}
export function multiplier(s){return (1+s.spring*.15)*(1+s.levels.basket*.25);}
export function growthSeconds(s){return 8/(1+s.levels.soil*.24);}
export function autoRate(s){return s.levels.helper*.8+s.levels.sheep*2+s.levels.drone*5;}
export function unlocked(s){return CROPS.filter(c=>s.earned>=c.unlock).length;}
export function harvest(s,type){const value=Math.round(CROPS[type].value*multiplier(s));s.coins+=value;s.earned+=value;s.total+=value;s.cut++;s.counts[type]++;if(!s.found.includes(type))s.found.push(type);return value;}
export function springReward(s){return Math.floor(Math.sqrt(s.earned/1800));}
export function prestige(s){const reward=springReward(s);if(reward<1)return null;const next=freshState();next.spring=s.spring+reward;next.season=s.season+1;next.total=s.total;next.found=[...s.found];next.counts=[...s.counts];next.sound=s.sound;return next;}
export function restore(raw){try{const p=JSON.parse(raw);if(p.version!==1)return freshState();const s=freshState();for(const k of ['coins','earned','total','cut','spring','season'])if(Number.isFinite(p[k])&&p[k]>=0)s[k]=p[k];for(const k in UPGRADES)if(Number.isInteger(p.levels?.[k])&&p.levels[k]>=0)s.levels[k]=Math.min(p.levels[k],UPGRADES[k].max);s.found=Array.isArray(p.found)?[...new Set([0,...p.found.filter(x=>Number.isInteger(x)&&x>=0&&x<5)])]:[0];s.counts=s.counts.map((_,i)=>Number.isFinite(p.counts?.[i])?Math.max(0,p.counts[i]):0);s.sound=!!p.sound;s.savedAt=Number.isFinite(p.savedAt)?p.savedAt:Date.now();return s;}catch{return freshState();}}
export function offline(s,now=Date.now()){const seconds=Math.min(7200,Math.max(0,(now-s.savedAt)/1000));if(seconds<30||autoRate(s)===0)return 0;const maturePerSecond=56/growthSeconds(s);const count=Math.floor(Math.min(autoRate(s),maturePerSecond)*seconds*.5);const reward=Math.round(count*3*multiplier(s));s.coins+=reward;s.earned+=reward;s.total+=reward;s.savedAt=now;return reward;}
