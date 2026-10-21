import * as T from 'three';
import {G,M,part,BOX,BALL,CYL,box,ball,rod,batches,seeded} from './model-kit.js?v=5.3';
import {basketModel,toolModel,cropModel} from './item-models.js?v=5.3';
import {MARKET,walkable} from './navigation.js?v=5.3';
export function playerModel(){
 const root=new T.Group(),body=new T.Group();root.add(body);
 // Rounded stitched overalls, linen shirt, boots, a real back basket and five-finger hands.
 box(body,'#e7e1c5',0,1.13,0,.48,.54,.3);box(body,'#6e8c79',0,.85,.035,.49,.36,.34);box(body,'#799985',0,1.12,.172,.3,.3,.045);
 for(const x of [-.17,.17]){box(body,'#799985',x,1.32,.15,.065,.34,.04);ball(body,'#c5b274',x,1.18,.2,.027);}
 box(body,'#96ab91',0,1.03,.203,.19,.1,.018);ball(body,'#d9b894',0,1.65,0,.22,.25,.21);ball(body,'#665b46',0,1.81,-.045,.225,.12,.2);
 for(const x of [-.077,.077]){ball(body,'#414f43',x,1.68,.193,.019,.027,.012);ball(body,'#dbad8c',x*1.4,1.59,.193,.037,.017,.009);}ball(body,'#ddb791',0,1.61,.216,.035,.043,.037);
 part(body,G('player-hat',()=>new T.CylinderGeometry(.25,.28,.16,24)),'#cfb778',0,1.92,0);part(body,G('player-brim',()=>new T.CylinderGeometry(.38,.38,.035,28)),'#d9c38b',0,1.85,0);part(body,G('hat-band',()=>new T.CylinderGeometry(.261,.274,.04,24)),'#819476',0,1.87,0);
 const legs=[],arms=[];for(const side of [-1,1]){const leg=new T.Group();leg.position.set(side*.145,.83,0);rod(leg,[0,0,0],[0,-.59,0],.1,'#668571');box(leg,'#726d50',0,-.68,.055,.22,.2,.34);body.add(leg);legs.push(leg);
 const arm=new T.Group();arm.position.set(side*.31,1.35,0);rod(arm,[0,0,0],[side*.045,-.28,.02],.095,'#e7e1c5');rod(arm,[side*.045,-.28,.02],[side*.045,-.5,.05],.067,'#d2b18c');const hand=new T.Group();hand.position.set(side*.045,-.52,.05);box(hand,'#d9b894',0,0,0,.13,.14,.065);for(let f=0;f<4;f++){const x=(f-1.5)*.031,l=.075+(1-Math.abs(f-1.4)/2)*.025;rod(hand,[x,-.055,.005],[x,-.055-l,.015],.014,'#e0c09c');ball(hand,'#caa880',x,-.07,.025,.015);}rod(hand,[side*.065,0,0],[side*.095,-.07,.04],.023,'#d9b894');arm.add(hand);body.add(arm);arms.push(arm);}
 const backpack=new T.Group();backpack.position.set(0,.84,-.39);backpack.scale.setScalar(.86);const basket=basketModel(0);backpack.add(basket);for(const x of [-.15,.15])rod(body,[x,1.38,-.18],[x,.82,-.27],.035,'#a99060');body.add(backpack);
 const contents=new T.Group();contents.position.y=.51;backpack.add(contents);for(let i=0;i<4;i++){const crop=cropModel(i%2);crop.scale.setScalar(.32);crop.position.set(Math.sin(i*2)*.2,i*.025,Math.cos(i*2)*.2);contents.add(crop);}contents.visible=false;
 const grip=new T.Group();grip.position.set(0,-.59,.04);arms[1].add(grip);const vehicle=new T.Group();vehicle.position.set(0,0,1.15);root.add(vehicle);
 return {root,body,legs,arms,grip,vehicle,backpack,contents};
}
function sign(root,text,x,y,z,color='#f2edd5'){const c=document.createElement('canvas');c.width=512;c.height=144;const a=c.getContext('2d');a.fillStyle=color;a.fillRect(0,0,512,144);a.strokeStyle='#9c936f';a.lineWidth=8;a.strokeRect(8,8,496,128);a.fillStyle='#52664b';a.font='bold 64px Microsoft YaHei, sans-serif';a.textAlign='center';a.fillText(text,256,95);const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;const mesh=new T.Mesh(new T.PlaneGeometry(2.5,.7),new T.MeshStandardMaterial({map:texture,roughness:1,side:T.DoubleSide}));mesh.position.set(x,y,z);root.add(mesh);}
export function marketModel(scene){const r=new T.Group();r.position.set(MARKET.x,0,MARKET.z-1.8);for(const x of [-1.65,1.65])for(const z of [-.7,.7]){rod(r,[x,0,z],[x,2.65,z],.065,'#a78a60');ball(r,'#d0b886',x,2.72,z,.085);}
 for(let i=0;i<9;i++)box(r,i%2?'#c8b987':'#7b9b7a',-1.8+i*.45,2.65,0,.45,.065,2.1,0,.02);box(r,'#c3a87b',0,.94,0,3.5,.14,1.5);for(let i=0;i<12;i++)box(r,i%3?'#b99c6c':'#c3aa7a',-1.63+i*.3,.5,.65,.27,.8,.12);
 for(let i=0;i<3;i++){const basket=basketModel();basket.scale.setScalar(.64);basket.position.set(-1.05+i*1.05,1.02,0);r.add(basket);const crop=cropModel([0,7,2][i]);crop.scale.setScalar(.45);crop.position.copy(basket.position);crop.position.y+=.3;r.add(crop);}sign(r,'山野收购站',0,2.15,-.68);box(r,'#9d8b63',2.25,.55,.15,.55,1.1,.55);sign(r,'售卖 E',2.25,1.35,-.15);return r;}
