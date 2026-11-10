import * as THREE from 'three';

// Adapted from thaslle/stylized-water (Codrops), MIT; see third-party/stylized-water-LICENSE.txt.
// The source's animated simplex-noise foam and wave bands are mapped in world-sized
// units rather than the demo's small square UVs, so they tile across Dakar's ocean.
export function createStylizedDakarWater(){
  const time={value:0};
  const data=new Uint8Array(128*128*4);
  for(let y=0;y<128;y++)for(let x=0;x<128;x++){
    const i=(y*128+x)*4,a=2*Math.PI*(x/32+y/64),b=2*Math.PI*(x/64-y/32);
    data[i]=128+Math.round(13*Math.sin(a)+5*Math.sin(b));data[i+1]=128+Math.round(11*Math.cos(a)+5*Math.cos(b));data[i+2]=253;data[i+3]=255;
  }
  const normals=new THREE.DataTexture(data,128,128,THREE.RGBAFormat);normals.wrapS=normals.wrapT=THREE.RepeatWrapping;normals.repeat.set(55,55);normals.magFilter=THREE.LinearFilter;normals.minFilter=THREE.LinearFilter;normals.needsUpdate=true;
  const material=new THREE.MeshStandardMaterial({color:'#3e8992',roughness:.3,metalness:.05,normalMap:normals,normalScale:new THREE.Vector2(.45,.45)});
  material.onBeforeCompile=shader=>{
    shader.uniforms.dakarWaterTime=time;
    shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
varying vec2 dakarWaterPosition;
uniform float dakarWaterTime;`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
vec3 worldWaterPosition = (modelMatrix * vec4(position, 1.0)).xyz;
dakarWaterPosition = worldWaterPosition.xz;
float offshore = 1.0 - smoothstep(-175.0, -155.0, worldWaterPosition.x);
float channelFade = smoothstep(1.0, 8.0, abs(worldWaterPosition.z - 76.0));
transformed.z += 0.45 * offshore * channelFade * sin(worldWaterPosition.x * .08 + worldWaterPosition.z * .035 - dakarWaterTime * .9);`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
varying vec2 dakarWaterPosition;
uniform float dakarWaterTime;
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec3 permute(vec3 x) { return mod289(((x*34.0)+1.0)*x); }

float snoise(vec2 v) {
    const vec4 C = vec4(0.211324865405187,  // (3.0-sqrt(3.0))/6.0
                        0.366025403784439,  // 0.5*(sqrt(3.0)-1.0)
                        -0.577350269189626,  // -1.0 + 2.0 * C.x
                        0.024390243902439); // 1.0 / 41.0
    vec2 i  = floor(v + dot(v, C.yy) );
    vec2 x0 = v -   i + dot(i, C.xx);
    vec2 i1;
    i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;
    i = mod289(i); // Avoid truncation effects in permutation
    vec3 p = permute( permute( i.y + vec3(0.0, i1.y, 1.0 ))
        + i.x + vec3(0.0, i1.x, 1.0 ));

    vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);
    m = m*m ;
    m = m*m ;
    vec3 x = 2.0 * fract(p * C.www) - 1.0;
    vec3 h = abs(x) - 0.5;
    vec3 ox = floor(x + 0.5);
    vec3 a0 = x - ox;
    m *= 1.79284291400159 - 0.85373472095314 * ( a0*a0 + h*h );
    vec3 g;
    g.x  = a0.x  * x0.x  + h.x  * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 130.0 * dot(m, g);
}

`)
      .replace('#include <map_fragment>',`#include <map_fragment>
        vec2 waterUv=dakarWaterPosition * 0.042;
        float waterNoise=snoise(waterUv + vec2(dakarWaterTime * 0.035, -dakarWaterTime * 0.022));
        float rippleNoise=snoise(waterUv * 1.8 + vec2(-dakarWaterTime * 0.025, dakarWaterTime * 0.016));
        float waveLine=1.0-smoothstep(0.02,0.08,abs(waterNoise-0.30));
        float foam=smoothstep(0.74,0.92,rippleNoise);
        float swell=sin(dakarWaterPosition.x*.19+dakarWaterPosition.y*.065-dakarWaterTime*.8+waterNoise*2.0);
        float glint=pow(max(0.0,swell),10.0)*(0.45+0.55*smoothstep(-.5,.6,rippleNoise));
        diffuseColor.rgb *= 0.87 + 0.14 * (waterNoise * 0.5 + 0.5)+.06*swell;
        diffuseColor.rgb = mix(diffuseColor.rgb,vec3(0.48,0.75,0.72),waveLine * 0.13 + foam * 0.09+glint*.12);
      `);
  };
  material.customProgramCacheKey=()=> 'dakar-stylized-water-v2';
  return {material, update(dt:number){const step=Math.min(dt,.1);time.value+=step*1.3;normals.offset.x=(normals.offset.x+step*.008)%1;normals.offset.y=(normals.offset.y+step*.004)%1;},dispose(){normals.dispose();}};
}
