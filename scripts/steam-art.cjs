// Typography and layouts for our own cover illustrations. Use the original
// paintings when present, otherwise the offline copies in the game.
const { stage } = require('./stage.cjs'),
  fs = require('node:fs'),
  path = require('node:path');
const output = path.resolve(process.env.GREEN_RELEASE || 'release');
const dest = path.join(output, 'Steam', 'art');
stage(async ({ root, load, go }) => {
  fs.mkdirSync(dest, { recursive: true });
  await load();
  const loadPainting = (name, fallback) => {
    const file = path.join(output, name + '.png');
    return fs.existsSync(file)
      ? 'data:image/png;base64,' + fs.readFileSync(file).toString('base64')
      : 'media/' + fallback + '.webp';
  };
  const files = [loadPainting('春山原画', 'spring'), loadPainting('春山竖版', 'spring-tall')];
  await go(`(async()=>{
  await document.fonts.load("200px Brush","野菜割不完春山赴集");
  const paintings=await Promise.all(${JSON.stringify(files)}.map(async src=>{const im=new Image();im.src=src;await im.decode();return im;}));
  function leaf(c,x,y,r,angle,color){
   c.save();c.translate(x,y);c.rotate(angle);c.scale(r,r);c.lineWidth=.136;c.strokeStyle='#fff6d3';
   c.fillStyle=color;c.beginPath();c.moveTo(-1,0);c.bezierCurveTo(-.54,-.78,.53,-.68,1,0);
   c.bezierCurveTo(.3,.61,-.36,.70,-1,0);c.fill();c.stroke();
   c.lineWidth=.045;c.strokeStyle='#d7ee99';c.beginPath();c.moveTo(.9,0);c.quadraticCurveTo(.62,-.06,-.54,.01);c.stroke();c.restore();
  }
  function title(c,x,y,size,tiny=false){
   c.save();c.translate(x,y);c.scale(size/500,size/500);c.rotate(-.065);
   c.lineJoin='round';c.lineCap='round';c.textAlign='center';c.textBaseline='middle';
   const word=(text,d,ty,sz,color,weight,dy)=>{
    c.font=sz+'px Brush';const letters=[...text];
    for(let p=0;p<3;p++){
     c.fillStyle=color;c.lineWidth=weight;
     c.strokeStyle=['#18483160','#fff7d2'][p]||'transparent';
     letters.forEach((a,i)=>{
      const tx=(i-(letters.length-1)*.5)*d;
      if(p<2)c.strokeText(a,tx,ty+(p===0?dy:0));
      else c.fillText(a,tx,ty);
     });
    }
   };
   const base=tiny?0:-22;
   leaf(c,-202,base-61,18,-2.98,'#91bb39');
   leaf(c,-180,base-72,24,1.02,'#4c972e');
   word('野菜割不完',94,base,105,'#114b39',10,6);
   if(!tiny){
    word('春山赴集',46,62,44,'#8b4221',6,4);
    leaf(c,-109,61,12,.54,'#558c32');leaf(c,109,61,12,-.54,'#558c32');
   }
   c.restore();
  }
  window.makeCapsule=(width,height,id,mark,cy=.5,cx=.5)=>{
   const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
   const c=canvas.getContext('2d');c.imageSmoothingQuality='high';
   if(id>=0){
    const im=paintings[id],s=Math.max(width/im.width,height/im.height);
    c.drawImage(im,(width-im.width*s)*cx,(height-im.height*s)*cy,im.width*s,im.height*s);
   }
   if(mark)title(c,width*mark[0],height*mark[1],width*mark[2],mark[3]);
   return canvas.toDataURL('image/png').split(',')[1];
  };
  return true;
 })()`);
  const designs = [
    ['header', 920, 430, 0, [0.242, 0.394, 0.445], 0.38],
    ['small', 462, 174, 0, [0.245, 0.45, 0.472, true], 0.35],
    ['main', 1232, 706, 0, [0.245, 0.391, 0.445]],
    ['vertical', 748, 896, 1, [0.497, 0.178, 0.83], 0.28],
    ['library-capsule', 600, 900, 1, [0.5, 0.179, 0.846]],
    ['library-hero', 3840, 1240, 0, null, 0.406],
    ['library-logo', 1280, 596, -1, [0.5, 0.54, 1.01]],
  ];
  for (const [name, ...args] of designs) {
    const result = await go('makeCapsule(...' + JSON.stringify(args) + ')');
    fs.writeFileSync(path.join(dest, name + '.png'), Buffer.from(result, 'base64'));
    console.log('Art', name, args[0], args[1]);
  }
  fs.copyFileSync(path.join(dest, 'header.png'), path.join(dest, 'library-header.png'));
  fs.copyFileSync(path.join(root, 'dist/media/app.png'), path.join(dest, 'icon.png'));
  fs.copyFileSync(path.join(root, 'desktop/app.ico'), path.join(dest, 'app.ico'));
});
