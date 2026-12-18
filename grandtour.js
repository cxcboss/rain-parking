// Small reader for our own Blender export: packed GLB, identity nodes,
// uncompressed indexed triangles, material names carry a shader id and RGB.
import {Mesh,rgb,M,fitBody} from './mesh.js';
import {bodyWidth,CAR,clip} from './lot.js';
import {sign} from './signs.js';

export function decodeGT(buffer){
  const header=new DataView(buffer);
  if(header.getUint32(0,true)!==0x46546c67||header.getUint32(4,true)!==2||header.getUint32(8,true)!==buffer.byteLength)throw Error('Invalid GLB');
  const size=header.getUint32(12,true),start=28+size;
  const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,size)));
  const parts={};
  function accessor(index){
    const a=doc.accessors[index],view=doc.bufferViews[a.bufferView];
    const ArrayType={5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType];
    if(!ArrayType||view.byteStride||a.sparse||!['VEC3','SCALAR'].includes(a.type))throw Error('Unsupported GT attribute');
    return new ArrayType(buffer,start+(view.byteOffset||0)+(a.byteOffset||0),a.count*(a.type==='VEC3'?3:1));
  }
  for(const node of doc.nodes){
    if(node.matrix||node.translation||node.scale||node.rotation)throw Error('Apply the Blender transforms before exporting');
    const m=parts[node.name]=new Mesh();
    for(const p of doc.meshes[node.mesh].primitives){
      const [kind,hex]=doc.materials[p.material].name.split('_');
      // Leave the editable seat and steering channels in the source GLB,
      // but avoid allocating or uploading them behind opaque privacy glass.
      if(+kind===17||+kind===18)continue;
      const col=rgb(parseInt(hex,16)),pos=accessor(p.attributes.POSITION),n=accessor(p.attributes.NORMAL);
      const base=m.data.length/12;
      for(let i=0;i<pos.length;i+=3){
        const z=clip(pos[i+2],-2.201,2.201),w=bodyWidth(z);
        m.data.push(clip(pos[i],-w,w),pos[i+1],z,n[i],n[i+1],n[i+2],...col,+kind,0,0);
      }
      for(const i of accessor(p.indices))m.index.push(base+i);
    }
  }
  if(!parts.body||!parts.hood||!parts.glass)throw Error('Incomplete GT model');
  fitBody(parts.glass,CAR,1.35668);
  return parts;
}

export function loadGT(){
  if(typeof fetch==='undefined')return Promise.resolve(null);
  const url=new URL('ling.glb',document.baseURI).href+new URL(import.meta.url).search;
  async function unpack(){
    // Browsers without stream decompression can read the original GLB.
    // Offline builds already hold that model in a data URL.
    if(typeof DecompressionStream==='function'&&!url.startsWith('data:')){
      try{
        const res=await fetch(url.replace('ling.glb','web/ling.bin'));
        if(res.ok){
          const body=res.body.pipeThrough(new DecompressionStream('gzip'));
          return decodeGT(await new Response(body).arrayBuffer());
        }
      }catch{}
    }
    const response=await fetch(url);
    if(!response.ok)throw Error('GLB '+response.status);
    return decodeGT(await response.arrayBuffer());
  }
  return unpack().catch(e=>{console.warn('车模加载失败，启用备用模型',e);return null});
}

export function assembleGT(parts,custom){
  const m=new Mesh(),hood=new Mesh();
  hood.join(parts.hood);
  if(custom.sticker&&parts.stripes)hood.join(parts.stripes);
  m.join(hood);m.join(parts.body);
  if(custom.kit&&parts.aero)m.join(parts.aero);
  if(custom.sticker){
    if(parts.livery)m.join(parts.livery);
    for(const s of [-1,1])sign(m,43+custom.sticker,.902*s,.553,-.224,.648,.143,-s*Math.PI/2);
  }
  sign(m,0,0,.46,2.115,.449,.139);
  sign(m,0,0,.322,-2.2,.449,.139,Math.PI);
  sign(m,52,0,.685,2.134,.283,.046);
  // Only the forward skin is drawn when looking from the driver's seat.
  // Close the cut at the windscreen with a moulded cowl and parked wipers.
  const cowl=(u,t)=>{
    const a=2*u-1,r=a*a;
    return [a*.854,.794+.022*t+.065*r-.074*r**6,-1.129+.95*t+.053*r*(1-t)];
  };
  hood.surf(24,3,cowl,0x222933,M.RUBBER,[0,1,0]);
  for(const s of [-1,1]){
    hood.surf(2,5,(u,t)=>[s*(.82+.073*u),.771-.15*u,-1.17+1.79*t],0x161b24,M.RUBBER,[0,1,0]);
    const x=.36*s;
    hood.tube([x+.218,.829,-.92],[x-.133,.825,-1.029],.0075,0x131922,M.RUBBER,6);
    hood.tube([x+.29,.827,-1.033],[x-.312,.829,-1.024],.008,0x101418,M.RUBBER,6);
  }
  fitBody(m,CAR,1.35668);
  m.join(parts.glass);
  return {body:m,hood:fitBody(hood,CAR,1.35668)};
}
