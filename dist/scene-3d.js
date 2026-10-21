import * as T from 'three';
import {OrbitControls} from './vendor/OrbitControls.js';
import {createVillage} from './world-model.js?v=5.3';

const $=id=>document.getElementById(id),canvas=$('world');
try{
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.7));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.04;
 const scene=new T.Scene();scene.background=new T.Color('#d5e4dc');scene.fog=new T.Fog('#d4dfc8',38,100);
 const camera=new T.PerspectiveCamera(42,innerWidth/innerHeight,.1,230);
 const controls=new OrbitControls(camera,canvas);controls.enableDamping=true;controls.dampingFactor=.07;controls.minDistance=6;controls.maxDistance=66;controls.maxPolarAngle=Math.PI*.485;controls.minPolarAngle=Math.PI*.13;controls.enablePan=true;controls.panSpeed=.6;controls.rotateSpeed=.55;controls.zoomSpeed=.7;controls.autoRotateSpeed=.24;controls.target.set(-.7,.7,-1);
 const hemi=new T.HemisphereLight('#f7f5db','#718553',1.65);scene.add(hemi);
 const sun=new T.DirectionalLight('#fff1d2',2.6);sun.position.set(-13,26,12);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-26;sun.shadow.camera.right=26;sun.shadow.camera.top=26;sun.shadow.camera.bottom=-26;sun.shadow.camera.near=1;sun.shadow.camera.far=85;sun.shadow.bias=-.00025;sun.shadow.normalBias=.055;sun.shadow.radius=3;sun.target.position.set(0,0,-2);scene.add(sun,sun.target);
 const fill=new T.DirectionalLight('#d4e9db',.65);fill.position.set(16,12,-14);scene.add(fill);
 const world=createVillage();scene.add(world.root);
 const ring=new T.Mesh(new T.RingGeometry(.61,.67,48),new T.MeshBasicMaterial({color:'#e6e8a8',side:T.DoubleSide,transparent:true,opacity:.8,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.y=.052;ring.visible=false;scene.add(ring);
 const pointer=new T.Vector2(10,10),raycaster=new T.Raycaster();let down=null,selection=null,tween=null,auto=false,lastFrame=0,hidden=false;
 const views={field:{p:[17.5,15,24],t:[-.7,.7,-1]},cottage:{p:[13.1,6.4,4.7],t:[5.2,1.7,-6.5]},overlook:{p:[17,29,28],t:[-.4,.5,-2.4]}};
 function viewPosition(key){const p=new T.Vector3(...views[key].p),target=new T.Vector3(...views[key].t);if(innerWidth<650){p.sub(target).multiplyScalar(key==='cottage'?1.25:1.65).add(target);}return {p,t:target};}
 function selectView(key,instant=false){const v=viewPosition(key);if(instant){camera.position.copy(v.p);controls.target.copy(v.t);controls.update();}else tween={p:v.p,t:v.t};document.querySelectorAll('[data-view]').forEach(b=>{b.classList.toggle('selected',b.dataset.view===key);b.setAttribute('aria-pressed',String(b.dataset.view===key));});}
 function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}
 function pick(e){const r=canvas.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);raycaster.setFromCamera(pointer,camera);return raycaster.intersectObjects(world.pickables,false)[0]?.object||null;}
 canvas.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY};tween=null;});canvas.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down.x,e.clientY-down.y)>6){down=null;return;}down=null;const hit=pick(e);if(hit){selection=hit;ring.position.set(hit.position.x,.055,hit.position.z);ring.visible=true;$('plantName').textContent=hit.userData.name;$('plantDescription').textContent=hit.userData.description;$('plantDetail').hidden=false;}});
 canvas.addEventListener('pointermove',e=>{if(e.buttons)return;canvas.style.cursor=pick(e)?'pointer':'grab';});canvas.addEventListener('pointercancel',()=>down=null);
 controls.addEventListener('start',()=>tween=null);
 document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>selectView(b.dataset.view));
 $('closeDetail').onclick=()=>{$('plantDetail').hidden=true;selection=null;ring.visible=false;};
 $('rotate').onclick=()=>{auto=!auto;controls.autoRotate=auto;$('rotate').setAttribute('aria-pressed',String(auto));};
 $('resetView').onclick=()=>{auto=false;controls.autoRotate=false;$('rotate').setAttribute('aria-pressed','false');selectView('field');};
 $('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{$('fullscreen').title='此浏览器未允许全屏；仍可拖动与缩放查看。';}};
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();$('errorText').textContent='浏览器暂停了 3D 图形渲染，请重新加载场景。';$('error').hidden=false;});
 document.addEventListener('visibilitychange',()=>{hidden=document.hidden;lastFrame=0;});
 window.addEventListener('resize',resize);resize();selectView('field',true);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function frame(ms){requestAnimationFrame(frame);if(hidden)return;const dt=Math.min(.05,lastFrame?(ms-lastFrame)/1000:0);lastFrame=ms;const t=ms*.001;if(tween){const a=1-Math.exp(-dt*4);camera.position.lerp(tween.p,a);controls.target.lerp(tween.t,a);if(camera.position.distanceTo(tween.p)<.015&&controls.target.distanceTo(tween.t)<.015)tween=null;}controls.update(dt);if(!reduced){for(const item of world.animated){const m=item.mesh;if(item.kind==='smoke'){const age=(t*.35+item.phase)%2.9;m.position.copy(item.base);m.position.y+=age*.7;m.position.x+=Math.sin(age+item.phase)*.13+age*.08;m.scale.setScalar(.15+age*.08);}else{m.position.copy(item.base);m.position.x+=Math.sin(t*.35+item.phase)*1.25;m.position.z+=Math.cos(t*.43+item.phase)*.9;m.position.y+=Math.sin(t*1.5+item.phase)*.16;m.rotation.y=t*.4+item.phase;m.children.forEach((wing,i)=>wing.rotation.z=(i?-1:1)*(.35+Math.sin(t*10+item.phase)*.7));}}if(selection){const scale=1+Math.sin(t*2)*.045;ring.scale.set(scale,scale,scale);}}renderer.render(scene,camera);}
 renderer.render(scene,camera);$('loading').classList.add('loaded');setTimeout(()=>$('loading').hidden=true,650);requestAnimationFrame(frame);
 // Keep the canvas accessible as a viewing surface, without touching any game data.
 canvas.addEventListener('keydown',e=>{if(e.key==='1')selectView('field');if(e.key==='2')selectView('cottage');if(e.key==='3')selectView('overlook');if(e.key==='Escape'){$('plantDetail').hidden=true;ring.visible=false;}});
}catch(error){console.error('3D scene initialization failed:',error);$('loading').hidden=true;$('error').hidden=false;$('errorText').textContent='此浏览器未能启动 WebGL 2。请在支持 3D 图形的 Chrome 或 Edge 中重新打开本页。';}
