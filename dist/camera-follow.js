// Translate the eye and its orbit centre together. Player movement must never
// change the chosen camera angle, distance or height above the player.
export function followCamera(eye,target,player,reset=false,portrait=false){
 const anchor={x:player.x,y:(player.y||0)+.85,z:player.z};
 if(reset){const scale=portrait?1.1:1;eye.x=anchor.x+13*scale;eye.y=anchor.y+18*scale;eye.z=anchor.z+23*scale;}
 else{eye.x+=anchor.x-target.x;eye.y+=anchor.y-target.y;eye.z+=anchor.z-target.z;}
 target.x=anchor.x;target.y=anchor.y;target.z=anchor.z;
}
