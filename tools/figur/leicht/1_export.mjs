// Schritt 1: holt einen Menschen aus dem Spiel. Aufruf: node 1_export.mjs <Arbeitsordner> [Körper]
import {createRequire} from 'module';import fs from 'fs';const {chromium}=createRequire(import.meta.url)('playwright');
const S=process.argv[2];fs.mkdirSync(S+'/volk',{recursive:true});
const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files']});
const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto(new URL('../../../index.html',import.meta.url).href);
await p.waitForFunction(()=>window.baueFigur&&document.getElementById('laden')&&getComputedStyle(document.getElementById('laden')).display==='none',null,{timeout:90000}).catch(()=>console.log('laden?'));
const LISTE=[['frau_dutt','frau','dutt'],['frau_lang','frau','lang'],['mann','mann','x'],['maedchen','maedchen','zopf'],['junge','junge','x']];
const nur=process.argv[3];for(const [name,art,fr] of LISTE){if(nur&&nur!==name)continue;
 const out=await p.evaluate(async([art,fr])=>{
  const f=baueFigur({art,frisur:fr,haare:'#ffffff',jacke:'#ffffff',hose:'#ffffff',stiefel:'#ffffff'},{helm:false});
  await new Promise(ok=>{const t=setInterval(()=>{let h=false;f.gelenke.kopf.traverse(o=>{if(o.isMesh&&o.material.name&&o.material.name.startsWith('haare'))h=true;});if(f.mensch().da&&h){clearInterval(t);ok();}},100);});
  const G=f.gelenke,gs=G.ganz.scale.x; f.setzePose('steh',true);
  f.wurzel.visible=true; f.wurzel.position.set(0,0,0); f.wurzel.updateMatrixWorld(true);f.wurzel.updateMatrixWorld(true);
  const FOL={Hips:0,Spine:1,Head:2,LeftArm:3,RightArm:4,LeftForeArm:5,RightForeArm:6,LeftUpLeg:7,RightUpLeg:8,LeftLeg:9,RightLeg:10};
  const kurz=n=>n.replace(/^mixamorig:?_?/,'');
  const gel={};['huefte','rumpf','kopf','armL','armR','ellL','ellR','handL','handR','beinL','beinR','knieL','knieR'].forEach(n=>{const o=n==='huefte'?f.huefte:G[n];gel[n]=o.getWorldPosition(new THREE.Vector3()).divideScalar(gs).toArray();});
  const teile=[];
  function nimm(o,haar){
   const g=o.geometry,n=g.attributes.position.count,pos=[],uv=[],w=[],bn=[],v=new THREE.Vector3();
   const jb=haar?null:o.skeleton.bones.map(b=>{let q=b;while(q&&FOL[kurz(q.name)]===undefined)q=q.parent&&q.parent.isBone?q.parent:null;return q?FOL[kurz(q.name)]:0;});
   const nm=haar?null:o.skeleton.bones.map(b=>kurz(b.name));
   for(let i=0;i<n;i++){v.fromBufferAttribute(g.attributes.position,i);if(!haar)o.applyBoneTransform(i,v);v.applyMatrix4(o.matrixWorld).divideScalar(gs);pos.push(+v.x.toFixed(5),+v.y.toFixed(5),+v.z.toFixed(5));
    uv.push(+g.attributes.uv.getX(i).toFixed(5),+g.attributes.uv.getY(i).toFixed(5));
    const W=new Array(11).fill(0);let best=0,bi=0;if(haar)W[2]=1;else for(let k=0;k<4;k++){const x=g.attributes.skinWeight[['getX','getY','getZ','getW'][k]](i),y=g.attributes.skinIndex[['getX','getY','getZ','getW'][k]](i);W[jb[y]]+=x;if(x>best){best=x;bi=y;}}
    w.push(W.map(x=>+x.toFixed(3)));bn.push(haar?'Head':nm[bi]);}
   const m=o.material,im=m.map&&m.map.image;let bild=null;if(im){const c=document.createElement('canvas');c.width=im.width;c.height=im.height;c.getContext('2d').drawImage(im,0,0);bild=c.toDataURL('image/png');}
   const e=new THREE.Matrix3().getNormalMatrix(o.matrixWorld);
   teile.push({name:m.name.split('_')[0],pos,uv,w,bn,idx:Array.from(g.index.array),bild,alpha:m.alphaTest,flipY:m.map?m.map.flipY:null,wrap:m.map?m.map.wrapS:0,farbe:m.color.getHexString(),offs:m.map?[m.map.offset.x,m.map.offset.y,m.map.repeat.x,m.map.repeat.y]:null});
  }
  f.mensch().netze.forEach(o=>nimm(o,false));
  G.kopf.traverse(o=>{if(o.isMesh&&o.material.name&&o.material.name.startsWith('haare'))nimm(o,true);});
  // Das Gesicht von vorn als Bild: So sieht es auch mit wenigen Dreiecken noch wie ein Gesicht aus
  const sz=new THREE.Scene(),K=gel.kopf,kam=new THREE.OrthographicCamera(-0.1,0.1,0.1,-0.1,0.01,5);kam.position.set(K[0]*gs,(K[1]+0.06)*gs,2);kam.scale.setScalar(gs);kam.updateMatrixWorld();sz.background=new THREE.Color(0x000000);
  f.mensch().netze.forEach(o=>{if(!/^(haut|augen|brauen|wimpern)/.test(o.material.name))return;const g=o.geometry.clone().toNonIndexed(),v=new THREE.Vector3(),P=new Float32Array(g.attributes.position.count*3);
   for(let i=0;i<g.attributes.position.count;i++){v.fromBufferAttribute(g.attributes.position,i);const q=new THREE.Vector3();const si=g.attributes.skinIndex,sw=g.attributes.skinWeight;const m4=new THREE.Matrix4();v.applyMatrix4(o.bindMatrix);
     for(let k=0;k<4;k++){const w=sw[['getX','getY','getZ','getW'][k]](i);if(!w)continue;const b=si[['getX','getY','getZ','getW'][k]](i);m4.multiplyMatrices(o.skeleton.bones[b].matrixWorld,o.skeleton.boneInverses[b]);q.addScaledVector(v.clone().applyMatrix4(m4),w);}
     q.applyMatrix4(o.bindMatrixInverse).applyMatrix4(o.matrixWorld);P.set([q.x,q.y,q.z],i*3);}
   const h=new THREE.BufferGeometry();h.setAttribute('position',new THREE.BufferAttribute(P,3));h.setAttribute('uv',g.attributes.uv);
   const n=o.material.name;sz.add(new THREE.Mesh(h,new THREE.MeshBasicMaterial({map:o.material.map,alphaTest:o.material.alphaTest?0.3:0,color:n.startsWith('brauen')?0x7a5a44:0xffffff,side:THREE.DoubleSide,toneMapped:false})));});
  const re=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});re.setPixelRatio(1);re.setSize(512,512);re.render(sz,kam);const gesicht=re.domElement.toDataURL('image/png');re.dispose();
  return {gel,gs,teile,gesicht};
 },[art,fr]);
 fs.writeFileSync(`${S}/volk/${name}_gesicht.png`,Buffer.from(out.gesicht.split(',')[1],'base64'));delete out.gesicht;
 out.teile.forEach((t,i)=>{if(t.bild)fs.writeFileSync(`${S}/volk/${name}_${t.name}.png`,Buffer.from(t.bild.split(',')[1],'base64'));delete t.bild;
  let mi=[9,9,9],ma=[-9,-9,-9],um=[9,9],uM=[-9,-9];for(let k=0;k<t.pos.length;k++){mi[k%3]=Math.min(mi[k%3],t.pos[k]);ma[k%3]=Math.max(ma[k%3],t.pos[k]);}for(let k=0;k<t.uv.length;k++){um[k%2]=Math.min(um[k%2],t.uv[k]);uM[k%2]=Math.max(uM[k%2],t.uv[k]);}
  if(0)console.log(name,t.name,t.idx.length/3,mi.map(x=>x.toFixed(2)),ma.map(x=>x.toFixed(2)),'uv',um,uM,t.offs+'',t.alpha,t.farbe);});
 if(0)console.log(name,out.gs,JSON.stringify(out.gel));
 fs.writeFileSync(`${S}/volk/${name}.json`,JSON.stringify(out));
}
await b.close();
