from pathlib import Path
def edit(file,*pairs):
    p=Path(file);s=p.read_text()
    for old,new in pairs:
        assert old in s, (file, old[:90])
        s=s.replace(old,new,1)
    p.write_text(s)

# ---------- FIX 1: target-aware hit detection + FIX 2: corpse separation ----------
edit("meridian-drive/src/chapter.js",
("""     let blocked=false
     for(let l=.25;l<d-.35;l+=.18)if(W.blocked(w.x+dx*l/d,w.z+dz*l/d,.04,1.45)){blocked=true;break}
     if(!blocked){target=n;range=d}""",
"""     // Target-aware obstruction: the target's own machine may wrap its body,
     // so collision samples next to the target do not count. Walls and other
     // equipment still block.
     let blocked=false
     for(let l=.25;l<d-.35;l+=.18){
       const bx=w.x+dx*l/d,bz=w.z+dz*l/d
       if(!W.blocked(bx,bz,.04,1.45))continue
       if(Math.hypot(bx-p.x,bz-p.z)<.92)continue
       blocked=true;break
     }
     if(!blocked){target=n;range=d}"""),
("""     if(n===target&&n.hp===0){
       n.dead=true;n.panic=0;p.play('Death',.08)
       if(p.actions.Death){p.current.setLoop(T.LoopOnce,1);p.current.clampWhenFinished=true}else p.group.rotation.x=-Math.PI/2
       for(const m of drops){""",
"""     if(n===target&&n.hp===0){
       n.dead=true;n.panic=0;p.play('Death',.08)
       if(p.actions.Death){p.current.setLoop(T.LoopOnce,1);p.current.clampWhenFinished=true}else p.group.rotation.x=-Math.PI/2
       settleCorpse(n)
       for(const m of drops){"""),
(""" function strike(gun,kick){""",
""" // Deterministic corpse placement: a free, floor-level spot at least .62 m
 // from every other body, so deaths never stack. Then ground the pose.
 function settleCorpse(n){
   const p=n.person,pos=p.group.position,floor=W.floor(pos.x,pos.z)
   const others=[...npcs.values()].filter(o=>o!==n&&o.dead).map(o=>o.person.group.position)
   const offsets=[[0,0],[.62,0],[-.62,0],[0,.62],[0,-.62],[.62,.62],[-.62,-.62],[.62,-.62],[-.62,.62],[0,1.24],[1.24,0],[-1.24,0],[0,-1.24]]
   for(const [ox,oz] of offsets){
     const x=pos.x+ox,z=pos.z+oz
     if(x<27||x>53.3||z<-287.3||z>-272.7)continue
     if(Math.abs(W.floor(x,z)-floor)>.2)continue
     if(W.blocked(x,z,.36))continue
     if(others.some(o=>Math.hypot(o.x-x,o.z-z)<.6))continue
     pos.x=x;pos.z=z;pos.y=floor;break
   }
   p.group.updateMatrixWorld(true)
   const bbox=new T.Box3().setFromObject(p.group)
   if(Number.isFinite(bbox.min.y))p.group.position.y+=floor-bbox.min.y+ .01
   p.group.updateMatrixWorld(true)
 }
 function strike(gun,kick){"""),
("""   for(const n of npcs.values()){
     const p=n.person,h=home.get(n)
     if(!h)continue
     stop(p,true);p.mixer.stopAllAction();p.current=null;p.clearPose()
     p.group.position.copy(h.position);p.yaw=h.yaw;p.group.rotation.set(0,h.yaw,0)""",
"""   for(const n of npcs.values()){
     const p=n.person,h=home.get(n)
     if(!h)continue
     stop(p,true);p.mixer.stopAllAction();p.current=null;p.clearPose()
     p.group.position.copy(h.position);p.yaw=h.yaw;p.group.rotation.set(0,h.yaw,0)
     p.setOpacity?.(1)"""))

