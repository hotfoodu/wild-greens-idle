import * as T from 'three';
import {RoundedBoxGeometry} from './vendor/RoundedBoxGeometry.js';
let seed=91823;
const rand=(a=0,b=1)=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return a+seed/4294967296*(b-a);};
const TAU=Math.PI*2;
function paintedTexture(kind){const c=document.createElement('canvas');c.width=c.height=256;const p=c.getContext('2d');p.fillStyle=kind==='wood'?'#c2a879':kind==='plaster'?'#e4decb':'#b1b0a2';p.fillRect(0,0,256,256);for(let i=0;i<2200;i++){p.globalAlpha=rand(.015,.09);p.fillStyle=i%2?'#ffffff':'#403b2b';const size=kind==='wood'?rand(.4,2):rand(1,12);p.beginPath();p.ellipse(rand(0,256),rand(0,256),size,kind==='wood'?rand(3,22):size*.6,0,0,TAU);p.fill();}p.globalAlpha=1;if(kind==='wood'){for(let i=0;i<32;i++){const x=i*8+rand(-2,2);p.strokeStyle=i%2?'#695b3e22':'#f3e4b73b';p.lineWidth=rand(.4,1.6);p.beginPath();p.moveTo(x,-5);p.bezierCurveTo(x+rand(-8,8),85,x+rand(-6,6),170,x+rand(-3,3),260);p.stroke();}for(let i=0;i<3;i++){const x=rand(10,246),y=rand(10,246);for(let j=0;j<4;j++){p.strokeStyle='#74614430';p.lineWidth=.8;p.beginPath();p.ellipse(x,y,2+j*2,6+j*5,.1,0,TAU);p.stroke();}}}const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;return tex;}
export function createVillage(){seed=91823;const root=new T.Group(),pickables=[],plants=[],animated=[],batch=new Map(),geoCache=new Map(),matCache=new Map(),dummy=new T.Object3D();
 const textures={wood:paintedTexture('wood'),plaster:paintedTexture('plaster'),stone:paintedTexture('stone')};
 function mat(color,texture='',flat=false){const key=color+texture+flat;if(!matCache.has(key))matCache.set(key,new T.MeshStandardMaterial({color,roughness:1,map:textures[texture]||null,flatShading:flat}));return matCache.get(key);}
 function geo(key,make){if(!geoCache.has(key))geoCache.set(key,make());return geoCache.get(key);}
 function add(g,m,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0){const key=g.uuid+m.uuid;if(!batch.has(key))batch.set(key,{g,m,list:[]});dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();batch.get(key).list.push(dummy.matrix.clone());}
 const cube=geo('cube',()=>new T.BoxGeometry(1,1,1));
 const round=geo('round',()=>new RoundedBoxGeometry(1,1,1,2,.055));
 const sphere=geo('sphere',()=>new T.SphereGeometry(1,10,8));
 const rock=geo('rock',()=>{const g=new T.IcosahedronGeometry(1,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),n=1+Math.sin(x*4.7+y*3.2+z*6.4)*.07;p.setXYZ(i,x*n,y*n,z*n);}g.computeVertexNormals();return g;});
 const cylinder=geo('cylinder',()=>new T.CylinderGeometry(.78,1,1,7));
 function box(w,h,d,x,y,z,color,texture='',ry=0,rz=0,soft=false){add(soft?round:cube,mat(color,texture),x,y,z,w,h,d,0,ry,rz);}
 function beam(a,b,width,color='#927958'){const v=new T.Vector3(...b).sub(new T.Vector3(...a)),o=new T.Object3D();o.position.copy(new T.Vector3(...a).add(new T.Vector3(...b)).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize());o.scale.set(width,v.length(),width);o.updateMatrix();const m=mat(color,'wood');const key=round.uuid+m.uuid;if(!batch.has(key))batch.set(key,{g:round,m,list:[]});batch.get(key).list.push(o.matrix.clone());}
 // Continuous green terrain; the small noise lives in the geometry and colors.
 const groundGeo=new T.PlaneGeometry(155,155,90,90);groundGeo.rotateX(-Math.PI/2);const gp=groundGeo.attributes.position,colors=[];for(let i=0;i<gp.count;i++){const x=gp.getX(i),z=gp.getZ(i),dist=Math.hypot(x,z),y=Math.max(0,dist-20)*.012+Math.sin(x*.15)*Math.cos(z*.11)*Math.min(1,Math.max(0,dist-17)*.15);gp.setY(i,y-.04);const c=new T.Color().lerpColors(new T.Color('#8fa86b'),new T.Color('#b2c186'),rand(0,.7));colors.push(c.r,c.g,c.b);}groundGeo.setAttribute('color',new T.Float32BufferAttribute(colors,3));groundGeo.computeVertexNormals();const ground=new T.Mesh(groundGeo,new T.MeshStandardMaterial({vertexColors:true,roughness:1}));ground.receiveShadow=true;root.add(ground);
 // A soft, imperfect clearing rather than a floating board or grid tile.
 const soilShape=new T.Shape();soilShape.moveTo(-9.6,-7.6);soilShape.bezierCurveTo(-10.2,-4,-9.2,0,-9.4,2);soilShape.bezierCurveTo(-6.2,2.5,-1,2,3.9,2.3);soilShape.bezierCurveTo(4.7,0,4.1,-4.4,4.6,-7.6);soilShape.bezierCurveTo(0,-8.2,-6,-8,-9.6,-7.6);const clearing=new T.Mesh(new T.ShapeGeometry(soilShape,12),mat('#b8bf85'));clearing.rotation.x=-Math.PI/2;clearing.position.y=.018;clearing.receiveShadow=true;root.add(clearing);
 // Distant rolling hills retain the spring palette of the original map.
 for(let i=0;i<15;i++){const x=-62+i*9,z=-31-rand(0,18),h=rand(4,10);add(sphere,mat(['#a6bb8d','#b3c69b','#9fb88d','#bdcba5'][i%4]),x,h*.12-1.8,z,rand(9,16),h,rand(8,14));}
 function tree(x,z,size=1,variant=0){const trunkColor=variant%2?'#8f8064':'#9d8c6a';add(cylinder,mat(trunkColor,'wood'),x,1.55*size,z,.2*size,3.2*size,.2*size,0,rand(-.2,.2),.06);beam([x,1.6*size,z],[x-.8*size,2.8*size,z+.3*size],.14*size,trunkColor);beam([x,1.8*size,z],[x+.8*size,3.2*size,z-.4*size],.12*size,trunkColor);const canopy=['#7e9b60','#8faa6a','#a1b97a','#91ab6b','#b1c38a'];for(let j=0;j<14;j++){const a=j*2.399,r=rand(.35,1.15)*size;add(sphere,mat(canopy[(j+variant)%canopy.length]),x+Math.cos(a)*r,(3.55+rand(-.4,.65))*size,z+Math.sin(a)*r,rand(.75,1.2)*size,rand(.75,1.2)*size,rand(.7,1.05)*size,rand(0,.3),a);}}
 tree(-11.3,-3.2,1.35,1);tree(-13.2,4.5,1.05,3);tree(11.7,-6,1.28,2);tree(15.5,-11,1.25,1);tree(-6.5,-14,1,0);tree(2.1,-16,.9,3);for(let i=0;i<18;i++){const x=rand(-34,34),z=rand(-29,-18);tree(x,z,rand(.6,1.05),i);}
 // Village house: timber frames, individual roof tiles, plaster and stonework.
 const hx=5.8,hz=-7.8;
 box(5.7,2.85,4.25,hx,1.95,hz,'#f1e4c5','plaster',0,0,true);
 const brickColors=['#b9b5a0','#aaa88f','#c4c0aa','#c6bda3','#b7b29c'];
 for(let row=0;row<3;row++){for(let j=0;j<7;j++){const x=hx-2.7+(j+.5)*.77+(row%2?.19:0);box(.75,.23,.25,x,.16+row*.24,hz+2.17,brickColors[(j+row)%5],'stone',rand(-.015,.015),rand(-.01,.01),true);}for(let j=0;j<6;j++)box(.23,.23,.69,hx+2.91,.16+row*.24,hz-1.95+j*.7,brickColors[(j+row+1)%5],'stone',0,0,true);}
 for(const x of [-2.8,-.45,2.8])box(.17,2.9,.19,hx+x,1.98,hz+2.22,'#967957','wood',0,0,true);
 for(const x of [-2.8,2.8])box(.17,2.9,.18,hx+x,1.98,hz-2.18,'#8e7859','wood');
 for(const y of [.7,3.35]){box(5.9,.16,.2,hx,y,hz+2.24,'#aa8b62','wood',0,0,true);box(.2,.16,4.5,hx+2.9,y,hz,'#9b805b','wood');}
 beam([hx-2.65,2.75,hz+2.26],[hx-1.65,3.3,hz+2.26],.12,'#a48b63');beam([hx+.0,2.75,hz+2.26],[hx+.9,3.3,hz+2.26],.12,'#a48b63');
 const roofShape=new T.Shape();roofShape.moveTo(-3,0);roofShape.lineTo(0,1.5);roofShape.lineTo(3,0);roofShape.closePath();const gableGeo=new T.ExtrudeGeometry(roofShape,{depth:.13,bevelEnabled:false});const gable=new T.Mesh(gableGeo,mat('#e3d5b6','plaster'));gable.position.set(hx,3.36,hz+2.12);gable.castShadow=true;root.add(gable);
 const angle=Math.atan2(1.5,3.25),roofColors=['#6f8064','#79896a','#839170','#77866a','#8d9977','#71816a'];
 for(const side of [-1,1]){box(3.7,.2,4.9,hx+side*1.64,4.13,hz,'#68765d','',0,-side*angle,true);for(let row=0;row<5;row++)for(let col=0;col<9;col++){const u=.38+row*.67,z=hz-2.22+col*.55+(row%2?.05:0);box(.73,.085,.6,hx+side*u,4.94-u*Math.tan(angle)+.05,z,roofColors[(col*3+row)%6],'stone',0,-side*angle,true);}beam([hx,4.94,hz+2.51],[hx+side*3.35,3.36,hz+2.51],.16,'#a18b67');beam([hx+side*3.38,3.34,hz-2.5],[hx+side*3.38,3.34,hz+2.5],.16,'#8e7c5e');}
 for(let i=0;i<9;i++)box(.4,.14,.58,hx,5.03,hz-2.2+i*.55,'#8e9876','stone',0,0,true);
 // Warm wood door, window recesses, crossbars, small foundation steps.
 const doorX=hx+1.24,front=hz+2.29;
 box(1.35,2.22,.1,doorX,1.78,front,'#65705a');
 for(let i=0;i<5;i++)box(.23,2.04,.13,doorX-.47+i*.235,1.76,front+.06,['#b49361','#bb9b6b','#ad8c5d'][i%3],'wood',0,0,true);
 for(const dx of [-.7,.7])box(.13,2.28,.2,doorX+dx,1.8,front+.12,'#947752','wood',0,0,true);
 box(1.52,.15,.21,doorX,2.96,front+.12,'#a98a5d','wood',0,0,true);
 for(const yy of [1.02,2.13])box(1.12,.055,.09,doorX,yy,front+.15,'#797458');
 add(sphere,mat('#687164'),doorX+.37,1.73,front+.2,.055,.055,.06);
 box(2.03,.19,.85,doorX,.12,front+.7,'#c7c0a2','stone',0,0,true);box(1.83,.18,.61,doorX,.3,front+.57,'#d0c8aa','stone',0,0,true);box(1.66,.17,.4,doorX,.47,front+.48,'#c4bda1','stone',0,0,true);
 function windowFront(x,y,z,w=1.36,h=1.18){box(w+.23,h+.23,.08,x,y,z,'#9c8862','wood',0,0,true);box(w,h,.12,x,y,z+.055,'#4c6666','',0,0,true);for(const dx of [-w/2,w/2])box(.095,h+.24,.14,x+dx,y,z+.14,'#c3a475','wood',0,0,true);for(const dy of [-h/2,h/2])box(w+.24,.09,.15,x,y+dy,z+.14,'#c3a475','wood',0,0,true);box(.055,h,.12,x,y,z+.16,'#e1d1aa','wood');box(w,.05,.12,x,y+.08,z+.16,'#d1c5a1','wood');box(w+.35,.11,.35,x,y-h/2-.07,z+.15,'#a58d62','wood',0,0,true);}
 windowFront(hx-1.62,2.07,front+.02,1.25,1.25);windowFront(hx-.2,2.15,front+.02,.7,1.05);
 box(.11,1.4,1.4,hx+2.92,2.04,hz+.15,'#a58e68','wood',0,0,true);box(.12,1.15,1.16,hx+2.99,2.04,hz+.15,'#52716b');for(const dz of [-.62,.62])box(.15,1.4,.09,hx+3.04,2.04,hz+.15+dz,'#c4a678','wood');box(.15,.06,1.25,hx+3.06,2.07,hz+.15,'#d8c7a3','wood');box(.15,1.3,.06,hx+3.06,2.04,hz+.15,'#d8c7a3','wood');
 for(let row=0;row<4;row++)for(let j=0;j<2;j++)box(.38,.25,.38,hx+1.7+j*.39,4.05+row*.26,hz-.6,brickColors[(row+j)%5],'stone',0,0,true);box(1,.12,.64,hx+1.9,5.06,hz-.6,'#a0a28c','stone',0,0,true);
 // Low wooden fence, with bevelled rails and visible grain.
 for(let i=0;i<8;i++){const x=-10.7+i*1.8,z=-3.12;box(.15,1.05,.17,x,.53,z,'#aa9066','wood',rand(-.02,.02),.015,true);box(.22,.09,.23,x,1.07,z,'#bda47a','wood',0,0,true);if(i<7)for(const y of [.41,.84])box(1.85,.105,.11,x+.9,y,z,'#b39a70','wood',0,.015,true);}
 for(let i=0;i<3;i++){const z=-3.12+i*1.6;box(.16,1,.16,-10.7,.5,z,'#a18a62','wood',0,0,true);if(i<2)for(const y of [.4,.8])box(.1,.1,1.65,-10.7,y,z+.8,'#aa956d','wood',0,0,true);}
 // A winding stone path using irregular, individually raised slabs.
 for(let i=0;i<22;i++){const z=-3.15+i*.7,x=7.5+Math.sin((z+3)*.22)*1.35;for(let j=0;j<2;j++){add(rock,mat(['#babba5','#c5c2a7','#b3b59e','#cdcab1'][i%4],'stone'),x+(j-.5)*.68,.07,z+rand(-.12,.12),rand(.43,.63),rand(.055,.09),rand(.33,.47),0,rand(0,TAU));}}
 for(let i=0;i<20;i++){const side=i%2?-1:1,x=side<0?rand(-15,-11):rand(12,17),z=rand(-10,12);add(rock,mat(brickColors[i%5],'stone'),x,.18,z,rand(.22,.85),rand(.14,.38),rand(.3,.8),rand(-.2,.2),rand(0,TAU));}
 // Curled, fully three-dimensional leaves with a raised central ridge.
 function leafGeometry(type=0){return geo('leaf'+type,()=>{const pts=[],indices=[],rows=10;for(let i=0;i<=rows;i++){const t=i/rows,width=Math.sin(t*Math.PI)*(type===1?.19:.13)*(type===0?(i%2?.76:1.16):1);for(let j=0;j<3;j++){const side=j-1;pts.push(side*width,Math.sin(t*Math.PI)*.09+t*(type===2?.6:.27)+(j===1?.04*Math.sin(t*Math.PI):0),t*(type===1?.4:.66));}}for(let i=0;i<rows;i++)for(let j=0;j<2;j++){const a=i*3+j;indices.push(a,a+3,a+1,a+1,a+3,a+4);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(indices);g.computeVertexNormals();return g;});}
 function leafMat(color){const m=mat(color);m.side=T.DoubleSide;return m;}
 const foliage=['#557b3d','#618646','#799855','#4c733c','#6d8c49'];
 const pickGeo=new T.SphereGeometry(.57,8,5),pickMat=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false});
 function vegetable(x,z,type,index){const height=rand(.88,1.15),rotation=rand(0,TAU),name=['荠菜','马齿苋','蒲公英'][type];if(type===1){for(let i=0;i<5;i++){const a=rotation+i*1.256;add(cylinder,mat('#92945d'),x+Math.cos(a)*.13,.18,z+Math.sin(a)*.13,.018,.32,.018,.22,a);for(let j=0;j<3;j++)add(sphere,mat(['#879b4f','#9cab65','#748c49'][j]),x+Math.cos(a)*(.13+j*.04),.15+j*.08,z+Math.sin(a)*(.13+j*.04),.12,.055,.085,.3,a);}}else{for(let i=0;i<8;i++)add(leafGeometry(type===2?0:0),leafMat(foliage[i%5]),x,.05,z,height*(i%2?.9:1.1),height,height,rand(-.03,.13),rotation+i*TAU/8);for(let i=0;i<3;i++)add(leafGeometry(2),leafMat(foliage[(i+2)%5]),x,.06,z,.7,height*.85,.63,0,i*2.1+rotation);}
 if(type===2){const stemH=rand(.7,1);add(cylinder,mat('#718c45'),x+.04,stemH*.5,z,.018,stemH,.018,.1);flower(x+.08,stemH,z,rand(.8,1.1),'#e8ca5d');}
 const hit=new T.Mesh(pickGeo,pickMat);hit.position.set(x,.35,z);hit.userData={name,type,index,description:['一圈圈舒展的锯齿叶片，藏在青山村柔软的草地里。','圆润肥厚的小叶片，沿着微红的茎向四周生长。','细长的花茎托起小小金黄花盘，春风会替它捎来种子。'][type]};root.add(hit);pickables.push(hit);plants.push({x,z,type,index});}
 function flower(x,y,z,size=1,color='#f5edd2'){add(cylinder,mat('#718a4b'),x,y*.5,z,.012,y,.012);const petals=color==='#e8ca5d'?9:7;for(let k=0;k<petals;k++){const a=k*TAU/petals;add(sphere,mat(color),x+Math.cos(a)*.105*size,y+.02,z+Math.sin(a)*.105*size,.095*size,.035*size,.053*size,0,-a);}add(sphere,mat('#c5a54b'),x,y+.06,z,.075*size,.04*size,.075*size);}
 for(let row=0;row<6;row++)for(let col=0;col<8;col++){const x=-8.6+col*1.6+rand(-.13,.13),z=-1.25+row*1.6+rand(-.13,.13),type=(row*8+col)%11===0?2:(row+col)%5===0?1:0;vegetable(x,z,type,row*8+col);}
 // Original spring flowers along the cottage, not autumn foliage.
 const planterX=hx-1.7,planterZ=front+.43;box(1.75,.31,.48,planterX,.57,planterZ,'#9b845e','wood',0,0,true);box(1.56,.04,.31,planterX,.75,planterZ,'#6b7150');for(let i=0;i<9;i++)flower(planterX-.65+i*.16,.92+rand(0,.16),planterZ+rand(-.09,.09),.45,i%3?'#f1eed8':'#e7ca64');
 for(let i=0;i<85;i++){const x=i<42?rand(-12,-9.8):rand(1,4.8),z=i<42?rand(-4,8):rand(-4.3,-3.3);flower(x,rand(.2,.55),z,rand(.4,.7),i%4?'#f6f2d8':'#e3cd72');}
 // Layered little blades, instanced to keep the scene light enough for a browser.
 const grassGeo=geo('grass',()=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-.035,0,0,.035,0,0,.04,.37,.015,0,.18,.025],3));g.setIndex([0,1,3,1,2,3]);g.computeVertexNormals();return g;});
 const grassColors=['#8da45e','#9bb26c','#a2b872','#7f9d58','#aabe7c'];for(let i=0;i<3300;i++){const x=rand(-23,23),z=rand(-16,20);if(x>-9.8&&x<4.7&&z>-2.5&&z<8.5)continue;if(x>2.3&&x<9.4&&z>-10.5&&z<-4.8)continue;const px=7.5+Math.sin((z+3)*.22)*1.35;if(z>-3&&z<12&&Math.abs(x-px)<1)continue;const size=rand(.55,1.35);add(grassGeo,leafMat(grassColors[i%5]),x,.02,z,size,size,size,rand(-.1,.1),rand(0,TAU));}
 for(let i=0;i<20;i++){const x=rand(-9,2),z=rand(-2,8);for(let j=0;j<3;j++)add(grassGeo,leafMat('#a6b67a'),x+j*.04,.025,z,.4,.36,.4,0,rand(0,TAU));}
 // Flush static meshes into material batches; shadows still belong to real geometry.
 for(const {g,m,list} of batch.values()){const inst=new T.InstancedMesh(g,m,list.length);list.forEach((matrix,i)=>inst.setMatrixAt(i,matrix));inst.castShadow=true;inst.receiveShadow=true;inst.computeBoundingSphere();root.add(inst);}
 const smokeMat=new T.MeshBasicMaterial({color:'#f0eed9',transparent:true,opacity:.16,depthWrite:false});for(let i=0;i<4;i++){const smoke=new T.Mesh(sphere,smokeMat);smoke.position.set(hx+1.9,5.5+i*.32,hz-.6);smoke.scale.setScalar(.17+i*.06);root.add(smoke);animated.push({kind:'smoke',mesh:smoke,phase:i*.8,base:smoke.position.clone()});}
 for(let i=0;i<3;i++){const group=new T.Group(),wingMat=new T.MeshStandardMaterial({color:i%2?'#e4cd84':'#f3eed4',side:T.DoubleSide,roughness:1});const wingGeo=new T.SphereGeometry(1,5,4);for(const side of [-1,1]){const wing=new T.Mesh(wingGeo,wingMat);wing.scale.set(.09,.015,.075);wing.position.x=side*.07;group.add(wing);}group.position.set(-4+i*4,.9+i*.3,-.3+i*1.6);root.add(group);animated.push({kind:'butterfly',mesh:group,phase:i*2.1,base:group.position.clone()});}
 return {root,pickables,plants,animated,textureCount:Object.keys(textures).length};
}
