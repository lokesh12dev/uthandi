from pathlib import Path
p=Path('meridian-drive/src/gym.js'); s=p.read_text()
def rep(old,new):
    global s
    assert old in s, old[:80]
    s=s.replace(old,new,1)

# 1) zone decals + accent bands after the equipment pads
rep(""" for(const [x,z,w,d] of [[39.5,-279,3.7,3.1],[46.8,-279,3.5,3],[47.35,-285.9,5.25,2],[36.7,-283.75,2.6,2.25]]){
    box(g,w,.018,d,std(0x25292c),x,upY+.016,z)
    box(g,w,.008,.04,trimYellow,x,upY+.03,z+d/2)
 }""",
""" for(const [x,z,w,d] of [[39.5,-279,3.7,3.1],[46.8,-279,3.5,3],[47.35,-285.9,5.25,2],[36.7,-283.75,2.6,2.25]]){
    box(g,w,.018,d,std(0x25292c),x,upY+.016,z)
    box(g,w,.008,.04,trimYellow,x,upY+.03,z+d/2)
 }
 // Zone wayfinding decals + colour bands (static, merged later; no lights).
 function zoneDecal(text,sub,x,y,z,rotZ,color){
   const tex=canvasTex(1024,256,(c,w,h)=>{
     c.clearRect(0,0,w,h);c.textAlign='center'
     c.fillStyle=color;c.font='900 118px Arial';c.fillText(text,w/2,118)
     c.fillStyle='#e8e4d8';c.font='700 44px Arial';c.fillText(sub,w/2,196)
     c.fillRect(w/2-180,214,360,10)
   })
   const m=plane(g,3.6,.9,new T.MeshStandardMaterial({map:tex,transparent:true,roughness:.85,polygonOffset:true,polygonOffsetFactor:-2}),x,y,z,-PI/2,0)
   m.rotation.z=rotZ;m.castShadow=false;return m
 }
 zoneDecal('CARDIO','TREADMILLS · BIKES',50.4,upY+.02,-280,-PI/2,'#37d8c8')
 zoneDecal('STRENGTH','MACHINES',43,upY+.02,-281.6,0,'#f7d117')
 zoneDecal('FREE WEIGHTS','DUMBBELLS',44,upY+.02,-276.4,PI,'#ff8a3c')
 zoneDecal('STRETCH','MATS · MOBILITY',36.4,upY+.02,-275,PI,'#7dd87d')
 zoneDecal('CHECK IN','RECEPTION →',28.5,.02,-278.2,-PI/2,'#f7d117')
 box(g,.07,1.15,15.4,std(0x0e6b66,.35,.2),53.88,upY+2.75,-280)      // cardio teal band, east wall
 box(g,15,1.0,.07,std(0x1d2329,.6,.1),44,upY+3.05,-287.86)          // strength charcoal band, north wall
 box(g,15,.07,.02,trimYellow,44,upY+2.52,-287.85).castShadow=false   // its yellow edge
 box(g,16.8,.5,.07,std(0x1d2329,.6,.1),44.5,upY+3.18,-272.36)        // band above mirrors, south wall""")

# 2) mirror tint + sheen
rep(""" const mirrorMat=new T.MeshStandardMaterial({color:0x8fa3ad,roughness:.04,metalness:1,envMapIntensity:1.35})""",
""" const mirrorMat=new T.MeshStandardMaterial({color:0x6d8794,roughness:.07,metalness:1,envMapIntensity:1.1})""")
rep("""   box(g,.08,2.7,.06,darkMetal,34.9+i*2.45,upY+1.55,-272.34)
 }""",
"""   box(g,.08,2.7,.06,darkMetal,34.9+i*2.45,upY+1.55,-272.34)
 }
 // Diagonal sheen across the mirror wall: fake glass streak, one transparent plane.
 const sheenTex=canvasTex(1024,256,(c,w,h)=>{
   c.clearRect(0,0,w,h)
   for(const [x,ww,a] of [[120,150,.20],[330,60,.12],[560,190,.16],[820,80,.10]]){
     const gr=c.createLinearGradient(x,0,x+ww,h)
     gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.5,'rgba(255,255,255,'+a+')');gr.addColorStop(1,'rgba(255,255,255,0)')
     c.fillStyle=gr;c.beginPath();c.moveTo(x-w*.12,h);c.lineTo(x+ww*.7,0);c.lineTo(x+ww*.7+ww*.3,0);c.lineTo(x+w*.12,h);c.closePath();c.fill()
   }
 })
 const sheen=plane(g,16.8,2.6,new T.MeshBasicMaterial({map:sheenTex,transparent:true,depthWrite:false}),44.5,upY+1.55,-272.345,0,PI)
 sheen.castShadow=false""")

