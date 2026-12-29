// Bilderbogen malen, alles klein verpacken
import {createRequire} from 'module';import fs from 'fs';const {chromium}=createRequire(import.meta.url)('playwright');
const S=process.argv[2],ZIEL=process.argv[3];
const NAMEN=['frau_dutt','frau_lang','mann','maedchen','junge'];
const FELD={haut:[0,0,512,512],oberteil:[512,0,256,256],hose:[768,0,256,128],schuhe:[768,128,256,128],gesicht:[768,256,256,256],haare:[512,256,256,256]};
const TEIL={haut:0,augen:0,oberteil:1,hose:2,schuhe:3,haare:4,brauen:5};
const b=await chromium.launch();const p=await b.newPage();const aus={};
for(const n of NAMEN){const D=JSON.parse(fs.readFileSync(`${S}/volk/${n}_leicht.json`));
 const bilder={};for(const k in FELD)bilder[k]='data:image/png;base64,'+fs.readFileSync(`${S}/volk/${n}_${k}.png`).toString('base64');
 const url=await p.evaluate(async([bilder,FELD])=>{const c=document.createElement('canvas');c.width=1024;c.height=512;const g=c.getContext('2d');g.imageSmoothingQuality='high';
  for(const k in FELD){const i=new Image();i.src=bilder[k];await i.decode();const f=FELD[k];
   if(k==='gesicht'){                 // ein freundliches Gesicht: Mundwinkel hoch, Brauen innen etwas höher, rote Backen
    const t=document.createElement('canvas');t.width=t.height=512;const h=t.getContext('2d');h.drawImage(i,0,0,512,512);const q=h.getImageData(0,0,512,512),z=h.createImageData(512,512),a=q.data,b=z.data,gl=(u,v,x)=>{const s=Math.max(0,Math.min(1,(x-u)/(v-u)));return s*s*(3-2*s);};
    const HA=(300*512+256-100)*4,hf=[a[HA],a[HA+1],a[HA+2]];for(let q=0;q<a.length;q+=4)if(a[q]+a[q+1]+a[q+2]<12&&(Math.abs((q/4)%512-256)>150||q/4/512>400)){a[q]=hf[0];a[q+1]=hf[1];a[q+2]=hf[2];}
    for(let y=0;y<512;y++)for(let x=0;x<512;x++){const m=Math.abs(x-256);let s=0;
     s+=17*Math.min(1.5,(m/52)**2)*gl(312,345,y)*(1-gl(378,425,y))*(1-gl(58,105,m));
     s+=3*gl(14,30,m)*(1-gl(34,95,m))*gl(140,165,y)*(1-gl(196,212,y));
     const w=Math.min(511,y+s),y0=Math.floor(w),y1=Math.min(511,y0+1),r=w-y0,o=(y*512+x)*4;
     const ba=0.2*Math.max(0,1-Math.hypot((m-88)/46,(y-296)/34));
     for(let c=0;c<3;c++){let f=a[(y0*512+x)*4+c]*(1-r)+a[(y1*512+x)*4+c]*r;b[o+c]=f*(1-ba)+[240,110,100][c]*ba;}b[o+3]=255;}
    h.putImageData(z,0,0);g.drawImage(t,...f);continue;}
   // Farbe unter durchsichtigen Stellen auffüllen, sonst gibt es dunkle Säume
   if(k==='haare'||k==='brauen'){const t=document.createElement('canvas');t.width=i.width;t.height=i.height;const h=t.getContext('2d');h.drawImage(i,0,0);const d=h.getImageData(0,0,i.width,i.height);let R=0,G=0,B=0,N=0;for(let q=0;q<d.data.length;q+=4)if(d.data[q+3]>128){R+=d.data[q];G+=d.data[q+1];B+=d.data[q+2];N++;}
    for(let q=0;q<d.data.length;q+=4)if(d.data[q+3]<40){d.data[q]=R/N;d.data[q+1]=G/N;d.data[q+2]=B/N;d.data[q+3]=2;}h.putImageData(d,0,0);g.drawImage(t,...f);}
   else g.drawImage(i,...f);}
  return c.toDataURL('image/webp',0.8);},[bilder,FELD]);
 fs.writeFileSync(`${S}/volk/${n}_bogen.webp`,Buffer.from(url.split(',')[1],'base64'));
 let nv=0;D.teile.forEach(t=>nv+=t.pos.length);const ni=D.teile.reduce((s,t)=>s+t.idx.length,0);
 const P=new Int16Array(nv*3),U=new Uint16Array(nv*2),N=new Int8Array(nv*3),J=new Uint8Array(nv*4),W=new Uint8Array(nv*3),I=new Uint16Array(ni);let v=0,k=0;
 for(const t of D.teile){const o=v;t.pos.forEach((q,i)=>{for(let a=0;a<3;a++){P[v*3+a]=Math.round(q[a]*16000);N[v*3+a]=Math.round(t.nor[i][a]*127);}
  let f=FELD[t.name]||FELD.gesicht,u=t.uv[i][0];if(u>1.5){f=FELD.gesicht;u-=2;}u=Math.min(.998,Math.max(.002,u));let w=Math.min(.998,Math.max(.002,t.uv[i][1]));U[v*2]=Math.round((f[0]+u*f[2])/1024*65535);U[v*2+1]=Math.round((f[1]+w*f[3])/512*65535);
  let s=0;for(let a=0;a<3;a++){const g=t.w[i][a]||[0,0];J[v*4+a]=g[0];W[v*3+a]=Math.round(g[1]*255);}J[v*4+3]=TEIL[t.name];v++;});t.idx.forEach(x=>I[k++]=x+o);}
 const s=x=>Buffer.from(x.buffer).toString('base64');const gel={};for(const q in D.gel)gel[q]=D.gel[q].map(x=>+x.toFixed(4));
 aus[n]={gel,mal:D.gs,p:s(P),u:s(U),n:s(N),j:s(J),w:s(W),i:s(I),bild:url};console.log(n,'Ecken',nv,'Dreiecke',ni/3,'Bild',url.length);}
await b.close();
fs.writeFileSync(ZIEL,'// Leichte Menschen für js/volk.js (Körper aus MakeHuman, CC0, stark vereinfacht). Gebaut mit tools/figur/leicht, nicht von Hand ändern.\nvar VOLK_MODELLE = '+JSON.stringify(aus)+';\n');console.log(fs.statSync(ZIEL).size);
