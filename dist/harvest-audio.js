// Small procedural foley: no external downloads, autoplay or persistent audio loop.
export const TOOL_FOLEY=[
 {filter:550,tone:130,duration:.16,type:'sine'},
 {filter:1100,tone:330,duration:.13,type:'triangle'},
 {filter:780,tone:210,duration:.19,type:'triangle'},
 {filter:2900,tone:700,duration:.16,type:'sine'},
 {filter:2200,tone:480,duration:.24,type:'triangle'},
 {filter:380,tone:75,duration:.23,type:'sawtooth'},
 {filter:260,tone:55,duration:.3,type:'sawtooth'}
];
export function createHarvestAudio(){
 let ctx,noise,lastDig=-Infinity,lastFinish=-Infinity;const now=()=>performance.now()/1000;
 function ready(){ctx??=new(window.AudioContext||window.webkitAudioContext)();if(ctx.state==='suspended')ctx.resume();return ctx;}
 function envelope(node,at,volume,duration){const gain=ctx.createGain();gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(volume,at+.008);gain.gain.exponentialRampToValueAtTime(.0001,at+duration);node.connect(gain);gain.connect(ctx.destination);return gain;}
 function tone(freq,at,volume,duration,type='sine'){const o=ctx.createOscillator();o.type=type;o.frequency.setValueAtTime(freq,at);o.frequency.exponentialRampToValueAtTime(Math.max(30,freq*.7),at+duration);const gain=envelope(o,at,volume,duration);o.onended=()=>{o.disconnect();gain.disconnect();};o.start(at);o.stop(at+duration+.01);}
 return {
  unlock(){try{ready();}catch{}},
  dig(tool,finish=false,quality=0){try{if(finish){if(now()-lastFinish<.09)return;lastFinish=now();}else{if(now()-lastDig<.48)return;lastDig=now();}ready();const p=TOOL_FOLEY[tool]||TOOL_FOLEY[0],at=ctx.currentTime;if(!noise){noise=ctx.createBuffer(1,ctx.sampleRate*.4,ctx.sampleRate);const a=noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;}
   const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter();source.buffer=noise;filter.type='lowpass';filter.frequency.value=p.filter;source.connect(filter);const gain=envelope(filter,at,finish?.035:.013,p.duration);source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();};source.start(at);source.stop(at+p.duration+.01);tone(p.tone,at,finish?.019:.009,p.duration,p.type);if(finish){tone(720+quality*220,at+.045,.014,.18,'sine');if(quality)tone(1080+quality*220,at+.13,.012,.23,'sine');}
  }catch{}},
  chime(kind='upgrade'){try{ready();const at=ctx.currentTime;const notes=kind==='sale'?[660,880]:[523,659,784];notes.forEach((f,i)=>tone(f,at+i*.075,.025,.23,'sine'));}catch{}}
 };
}