# ---------- FIX 3 + FIX 7: prompt priority and occupancy chip ----------
edit("meridian-drive/src/gym.js",
("""  let best=null,bestD=1e9
  for(const st of stations){
    const d=Math.hypot(wx-st.approach.x,wz-st.approach.z)
    if(Math.abs(st.y-wy)<.45&&d<1.65&&d+(st.occupiedBy?.65:0)<bestD){best={kind:'station',st,label:st.occupiedBy?st.name+' · In use':'Use '+st.name};bestD=d+(st.occupiedBy?.65:0)}
  }
  if(people.loaded){
    for(const npc of npcs.values()){
      if(npc.id==='receptionist')continue
      const pos=npc.person.group.position
      const d=Math.hypot(wx-pos.x,wz-pos.z)
      if(!npc.dead&&!npc.panic&&Math.abs(pos.y-wy)<.65&&d<2.1&&d+(best?.kind==="station"?1:0)<bestD){best={kind:'person',id:npc.id,label:'Talk to '+npc.person.name.split(' ')[0]};bestD=d}
    }
  }
  const dd=Math.hypot(wx-deskPoint.x,wz-deskPoint.z)
  if(npcs.has("receptionist")&&!npcs.get("receptionist")?.dead&&!npcs.get("receptionist")?.panic&&dd<1.9&&dd<bestD)best={kind:'person',id:'receptionist',label:'Talk to Aisha at reception'}""",
"""  // Priority 1: a person actually faced by the player, with clear line of
  // sight. Facing matters, not just distance, so a station cannot steal the
  // prompt from someone standing beside it.
  let best=null,bestD=1e9
  const fx=-Math.sin(g.walk.yaw),fz=-Math.cos(g.walk.yaw)
  if(people.loaded){
    for(const npc of npcs.values()){
      if(npc.id==='receptionist')continue
      const pos=npc.person.group.position
      const dx=pos.x-wx,dz=pos.z-wz,d=Math.hypot(dx,dz)
      if(npc.dead||npc.panic||Math.abs(pos.y-wy)>.65||d>2.1)continue
      if(d>.01&&(dx*fx+dz*fz)/d<.3)continue
      let hidden=false
      for(let l=.4;l<d-.6;l+=.3)if(W.blocked(wx+dx*l/d,wz+dz*l/d,.05,1.2)){hidden=true;break}
      if(hidden)continue
      if(d<bestD){best={kind:'person',id:npc.id,label:'Talk to '+npc.person.name.split(' ')[0]};bestD=d}
    }
  }
  const dd=Math.hypot(wx-deskPoint.x,wz-deskPoint.z)
  if(!best&&npcs.has("receptionist")&&!npcs.get("receptionist")?.dead&&!npcs.get("receptionist")?.panic&&dd<1.9)best={kind:'person',id:'receptionist',label:'Talk to Aisha at reception'}
  // Priority 2: equipment, only when no person interaction is available.
  if(!best)for(const st of stations){
    const d=Math.hypot(wx-st.approach.x,wz-st.approach.z)
    if(Math.abs(st.y-wy)<.45&&d<1.65&&d<bestD){
      best=st.occupiedBy?{kind:'station',st,label:st.name+' \\u2014 In use',noKey:true}:{kind:'station',st,label:'Use '+st.name}
      bestD=d
    }
  }"""),
("""     promptEl.innerHTML='<kbd>E</kbd> '+currentInteract.label""",
"""     promptEl.innerHTML=(currentInteract.noKey?'':'<kbd>E</kbd> ')+currentInteract.label"""),
# ---------- FIX 5: null-safe dialogue ----------
("""function chooseOption(i){
  const opt=dialogue.options[i];if(!opt)return
  if(opt.next){closeDialogue(false);openDialogue(typeof opt.next==='function'?opt.next():opt.next)}
  else{closeDialogue(opt.resume!==false);if(opt.run)opt.run()}
}""",
"""function chooseOption(i){
  // A double click fires this twice; the first click closes the dialogue.
  const opt=dialogue?.options?.[i];if(!opt)return
  if(opt.next){const next=opt.next;closeDialogue(false);const spec=typeof next==='function'?next():next;if(spec)openDialogue(spec)}
  else{closeDialogue(opt.resume!==false);if(opt.run)opt.run()}
}"""),
("""function openDialogue(spec){
  dialogue=spec""",
"""function openDialogue(spec){
  if(!spec)return
  dialogue=spec"""),
# corpse soft collision, floor-aware
("""   story.tick(dt);contacts()""",
"""   story.tick(dt);contacts()
   // Soft corpse collision: walk around a body on its own floor, no permanent
   // world blocks (which would also block the other floor).
   if(!ctx.game.driving)for(const n of npcs.values()){
     if(!n.dead)continue
     const pos=n.person.group.position,wk=ctx.game.walk
     if(Math.abs(W.floor(wk.x,wk.z)-pos.y)>.6)continue
     const dx=wk.x-pos.x,dz=wk.z-pos.z,d=Math.hypot(dx,dz)
     if(d<.46&&d>.001){wk.x=pos.x+dx/d*.46;wk.z=pos.z+dz/d*.46}
   }"""))