export function decorate(scene){const root=new T.Group(),b=batches(root),r=seeded(1029+scene*1009);root.add(marketModel(scene));
 // Ground colour islands and fine grass frame the playable area instead of fencing it in.
 const blade=G('fine-grass',()=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-.035,0,0,.035,0,0,.06,.37,.015,-.02,.17,.035],3));g.setIndex([0,1,3,1,2,3]);g.computeVertexNormals();return g;});
 for(let i=0;i<850;i++){const x=r(-28,26),z=r(-5,25);if(Math.hypot(x+5,z-15)<3||!walkable(scene,x,z,1))continue;b.add(blade,M(['#769260','#88a36b','#a3b37b'][i%3],{side:T.DoubleSide}),x,.015,z,r(.8,1.5),r(.45,1),r(.8,1.3),0,r(0,6));if(i%8===0){const h=r(.15,.4);b.add(CYL(),'#739258',x,h/2,z,.012,h,.012);for(let p=0;p<5;p++){const a=p*1.256;b.add(BALL(),['#e7d89f','#eee6d3','#b8c9ad'][scene%3],x+Math.cos(a)*.055,h, z+Math.sin(a)*.055,.045,.018,.035);}b.add(BALL(),'#d4b768',x,h+.01,z,.024,.018,.024);}}
 // Rustic field objects: carved signpost, bench, stacked crates, log pile and watering can.
 for(const x of [-10,-9])b.add(CYL(),'#9f8c66',x,.35,17,.07,.7,.07);b.add(BOX(),'#b5a17b',-9.5,.62,17,1.8,.11,.6);b.add(BOX(),'#b5a17b',-9.5,1.02,17.24,1.8,.4,.08);
 b.add(CYL(),'#a48b63',-1,.85,15,.06,1.7,.06);b.add(BOX(),'#d0bc8d',-1,1.48,15,.95,.3,.09,0,.08);
 for(let j=0;j<3;j++){const x=-2+j*.7;for(let k=0;k<3;k++)b.add(BOX(),'#ad936b',x,.13+k*.16,19,.65,.1,.65);for(const dx of [-.28,.28])b.add(BOX(),'#8b7956',x+dx,.3,18.73,.06,.5,.07);}
 for(let i=0;i<7;i++)b.add(CYL(),i%2?'#aa946e':'#8e7c5b',-11+(i%3)*.32,.18+Math.floor(i/3)*.24,19,.14,.95,.14,Math.PI/2,0,.05);
 const can=new T.Group();part(can,G('watercan',()=>new T.CylinderGeometry(.22,.25,.39,16)),'#86a6a1',0,.25,0);rod(can,[.18,.22,0],[.5,.48,0],.045,'#86a6a1');part(can,G('waterhandle',()=>new T.TorusGeometry(.25,.025,7,24,Math.PI)),'#86a6a1',-.1,.46,0);can.position.set(-7.5,0,17.5);root.add(can);
 b.flush();return root;
}
