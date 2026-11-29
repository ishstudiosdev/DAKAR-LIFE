import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

/** Authored meshes merged to one draw call per editable asset; no texture downloads. */
export function createVillageAsset(sourceId:string){
  const id=sourceId.replace('village:',''),parts:THREE.BufferGeometry[]=[];
  type V=[number,number,number];
  const put=(g:THREE.BufferGeometry,p:V,s:V,c:string,rotation:V=[0,0,0])=>{
    const matrix=new THREE.Matrix4().compose(new THREE.Vector3(...p),new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)),new THREE.Vector3(...s));
    const geo=g.index?g.toNonIndexed():g;if(geo!==g)g.dispose();geo.applyMatrix4(matrix);geo.deleteAttribute('uv');
    const color=new THREE.Color(c),count=geo.getAttribute('position').count,colors=new Float32Array(count*3);
    for(let i=0;i<count;i++)color.toArray(colors,i*3);geo.setAttribute('color',new THREE.BufferAttribute(colors,3));parts.push(geo);
  };
  const box=(p:V,s:V,c:string,r:V=[0,0,0])=>put(new THREE.BoxGeometry(1,1,1),p,s,c,r);
  const ball=(p:V,s:V,c:string)=>put(new THREE.SphereGeometry(1,12,8),p,s,c);
  const cyl=(p:V,top:number,bottom:number,h:number,c:string,n=16)=>put(new THREE.CylinderGeometry(top,bottom,h,n),p,[1,1,1],c);
  const rod=(a:V,b:V,r:number,c:string)=>{
    const av=new THREE.Vector3(...a),bv=new THREE.Vector3(...b),d=bv.clone().sub(av),g=new THREE.CylinderGeometry(r,r,d.length(),6);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()));put(g,av.add(bv).multiplyScalar(.5).toArray() as V,[1,1,1],c);
  };
  const jar=(x:number,z:number)=>{ball([x,.42,z],[.32,.43,.32],'#b46f4b');cyl([x,.83,z],.17,.22,.12,'#d19968');cyl([x,.9,z],.115,.115,.015,'#574131');};
  const roof=(tin=false)=>{
    if(tin){
      for(let side=-1;side<=1;side+=2)for(let i=0;i<12;i++)box([side*1.46,3.35, -2.3+i*.42],[3.1,.09,.46],i%5===0?'#a76f52':i%3===0?'#b6b7a2':'#889e9d',[0,0,side*-.24]);
      for(let i=0;i<3;i++)box([-.9+i*.9,3.78,-.6+i*.4],[.65,.06,.9],'#b78058',[0,0,.24]);
    }else{
      for(let layer=0;layer<6;layer++){const y=2.75+layer*.32,b=3.05-layer*.41;cyl([0,y,0],Math.max(.1,b-.63),b,.72,['#ac8d50','#b99b61','#c7ab6e'][layer%3],32);}
      cyl([0,4.86,0],.04,.25,.42,'#795d37');
      for(let i=0;i<48;i++){const t=i*Math.PI/24;rod([Math.cos(t)*2.96,2.43,Math.sin(t)*2.96],[Math.cos(t)*.5,4.47,Math.sin(t)*.5],.018,i%2?'#927344':'#d1b77e');}
    }
  };
  if(id.startsWith('hut-')||id==='home-tin'){
    const wall=id==='hut-clay'?'#bb8966':id==='hut-lime'?'#ddd3b4':'#d1b58c',tin=id==='home-tin';
    if(tin){box([0,1.35,0],[5,2.7,4.2],wall);box([0,.16,0],[5.3,.32,4.5],'#a78b67');}
    else{cyl([0,1.35,0],2.35,2.45,2.7,wall,32);cyl([0,.14,0],2.5,2.55,.28,'#a18765',32);}
    roof(tin);const front=tin?2.12:2.36;
    box([0,1.02,front],[.98,2.05,.12],'#644d37');box([.1,1.01,front+.075],[.72,1.84,.05],id==='hut-lime'?'#467b81':'#866448');
    box([.1,2.12,front+.08],[1.18,.15,.22],'#b68b5c');box([0,.1,front+.36],[1.4,.2,.7],'#bda983');
    for(const x of [-1.55,1.55]){box([x,1.6,tin?front:1.86],[.55,.62,.1],'#526f70');for(const dx of [-.14,.14])box([x+dx,1.6,tin?front+.06:1.92],[.04,.68,.04],'#baa87b');}
    jar(-2.6,1.9);box([2.4,.3,2.1],[.8,.6,.65],'#9f8054');
  }else if(id==='shop'||id==='produce-stall'){
    const shop=id==='shop';if(shop){box([0,1.35,-.7],[4.7,2.7,3.4],'#c3b394');box([0,1.4,1.02],[3.1,1.8,.06],'#4d4c3a');}
    for(const x of [-2.4,2.4])for(const z of [-2.2,2.3])rod([x,0,z],[x,2.8,z],.08,'#816349');
    for(let i=0;i<12;i++)box([-2.5+i*.45,2.85,0],[.48,.08,5],i%3===0?'#b37a53':shop?'#92a5a0':'#bfa96b',[.07,0,0]);
    box([0,1,1.7],[4.5,.2,1.1],'#98734e');for(let i=0;i<5;i++){const x=-1.7+i*.82;box([x,1.22,1.7],[.7,.28,.7],'#bda070');for(let j=0;j<6;j++)ball([x+(j%3-.9)*.17,1.44,1.5+Math.floor(j/3)*.24],[.14,.13,.13],i%2?'#8d9b47':'#c97848');}
    for(const x of [-1.8,1.7]){cyl([x,.4,.1],.4,.31,.8,'#c5b38d');jar(x,-1.5);}
    if(shop){box([0,2.37,1.07],[2.9,.47,.08],'#477c79');for(let i=0;i<7;i++)box([-1.1+i*.35,2.36,1.12],[.19,.23,.01],'#e8dcc1');}
  }else if(id==='cow'||id==='bull'){
    const bull=id==='bull',coat=bull?'#956a47':'#e0d7bf';ball([0,1.25,0],[.53,.64,1.12],coat);
    ball([0,1.6,.7],[.48,.57,.6],coat);if(bull)ball([0,1.94,.44],[.42,.45,.45],coat);
    for(const x of [-.34,.34])for(const z of [-.7,.7]){rod([x,.9,z],[x*.95,.17,z+.1],.11,coat);box([x*.95,.13,z+.11],[.24,.22,.3],'#534d42');}
    ball([0,bull?1.53:1.03,1.25],[.33,.48,.43],coat);ball([0,bull?1.33:.7,1.55],[.3,.2,.23],'#746052');
    for(const x of [-1,1]){ball([x*.4,bull?1.64:1.21,1.16],[.27,.085,.17],coat);rod([x*.21,bull?1.88:1.39,1.22],[x*.43,bull?2.35:1.75,1.11],.065,'#e6ddbd');ball([x*.23,bull?1.65:1.16,1.52],[.045,.05,.04],'#302e29');}
    rod([0,1.55,-1],[.16,.5,-1.47],.035,coat);ball([.16,.42,-1.47],[.08,.16,.07],'#504639');
    if(!bull)ball([0,.66,-.3],[.24,.17,.35],'#bd9a83');
  }else if(id==='farm'){
    box([0,.02,0],[20,.08,24],'#9f8059');
    for(let row=0;row<8;row++){const x=-8.2+row*2.3;box([x,.12,0],[1.5,.2,22],'#795c42');for(let j=0;j<14;j++){const z=-10.1+j*1.52;put(new THREE.IcosahedronGeometry(1,0),[x,.32,z],[.48,.25,.47],row%3?'#829951':'#a4b367');for(const a of [-.6,.6])put(new THREE.ConeGeometry(.22,.75,5),[x+a*.4,.57,z],[1,1,1],'#6e8847',[0,0,a]);}}
    for(const x of [-10.4,10.4])for(let j=0;j<7;j++)rod([x,0,-11+j*3.7],[x,1.1,-11+j*3.7],.055,'#8c7752');
    cyl([8,.32,10],.6,.6,.64,'#a49a7c');cyl([8,.65,10],.5,.5,.02,'#71999a');
  }else if(id==='pitch'){
    box([0,.045,0],[24,.08,38],'#c49b66');
    for(const x of [-10.5,10.5])box([x,.096,0],[.1,.01,34],'#e8d8ad');
    for(const z of [-17,0,17])box([0,.096,z],[21,.01,.1],'#e8d8ad');
    put(new THREE.TorusGeometry(3.4,.055,4,40),[0,.105,0],[1,1,1],'#e8d8ad',[Math.PI/2,0,0]);
    for(const z of [-17,17]){for(const x of [-2.6,2.6])rod([x,.1,z],[x,2.35,z],.09,'#ded3b6');rod([-2.6,2.35,z],[2.6,2.35,z],.09,'#ded3b6');for(let i=0;i<11;i++)rod([-2.5+i*.5,2.3,z],[-2.5+i*.5,.1,z+Math.sign(z)*1.2],.012,'#a99f82');}
    ball([2,.26,4],[.22,.22,.22],'#e2ddc9');ball([2.15,.31,4.1],[.085,.075,.08],'#62655c');
  }else if(id.startsWith('pirogue-')){
    const red=id.endsWith('red'),bands=[red?'#b95445':'#367c96','#dfbb55',red?'#42887a':'#b65d47'];
    // Open, curved clinker hull: narrow keel, high pointed prow, visible seats.
    for(let side=-1;side<=1;side+=2)for(let band=0;band<3;band++)for(let i=0;i<18;i++){
      const z0=-4.7+i*9.4/18,z1=-4.7+(i+1)*9.4/18;
      const point=(z:number,upper:boolean):V=>{const t=band+(upper?1:0),f=Math.max(.04,Math.sin((z+4.7)/9.4*Math.PI));return [side*(.24+t*.22)*Math.pow(f,.55),.12+t*.24+Math.pow(Math.abs(z)/4.7,3)*1.12,z];};
      const a=point(z0,false),b=point(z1,false),c=point(z1,true),d=point(z0,true),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([...a,...b,...d,...b,...c,...d],3));g.computeVertexNormals();put(g,[0,0,0],[1,1,1],bands[band]);
    }
    box([0,.16,0],[.44,.15,7.8],'#8c7049');for(const z of [-2.8,-1.3,.2,1.7,3])box([0,.73,z],[1.42,.12,.28],'#c7b17d');
    for(const side of [-1,1])for(let i=0;i<12;i++){const z=-3.4+i*.6,w=Math.pow(Math.sin((z+4.7)/9.4*Math.PI),.55);box([side*.86*w,.84+Math.pow(Math.abs(z)/4.7,3)*1.12,z],[.035,.1,.22],i%2?'#e8dfba':'#345c62');}
    box([0,.9,-3.5],[.36,.65,.42],'#454e4b');rod([0,.7,-3.6],[0,-.1,-4],.07,'#646d67');
    rod([.3,.78,-2.1],[.3,2.75,-2.1],.035,'#897655');for(let i=0;i<3;i++)box([.43+i*.18,2.52,-2.1],[.18,.37,.02],['#42906c','#e2be53','#ba5c45'][i]);
    ball([0,.65,.6],[.45,.22,.7],'#82998e');
  }else if(id==='acacia'){
    cyl([0,1.8,0],.2,.43,3.6,'#8a7458',10);for(let i=0;i<7;i++){const a=i*2.4,x=Math.cos(a)*2.2,z=Math.sin(a)*2.2;rod([0,2,0],[x,3.8,z],.12,'#8a7458');ball([x,4.2+(i%2)*.4,z],[2,.75,1.8],i%2?'#8c9d63':'#778d54');}
  }else if(id==='well'){
    put(new THREE.TorusGeometry(1,.22,8,24),[0,.85,0],[1,1,1],'#b1a084',[Math.PI/2,0,0]);cyl([0,.37,0],.97,1.1,.75,'#ad9878');cyl([0,.8,0],.77,.77,.02,'#454a43');for(const x of [-1.3,1.3])rod([x,0,0],[x,2.9,0],.09,'#8a6c49');rod([-1.4,2.9,0],[1.4,2.9,0],.09,'#8a6c49');rod([0,.9,0],[0,2.9,0],.018,'#c2ad80');jar(1.7,1.1);
  }else if(id==='courtyard'){
    for(const x of [-3,3])rod([x,0,1],[x,2.5,1],.055,'#8c7251');rod([-3,2.4,1],[3,2.4,1],.014,'#b4a48a');for(let i=0;i<5;i++)box([-2+i*.9,1.93,1],[.65,.9,.025],['#c9985e','#4d8d91','#d8c698','#9c6b57','#a4b37d'][i]);
    jar(-2,-2);jar(-1.2,-2.2);for(const x of [1,2.4]){cyl([x,.45,-1],.35,.28,.12,'#a27a4e');for(let j=0;j<3;j++){const a=j*Math.PI*2/3;rod([x+Math.cos(a)*.22,0,-1+Math.sin(a)*.22],[x,.45,-1],.04,'#8e704e');}}
  }else if(id==='fence'){
    for(let side=0;side<4;side++)for(let i=0;i<30;i++){if(side===0&&i>11&&i<18)continue;const a=-14.5+i, p:V=side<2?[a,.65,side===0?14.5:-14.5]:[side===2?14.5:-14.5,.65,a];box(p,[side<2?1.02:.09,1.2+(i%3)*.08,side<2?.09:1.02],i%2?'#b79c6e':'#9f885f');}
  }else if(id==='mud'){
    ball([0,.03,0],[2.15,.055,4.7],'#987248');ball([-.6,.09,-.6],[.65,.025,2.3],'#8c9990');ball([.6,.09,1.3],[.5,.023,1.1],'#8fa49b');for(const x of [-1.1,1.1])box([x,.1,0],[.18,.025,7.4],'#795c40');
  }else if(id==='fish-rack'){
    for(const x of [-1.7,1.7])for(const z of [-1,1])rod([x,0,z],[x,1.1,z],.06,'#95794f');for(let i=0;i<16;i++)box([-1.8+i*.24,1.1,0],[.12,.08,2.3],'#b49c6c');for(let i=0;i<12;i++)ball([-1.35+(i%6)*.52,1.2,-.5+Math.floor(i/6)],[.12,.06,.36],'#c2c4ae');ball([2.6,.25,0],[.8,.25,1.3],'#7c9587');box([-2.6,.35,0],[.8,.7,1.2],'#b89a63');
  }else if(id==='grass'){
    for(let i=0;i<45;i++){const x=Math.sin(i*12.7)*4.5,z=Math.cos(i*7.3)*4;put(new THREE.ConeGeometry(.12,.6+(i%3)*.13,4),[x,.3,z],[1,1,1],i%2?'#a6aa69':'#879955',[0,i,Math.sin(i)*.25]);}
  }else if(id==='surf'){
    for(let i=0;i<14;i++)ball([Math.sin(i*.7)*.35,-.24,-7+i],[.25,.018,.75],i%3?'#c3e0d6':'#e1eade');
  }else throw Error('Unknown village asset: '+sourceId);
  const geometry=mergeGeometries(parts,false);parts.forEach(g=>g.dispose());if(!geometry)throw Error('Unable to build village asset');
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.88,side:THREE.DoubleSide});
  const mesh=new THREE.Mesh(geometry,material);mesh.castShadow=!['mud','grass','surf','pitch','farm'].includes(id);mesh.receiveShadow=true;
  // Already one draw call. The legacy city baker replaces vertex colors with
  // material colors, so keep this colored geometry intact (and independently culled).
  mesh.userData.preventStaticBake=true;
  const root=new THREE.Group();root.name=sourceId;root.add(mesh);return root;
}