# 3) reception desk slats + queue stripes
rep(""" box(desk,5.2,.06,.06,trimYellow,0,.12,-.53).castShadow=false""",
""" box(desk,5.2,.06,.06,trimYellow,0,.12,-.53).castShadow=false
 for(let i=0;i<12;i++)box(desk,.09,.8,.03,darkMetal,-2.42+i*.44,.56,-.515) // front slat screen
 for(const qz of [-276.7,-277.6,-278.5])box(g,3.4,.014,.16,yellowPaint,s.desk.x,.012,qz).castShadow=false // queue stripes""")

# 4) stairs/training sign on lobby east wall
rep(""" plane(g,1.5,2.1,new T.MeshStandardMaterial({map:posterTexture('MOVE\\nMORE','BODY MECHANICS','#20262b','#c9a227'),roughness:.7}),33.82,2,-274.5,0,-PI/2)""",
""" plane(g,1.5,2.1,new T.MeshStandardMaterial({map:posterTexture('MOVE\\nMORE','BODY MECHANICS','#20262b','#c9a227'),roughness:.7}),33.82,2,-274.5,0,-PI/2)
 plane(g,1.9,1.35,new T.MeshStandardMaterial({map:posterTexture('UPSTAIRS\\nTRAINING ↑','STAIRS LEFT · LIFT RIGHT','#12262b','#1d6f8f'),roughness:.7}),33.82,2.1,-284.55,0,-PI/2)""")

# 5) forecourt: walkway stripes, planters, bike rack after tree pits
rep(""" for(const [x,z] of [[20,-287.6],[21,-272.7],[20.7,-283.4],[23,-290],[22,-270]]){
   box(g,1.14,.085,1.08,concrete,x,.045,z)
   box(g,.97,.018,.91,std(0x503825),x,.09,z)
 }""",
""" for(const [x,z] of [[20,-287.6],[21,-272.7],[20.7,-283.4],[23,-290],[22,-270]]){
   box(g,1.14,.085,1.08,concrete,x,.045,z)
   box(g,.97,.018,.91,std(0x503825),x,.09,z)
 }
 // Forecourt dressing: painted entry walkway, planters flanking the doors, bike rack.
 for(const z of [-281.7,-278.3])box(g,3.4,.014,.14,yellowPaint,24.4,.012,z).castShadow=false
 for(const z of [-284.9,-275.1]){
   box(g,.95,.55,.95,concrete,23.9,.28,z)
   const bush=new T.Mesh(new T.IcosahedronGeometry(.5,1),std(0x3f7a34,.9))
   bush.position.set(23.9,.82,z);bush.scale.set(1.15,.75,1.15);bush.castShadow=true;g.add(bush)
   W.block(23.9,z,.55,.55,0,1)
 }
 for(const z of [-287.2,-286.3,-285.4]){
   cyl(g,.03,.03,.78,steel,24.7,.39,z-.28,8);cyl(g,.03,.03,.78,steel,24.7,.39,z+.28,8)
   const top=cyl(g,.03,.03,.62,steel,24.7,.78,z,8);top.rotation.x=PI/2
 }
 W.block(24.7,-286.3,.4,2.4,0,1)""")

p.write_text(s); print('visuals ok')
