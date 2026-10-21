import * as T from 'three';
import {RoundedBoxGeometry} from './vendor/RoundedBoxGeometry.js';
const geometries=new Map(),materials=new Map();
export const G=(key,make)=>{if(!geometries.has(key))geometries.set(key,make());return geometries.get(key);};
export const M=(color,extra={})=>{const key=color+JSON.stringify(extra);if(!materials.has(key))materials.set(key,new T.MeshStandardMaterial({color,roughness:.92,...extra}));return materials.get(key);};
export function part(root,geometry,color,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0){const m=new T.Mesh(geometry,typeof color==='string'?M(color):color);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.set(rx,ry,rz);m.castShadow=true;m.receiveShadow=true;root.add(m);return m;}
export const BOX=()=>G('round-box',()=>new RoundedBoxGeometry(1,1,1,2,.055));
export const BALL=()=>G('ball',()=>new T.SphereGeometry(1,16,12));
export const CYL=()=>G('cyl',()=>new T.CylinderGeometry(.85,1,1,9));
export const box=(r,c,x,y,z,w,h,d,ry=0,rz=0)=>part(r,BOX(),c,x,y,z,w,h,d,0,ry,rz);
export const ball=(r,c,x,y,z,w,h=w,d=w)=>part(r,BALL(),c,x,y,z,w,h,d);
export function rod(root,a,b,r,color){const v=new T.Vector3(...b).sub(new T.Vector3(...a)),m=part(root,CYL(),color,...new T.Vector3(...a).add(new T.Vector3(...b)).multiplyScalar(.5).toArray(),r,v.length(),r);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return m;}
export function seeded(seed=42){return (a=0,b=1)=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return a+seed/4294967296*(b-a);};}
export function batches(root){const entries=new Map(),dummy=new T.Object3D();return {add(g,c,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0){const m=typeof c==='string'?M(c):c,key=g.uuid+m.uuid;if(!entries.has(key))entries.set(key,{g,m,matrices:[]});dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(rx,ry,rz);dummy.updateMatrix();entries.get(key).matrices.push(dummy.matrix.clone());},flush(){for(const {g,m,matrices} of entries.values()){const mesh=new T.InstancedMesh(g,m,matrices.length);matrices.forEach((v,i)=>mesh.setMatrixAt(i,v));mesh.castShadow=true;mesh.receiveShadow=true;mesh.computeBoundingSphere();root.add(mesh);}}};}
