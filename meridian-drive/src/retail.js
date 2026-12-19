import * as T from 'three'

// One shelf batch per printed label. UVs follow height along the curved shoulders.
export function stockShelves(group,canvasTex,z){
  const profile=[[0,0],[.092,0],[.102,.009],[.105,.025],[.105,.231],[.101,.244],[.084,.26],[.084,.27],[.098,.273],[.098,.309],[.094,.316],[0,.316]]
  const jar=new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),32,Math.PI)
  const {uv,position}=jar.attributes
  for(let i=0;i<uv.count;i++)uv.setY(i,position.getY(i)/.316)
  const kinds=[['OATS','ORIGINAL','#e59347'],['WHEY','COCOA','#38c8de'],['MUESLI','BERRY','#ee727f'],['ISOLATE','VANILLA','#c5b0fe']]
  const batches=kinds.map(()=>[])
  for(const side of [-1,1])for(let row=0;row<3;row++){
    const count=side<0?16:7,mid=side<0?43.08:44.45
    for(let i=0;i<count;i++){
      const kind=(row+Math.floor(i/4)+(side>0?2:0))%4
      const o=new T.Object3D()
      o.position.set(mid+(i-(count-1)/2)*.286,1.08+row*.52,z+side*4.84)
      o.rotation.y=(side>0?Math.PI:0)+Math.sin(i*11+row)*.105
      o.scale.setScalar([.96,1.18,1.1,1][kind]);o.updateMatrix()
      batches[kind].push(o.matrix)
    }
  }
  kinds.forEach(([title,variant,color],i)=>{
    const map=canvasTex(1024,512,(c,w,h)=>{
      c.fillStyle='#151d29';c.fillRect(0,0,w,h)
      c.fillStyle=color;c.fillRect(0,98,w,294)
      c.fillStyle='#0b141f';c.fillRect(0,105,w,86)
      for(let x=0;x<w;x+=7){c.fillStyle='#323b44';c.fillRect(x,14,2,49)}
      c.fillStyle='#f6fafc';c.textAlign='center';c.font='bold 31px Arial';c.fillText('FIT  MART',512,160)
      c.fillStyle='#101924';c.font='italic 900 74px Arial';c.fillText(title,512,284,283)
      c.font='bold 26px Arial';c.fillText(variant,512,343)
      c.fillStyle='#e4ebeb';c.font='bold 20px Arial';c.fillText('UTHANDI    /    01',512,438)
      for(let n=0;n<12;n++)c.fillRect(65,218+n*10,124+(n%4)*12,4)
    })
    const mesh=new T.InstancedMesh(jar,new T.MeshStandardMaterial({map,roughness:.53}),batches[i].length)
    batches[i].forEach((m,j)=>mesh.setMatrixAt(j,m))
    mesh.name='Fit Mart / '+title
    group.add(mesh)
  })
}