# ---------- FIX 6a: NPC opacity support ----------
edit("meridian-drive/src/people.js",
(""" play(name,fade=.18){""",
""" // Fade support for camera occlusion. Materials are already per-person clones.
 setOpacity(v){
   if(Math.abs((this._opacity??1)-v)<.01)return
   this._opacity=v
   if(!this._mats){
     this._mats=[]
     this.group.traverse(o=>{if(o.isMesh&&o.material){for(const m of (Array.isArray(o.material)?o.material:[o.material]))if(!this._mats.includes(m))this._mats.push(m)}})
   }
   for(const m of this._mats){
     m.transparent=v<.99;m.opacity=v;m.depthWrite=v>.8;m.needsUpdate=true
   }
 }
 play(name,fade=.18){"""),
(""" function updateCamera(dt){
   if(exerciseActive)return // gym owns the camera during exercises""",
""" let camPull=1
 function updateCamera(dt){
   if(exerciseActive)return // gym owns the camera during exercises"""),
("""   const cam=ctx.camera
   if(d<.26){player.group.visible=false;cam.position.copy(camTarget);cam.position.y+=.17;cam.rotation.set(pitch,yaw,0,'YXZ');return}
   cam.position.lerpVectors(camTarget,eye,d)""",
"""   const cam=ctx.camera
   // Smooth the pull-in and add hysteresis so small distance changes do not
   // make the camera jump every frame.
   if(Math.abs(d-camPull)>.025)camPull+=(d-camPull)*min(1,dt*(d<camPull?16:4.5))
   if(camPull<.26){player.group.visible=false;cam.position.copy(camTarget);cam.position.y+=.17;cam.rotation.set(pitch,yaw,0,'YXZ');return}
   cam.position.lerpVectors(camTarget,eye,camPull)"""))

# gym camera-fade loop replaces the visibility toggle
edit("meridian-drive/src/gym.js",
("""   for(const n of npcs.values()){
     const a=ctx.camera.position,b=people.player.group.position
     const dx=a.x-b.x,dz=a.z-b.z,pos=n.person.group.position
     const t=clamp(((pos.x-b.x)*dx+(pos.z-b.z)*dz)/(dx*dx+dz*dz+.001))
     n.person.group.visible=!(people.exerciseActive&&t>.1&&Math.abs(pos.y-b.y)<1.6&&Math.hypot(pos.x-b.x-dx*t,pos.z-b.z-dz*t)<.65)
   }""",
"""   for(const n of npcs.values()){
     const a=ctx.camera.position,b=people.player.group.position
     const dx=a.x-b.x,dz=a.z-b.z,pos=n.person.group.position
     const t=clamp(((pos.x-b.x)*dx+(pos.z-b.z)*dz)/(dx*dx+dz*dz+.001))
     const perp=Math.hypot(pos.x-b.x-dx*t,pos.z-b.z-dz*t)
     const between=t>.12&&t<1.02&&Math.abs(pos.y-b.y)<1.7&&perp<.55
     n.person.setOpacity(between?.28:1)
     n.person.group.visible=true
   }"""))
print("fixes 1,2,3,5,6,7 applied")
