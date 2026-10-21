import * as T from 'three';
import {G,M,BOX,BALL,CYL,part,box,ball,rod,batches,seeded} from './model-kit.js?v=5.3';
// Small handcrafted landmarks keep each map recognisable from a player's height.
export function scenicDetails(id){const root=new T.Group(),b=batches(root),animated=[],r=seeded(728+id*101);const wood='#ae946c',trim='#d2bf97',stone=id===4?'#73948b':'#babda5';
 function lamp(x,z,night=false){b.add(CYL(),wood,x,.7,z,.045,1.4,.045);b.add(BOX(),stone,x,1.45,z,.42,.12,.42);b.add(BOX(),M(night?'#cedab0':'#e9e2c1',night?{emissive:'#cedb9b',emissiveIntensity:.8}:{}),x,1.68,z,.24,.36,.24);b.add(BOX(),'#82917b',x,1.91,z,.43,.1,.43);for(const dx of [-.14,.14])for(const dz of [-.14,.14])b.add(BOX(),wood,x+dx,1.7,z+dz,.035,.38,.035);}
 function shrub(x,z,s=1){for(let j=0;j<6;j++)b.add(BALL(),['#6b8c5d','#8ea873','#a7ba84'][j%3],x+Math.sin(j*2.4)*s*.35,.3*s+Math.cos(j)*s*.1,z+Math.cos(j*2.4)*s*.35,s*.4,s*.3,s*.4);}
 function stones(x,z,length,angle=0){for(let i=0;i<length;i++){const a=i*.7;b.add(G('detail-stone',()=>new T.IcosahedronGeometry(1,1)),stone,x+Math.sin(angle)*a,.045,z+Math.cos(angle)*a,r(.3,.48),.07,r(.25,.4),0,r(0,6));}}
 if(id===0){
  for(let i=0;i<9;i++){shrub(1.7+i*.8,-3.9,.65);for(let j=0;j<3;j++)b.add(BALL(),'#ece6cb',1.7+i*.8+Math.sin(j*2.4)*.15,.46,-3.9+Math.cos(j*2.4)*.15,.045,.04,.045);}stones(-3,14,8,-.5);
  // Detailed stone well with a small winch and rope in the cottage garden.
  const well=new T.Group();well.position.set(11,0,-1);for(let row=0;row<3;row++)for(let j=0;j<12;j++){const a=(j+row%2*.5)*Math.PI/6;box(well,j%3?'#b0b19b':'#c3c0a8',Math.sin(a)*.65,.13+row*.21,Math.cos(a)*.65,.35,.2,.22,a);}
  for(const x of [-.86,.86])rod(well,[x,0,0],[x,2.1,0],.065,wood);for(const side of [-1,1])box(well,'#879676',side*.48,2.17,0,1.08,.09,1.8,0,-side*.3);rod(well,[-.9,1.6,0],[.9,1.6,0],.07,wood);rod(well,[0,1.62,0],[0,.6,0],.012,'#bdac83');const bucket=new T.Mesh(G('well-bucket',()=>new T.CylinderGeometry(.18,.14,.28,12)),M('#a38c65'));bucket.position.set(0,.68,0);well.add(bucket);root.add(well);shrub(12.3,-1,.9);
 }else if(id===1){
  // Mill house and paddle wheel sit on the far bank, behind the footbridge.
  const mill=new T.Group();mill.position.set(15.2,0,-15.5);box(mill,'#e1d6b8',0,1.4,0,3.4,2.7,3);for(const x of [-1.6,1.6])box(mill,wood,x,1.4,1.55,.14,2.8,.13);box(mill,'#b4a17a',0,.3,0,3.8,.6,3.4);for(const side of [-1,1])box(mill,'#829a7e',side*.93,3,0,2.2,.13,3.6,0,-side*.34);box(mill,'#5e817c',.7,1.8,1.53,.65,.7,.06);box(mill,'#9b835e',-.7,1.1,1.56,.85,1.7,.09);root.add(mill);
  const wheel=new T.Group();wheel.position.set(12.9,1.23,-14.5);wheel.rotation.z=Math.PI/2;for(const y of [-.28,.28])part(wheel,G('mill-rim',()=>new T.TorusGeometry(1.15,.065,8,36)),wood,0,y,0,1,1,1,Math.PI/2);for(let i=0;i<12;i++){const a=i*Math.PI/6;rod(wheel,[0,0,0],[Math.sin(a)*1.13,0,Math.cos(a)*1.13],.04,wood);box(wheel,trim,Math.sin(a)*1.15,0,Math.cos(a)*1.15,.36,.65,.11,a);}root.add(wheel);animated.push({kind:'wheel',mesh:wheel});
  stones(4,-5,9,1.58);for(let i=0;i<5;i++)shrub(17+i*.5,-10,.6);lamp(4.7,-6);lamp(12.6,-6);
 }else if(id===2){
  const hut=new T.Group();hut.position.set(-18,0,-14);for(const x of [-1.4,1.4])for(const z of [-1.25,1.25])rod(hut,[x,0,z],[x,2.7,z],.075,'#84936c');box(hut,stone,0,.13,0,3.5,.26,3.2);for(let i=0;i<9;i++)box(hut,'#a7a27e',-1.48+i*.37,.3,0,.32,.09,2.8);for(const side of [-1,1])box(hut,'#72846b',side*.87,2.9,0,2,.14,3.6,0,-side*.4);box(hut,'#8e9c76',0,3.3,0,.2,.14,3.8);box(hut,wood,0,.82,-1,2.4,.1,.5);root.add(hut);
  stones(-15,-10,12,-.3);lamp(-14,-7);lamp(-16,-11);for(let i=0;i<7;i++)shrub(-21+i*.6,-10,.55);
  // Split bamboo water spout over a rough stone basin.
  part(root,G('stone-basin',()=>new T.TorusGeometry(.45,.16,10,24)),stone,6,.38,-6,1,1,.65,Math.PI/2);rod(root,[5.7,0,-6.6],[5.7,1.3,-6.6],.06,'#8b9f6b');rod(root,[5.7,1.25,-6.6],[6.2,1.17,-6.1],.045,'#b2bf82');
 }else if(id===3){
  const windmill=new T.Group();windmill.position.set(-18,3.6,-23);part(windmill,G('windmill-body',()=>new T.CylinderGeometry(.9,1.45,4.8,14)),M('#dfd6b9'),0,2.4,0);part(windmill,G('windmill-roof',()=>new T.ConeGeometry(1.22,1.6,14)),'#8d9d79',0,5.5,0);box(windmill,wood,0,1,.0,.7,1.8,2.65);const blades=new T.Group();blades.position.set(0,3.8,1.1);for(let i=0;i<4;i++){const a=i*Math.PI/2,arm=new T.Group();arm.rotation.z=a;rod(arm,[0,0,0],[0,2.6,0],.055,wood);for(let j=0;j<6;j++)box(arm,trim,.28,1.1+j*.25,0,.65,.18,.07);blades.add(arm);}ball(blades,'#ac926b',0,0,.05,.17);windmill.add(blades);root.add(windmill);animated.push({kind:'windmill',mesh:blades});
  for(let row=0;row<3;row++)for(let i=0;i<26;i++)b.add(BOX(),i%3?'#c0b995':'#aca88a',-20+i*1.57,.15+row*.16,-6.45,1.5,.15,.22,0,r(-.02,.02));stones(8,4,13,.15);lamp(8,-4);shrub(-18,3,1.2);shrub(-17,4,.8);
 }else{
  const pads=G('lily-pad',()=>new T.CircleGeometry(1,20).rotateX(-Math.PI/2));for(let i=0;i<20;i++){const a=r(0,6),d=r(.3,.85),x=10+Math.cos(a)*5*d,z=-8+Math.sin(a)*9*d;b.add(pads,M('#668f79',{side:T.DoubleSide}),x,.04,z,.24+r()*.2,1,.24+r()*.2);if(i%3===0){for(let j=0;j<7;j++){const aa=j*.897;b.add(BALL(),M('#d7dfb5',{emissive:'#a8c196',emissiveIntensity:.2}),x+Math.sin(aa)*.07,.12,z+Math.cos(aa)*.07,.05,.08,.035,0,aa,.2);}b.add(BALL(),'#ded296',x,.15,z,.045,.03,.045);}}
  for(let i=0;i<13;i++)b.add(BOX(),'#879b81',2.5+i*.27,.2,1, .26,.13,1.5);for(const x of [2.4,5.9])for(const z of [.2,1.8])b.add(CYL(),'#728b76',x,.35,z,.055,.7,.055);lamp(1.8,1,true);lamp(-11,-7,true);lamp(-12,2,true);
  for(let i=0;i<8;i++){const x=-10+Math.sin(i*2.4)*1.5,z=-9+Math.cos(i*2.4)*1.5;shrub(x,z,.7);}stones(-11,-7,14,.15);
 }
 b.flush();return {root,animated};}
