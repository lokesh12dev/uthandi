import {CanvasTexture} from 'three'

// Minimalist bold number-only jersey print: "7" (zero names or text labels).
export function printJersey(material){
 const c=document.createElement('canvas')
 c.width=c.height=1024
 const g=c.getContext('2d')
 g.clearRect(0,0,1024,1024)
 g.textAlign='center'
 g.textBaseline='middle'
 g.fillStyle='#faf6ee'
 g.font='900 790px Arial'
 g.fillText('7',512,540,720)
 const print=new CanvasTexture(c)
 print.anisotropy=8

 const f=document.createElement('canvas')
 f.width=f.height=512
 const h=f.getContext('2d')
 h.clearRect(0,0,512,512)
 h.fillStyle='#faf6ee'
 h.textAlign='center'
 h.textBaseline='middle'
 h.font='900 400px Arial'
 h.fillText('7',256,274,360)
 const frontNum=new CanvasTexture(f)
 frontNum.anisotropy=8

 material.roughness=0.76
 material.metalness=0.04
 material.onBeforeCompile=shader=>{
   shader.uniforms.jerseyPrint={value:print}
   shader.uniforms.jerseyCrest={value:frontNum}
   shader.vertexShader='varying vec3 jerseyPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n jerseyPos = position;')
   shader.fragmentShader='varying vec3 jerseyPos; uniform sampler2D jerseyPrint; uniform sampler2D jerseyCrest;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
     // Knit detail fades below pixel resolution to avoid shimmer.
     vec2 thread=jerseyPos.xy*vec2(730.,1010.);
     float detail=1.-smoothstep(1.,3.,length(fwidth(thread)));
     diffuseColor.rgb*=1.+detail*.052*sin(thread.x)*cos(thread.y);
     float side=smoothstep(.13,.21,abs(jerseyPos.x))*(1.-smoothstep(1.25,1.39,jerseyPos.y));
     diffuseColor.rgb*=1.-.24*side;
     // Back bold number 7
     vec2 backUV = vec2(-jerseyPos.x, jerseyPos.y - 1.31) / 0.275 + 0.5;
     float backIn = step(0.0, backUV.x) * step(backUV.x, 1.0) * step(0.0, backUV.y) * step(backUV.y, 1.0) * step(jerseyPos.z, -0.02);
     vec4 backTex = texture2D(jerseyPrint, clamp(backUV, 0.0, 1.0));
     diffuseColor.rgb = mix(diffuseColor.rgb, backTex.rgb, backTex.a * backIn * 0.96);
     // Front left chest clean number 7 (no badge box, no text)
     vec2 frontUV = vec2(jerseyPos.x - 0.098, jerseyPos.y - 1.335) / 0.092 + 0.5;
     float frontIn = step(0.0, frontUV.x) * step(frontUV.x, 1.0) * step(0.0, frontUV.y) * step(frontUV.y, 1.0) * step(0.02, jerseyPos.z);
     vec4 crestTex = texture2D(jerseyCrest, clamp(frontUV, 0.0, 1.0));
     diffuseColor.rgb = mix(diffuseColor.rgb, crestTex.rgb, crestTex.a * frontIn * 0.96);
     // Number 7 only. No coordinate-band sleeve/cuff/collar trim: it painted
     // diagonal chevrons across the biceps and a grey trapezoid on the neck.
   `)
 }
}
