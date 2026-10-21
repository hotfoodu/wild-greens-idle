import * as T from 'three';
import {G,M,BOX,BALL,CYL,seeded,batches,box,ball,rod} from './model-kit.js?v=5.3';
export const THEMES=[
 {sky:'#d5e4dc',fog:'#d4dfc8',ground:'#a3b97a',hemi:'#f7f5db',shade:'#718553',sun:'#fff1d2',power:2.6},
 {sky:'#d4e9e8',fog:'#c1dcd0',ground:'#9cbd8e',hemi:'#e6f4e7',shade:'#668c72',sun:'#f9f0d3',power:2.35},
 {sky:'#b8d2c8',fog:'#b4cdbd',ground:'#86a781',hemi:'#e0eddb',shade:'#4d7867',sun:'#e7f0d3',power:1.9},
 {sky:'#e0bdb1',fog:'#d5c4a7',ground:'#adb175',hemi:'#f4ddbd',shade:'#8d8563',sun:'#ffcc8c',power:2.4},
 {sky:'#122b3c',fog:'#24494d',ground:'#466e60',hemi:'#bfd5d0',shade:'#2a584b',sun:'#a8c5e0',power:1.1}
];
export function createLandscape(id){const root=new T.Group(),animated=[],r=seeded(1526+id*891),b=batches(root),theme=THEMES[id];
 const ground=new T.Mesh(new T.PlaneGeometry(140,140),M(theme.ground));ground.rotation.x=-Math.PI/2;ground.position.y=-.045;ground.receiveShadow=true;root.add(ground);
 const rockGeo=G('land-rock',()=>{const g=new T.IcosahedronGeometry(1,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),v=1+Math.sin(x*3+y*5+z*2)*.07;p.setXYZ(i,x*v,y*v,z*v);}g.computeVertexNormals();return g;});
 const tone=id===4?['#345f61','#456d69','#597f71']:id===3?['#aaa87c','#b9b587','#9ba17b']:['#91b08a','#a4bd92','#b5c69d'];
 for(let i=0;i<14;i++)b.add(BALL(),tone[i%3],-62+i*10,-.8,-31-r(0,12),r(9,15),r(4,9),r(8,14));
 function tree(x,z,size=1,pink=false){const bark=id===4?'#4e6c61':'#8c8261';b.add(CYL(),bark,x,size*1.5,z,.18*size,size*3,.18*size,0,0,.035);for(let j=0;j<9;j++){const a=j*2.4,rr=r(.2,.85)*size,c=pink?['#e0c4bb','#e5cfc2','#c7bdb0'][j%3]:id===4?['#3f7262','#4e806a','#5a8970'][j%3]:['#84a367','#9ab47a','#adc18a'][j%3];b.add(BALL(),c,x+Math.cos(a)*rr,(3.3+r(-.35,.5))*size,z+Math.sin(a)*rr,r(.65,1.1)*size,r(.7,1.1)*size,r(.7,1.1)*size);}}
 function rock(x,z,size=1){b.add(rockGeo,id===4?'#66867c':'#aaaF96',x,size*.22,z,size,size*.42,size*.75,0,r(0,6.28));}
 function blossom(x,z,color='#f3eed6'){const y=r(.25,.55);b.add(CYL(),'#74925d',x,y*.5,z,.01,y,.01);for(let k=0;k<5;k++){const a=k*Math.PI*.4;b.add(BALL(),color,x+Math.cos(a)*.065,y,z+Math.sin(a)*.065,.055,.022,.035,0,-a);}b.add(BALL(),'#d7b968',x,y+.025,z,.04,.02,.04);}
 const grass=G('meadow-blade',()=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-.03,0,0,.03,0,0,.04,.29,.04,0,.12,.02],3));g.setIndex([0,1,3,1,2,3]);g.computeVertexNormals();return g;});
 function meadow(){for(let i=0;i<2300;i++){const x=r(-24,24),z=r(-20,21);if(x>-12.5&&x<6&&z>-5.5&&z<12&&r()>.17)continue;if(id===1&&x>6.1&&x<14)continue;const s=r(.6,1.5),color=id===4?'#60886a':id===2?'#769b6d':id===3?'#a2ae6e':'#8eac72';b.add(grass,M(color,{side:T.DoubleSide}),x,.015,z,s,s,s,0,r(0,6.28));}}
 if(id===1){
  // One continuous stream, curved banks, a planked footbridge and reeds.
  const pts=[],ix=[];for(let i=0;i<=45;i++){const z=-37+i*1.5,cx=9.8+Math.sin(z*.13)*2.1;pts.push(cx-2.25,.013,z,cx+2.25,.013,z);if(i<45){const k=i*2;ix.push(k,k+2,k+1,k+1,k+2,k+3);}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(ix);g.computeVertexNormals();const water=new T.Mesh(g,M('#7fbdb5',{metalness:.12,roughness:.35,transparent:true,opacity:.88}));water.receiveShadow=true;root.add(water);animated.push({kind:'water',mesh:water});
  for(let i=0;i<62;i++){const z=r(-23,25),cx=9.8+Math.sin(z*.13)*2.1,x=cx+(i%2?1:-1)*r(2.2,2.8);rock(x,z,r(.25,.58));if(i%3===0)for(let j=0;j<3;j++)b.add(CYL(),'#88a369',x+j*.05,.3,z,.012,.65,.012,0,0,r(-.17,.17));}
  const bridgeZ=-7,cx=9.8+Math.sin(bridgeZ*.13)*2.1;for(let i=0;i<17;i++)b.add(BOX(),i%3?'#af956b':'#c3ab80',cx-3.1+i*.39,.24,bridgeZ,.4,.14,1.65,0,0,Math.sin(i/16*Math.PI)*.025);for(const side of [-1,1]){for(const x of [cx-3.1,cx+3.1])b.add(BOX(),'#a08c66',x,.83,bridgeZ+side*.86,.12,1.2,.12);b.add(BOX(),'#b29e75',cx,1.13,bridgeZ+side*.86,6.3,.09,.09);}
  for(let i=0;i<15;i++)tree(r(-24,4),r(-26,-13),r(.8,1.2),i%4===0);tree(-13,1,1.2,true);tree(17,-4,1.2,true);for(let i=0;i<130;i++)blossom(r(-16,-11.5),r(-6,12),['#e5bbb4','#f3eed6','#e4d08c'][i%3]);
  for(let i=0;i<16;i++){const material=new T.MeshBasicMaterial({color:'#d7f2df',transparent:true,opacity:.35});const m=new T.Mesh(new T.PlaneGeometry(r(.15,.5),.018),material);m.rotation.x=-Math.PI/2;const z=r(-15,18);m.position.set(9.8+Math.sin(z*.13)*2.1+r(-1.5,1.5),.04,z);root.add(m);animated.push({kind:'ripple',mesh:m,base:m.position.clone(),phase:r(0,6)});}
 }else if(id===2){
  const bambooLeaf=G('bamboo-leaf',()=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([0,0,0,-.085,.25,.02,0,.72,0,.105,.22,-.015],3));g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();return g;});function bamboo(x,z,h=5){for(let stem=0;stem<3;stem++){const sx=x+(stem-1)*.3,sz=z+Math.sin(stem)*.23;for(let j=0;j<8;j++){const y=h*(j+.5)/8;b.add(CYL(),['#668e68','#729a72','#4c7d60'][stem],sx+j*.025,y,sz,.07,h/8-.025,.07);b.add(CYL(),'#a4bc85',sx+j*.025,y+h/16,sz,.081,.04,.081);}for(let j=2;j<8;j++){const y=h*j/8,side=j%2?1:-1;for(let leaf=0;leaf<4;leaf++)b.add(bambooLeaf,M('#507e5e',{side:T.DoubleSide}),sx+side*leaf*.13,y+leaf*.025,sz,.95,1.0,1,0,side*.4,j%2?-.95:.95);}}}
  for(let i=0;i<33;i++){let x=r(-22,22),z=r(-25,15);if(x>-12&&x<6&&z>-6&&z<13)x=i%2?-14:12;bamboo(x,z,r(4.2,7));}for(let i=0;i<13;i++)rock(r(7,11),-8+i*1.6,r(.5,1));for(let i=0;i<12;i++)rock(r(-15,-12),r(-8,14),r(.3,.7));
  for(let i=0;i<5;i++){const m=new T.Mesh(new T.PlaneGeometry(47,5),new T.MeshBasicMaterial({color:'#e3ecda',transparent:true,opacity:.045,depthWrite:false,side:T.DoubleSide}));m.position.set(0,1.8+i*.35,-10-i*3);root.add(m);animated.push({kind:'mist',mesh:m,base:m.position.clone(),phase:i});}
  box(root,'#8e9b72',7,.52,1,2.5,.18,.55);for(const x of [6,8])box(root,'#758568',x,.25,1,.15,.5,.4);
 }else if(id===3){
  // Real raised terraces recede into the hills; the playable clearing stays level.
  for(let i=0;i<7;i++){const z=-8-i*3.1,y=.4+i*.58,width=43-i*2;b.add(BOX(),['#a3aa72','#b8bb7b','#b2b37a'][i%3],0,y*.5-.03,z,width,y,3.08);b.add(BOX(),'#c8c49a',0,y+.012,z+1.35,width,.055,.15);b.add(BOX(),'#a8c0a1',0,y+.018,z-.8,width-.3,.03,.14);for(let j=0;j<42-i*2;j++)for(let row=0;row<2;row++)b.add(grass,M('#7e985b',{side:T.DoubleSide}),-width*.47+j*width/(43-i*2),y+.05,z-.2+row*.65,1.3,1.2,1.3,0,.2);}
  tree(-14,2,1.2);tree(15,-1,1.1);for(let i=0;i<12;i++){const y=i*.15,z=-4-i*.78;b.add(BOX(),'#b4af8c',9.3,y+.08,z,1.7,.16,.82);}for(let i=0;i<25;i++)blossom(r(-16,-12),r(-5,13),'#e3ce8c');
  // A distant field hut anchors the original village-to-terrace connection.
  box(root,'#d9c9a9',10,3.7,-19,3.4,1.8,2.9);box(root,'#7c8a68',9.2,4.9,-19,2.1,.13,3.4,0,.4);box(root,'#6c7d61',10.8,4.9,-19,2.1,.13,3.4,0,-.4);box(root,'#8e8467',10,3.5,-17.51,.65,1.4,.12);ball(root,M('#f5d798',{emissive:'#f2ca8e',emissiveIntensity:.5}),-9,12,-39,2.4);
 }else{
  // Moonlit pond, mossy rocks, old trees and floating fireflies.
  const pond=new T.Mesh(new T.CircleGeometry(1,64),M('#426f80',{metalness:.2,roughness:.28,emissive:'#183f52',emissiveIntensity:.25}));pond.rotation.x=-Math.PI/2;pond.scale.set(6,10,1);pond.position.set(10,.01,-8);root.add(pond);for(let i=0;i<38;i++){const a=i*Math.PI*2/38;rock(10+Math.cos(a)*6.2,-8+Math.sin(a)*10.2,r(.3,.9));}
  for(let i=0;i<17;i++)tree(r(-28,27),r(-28,-17),r(.9,1.55));tree(-15,1,1.5);tree(17,6,1.4);
  const moon=new T.Mesh(BALL(),new T.MeshBasicMaterial({color:'#e0e9c1'}));moon.position.set(-10,18,-42);moon.scale.setScalar(2);root.add(moon);
  const starPositions=[];for(let i=0;i<160;i++)starPositions.push(r(-65,65),r(17,42),r(-75,-36));const stars=new T.BufferGeometry();stars.setAttribute('position',new T.Float32BufferAttribute(starPositions,3));root.add(new T.Points(stars,new T.PointsMaterial({color:'#d9e7d4',size:.12,sizeAttenuation:true,transparent:true,opacity:.75})));
  for(let i=0;i<40;i++){const m=new T.Mesh(G('firefly',()=>new T.SphereGeometry(.025,5,4)),new T.MeshBasicMaterial({color:i%4?'#dbe79a':'#a5e0ca',transparent:true,opacity:.9}));m.position.set(r(-15,15),r(.6,3.4),r(-9,14));root.add(m);animated.push({kind:'firefly',mesh:m,base:m.position.clone(),phase:r(0,7)});}
  for(let i=0;i<28;i++){const x=i%2?r(7,12):r(-15,-12),z=r(-5,13),y=r(.13,.28);b.add(CYL(),'#95b7a4',x,y*.5,z,.035,y,.035);b.add(BALL(),M(i%3?'#a0c6a6':'#8cb9c1',{emissive:'#678d73',emissiveIntensity:.45}),x,y,z,.16,.09,.16);}
 }
 meadow();b.flush();return {root,animated,pickables:[],plants:[]};
}
