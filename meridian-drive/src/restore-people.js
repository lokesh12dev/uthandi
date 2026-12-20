// Revive only fallen actors. The relay, loadout and pursuit belong to other systems.
export function installRestore(ctx, world, npcs, home, clearDebris) {
  const button = document.createElement('button')
  button.type = 'button'
  button.id = 'restorePeople'
  button.hidden = true
  button.title = 'Restore People · Backspace'
  button.setAttribute('aria-label', 'Restore People')
  button.setAttribute('aria-keyshortcuts', 'Backspace')
  button.innerHTML = '<svg aria-hidden="true" width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 4v6h6M4 10a8.2 8.2 0 1 1 1.6 7.3"/></svg>'
  document.body.append(button)

  function available() {
    return ['play','pause'].includes(ctx.uiMode()) && !ctx.combat.down &&
      !(ctx.combat.bout && !ctx.combat.bout.result) && !ctx.powers?.wheelVisible
  }

  function restore() {
    if (!available()) return
    let count = 0
    for (const n of npcs.values()) {
      if (!n.dead) continue
      const p = n.person, spawn = home.get(n), pos = p.group.position
      p.mixer.stopAllAction()
      p.current = null
      p.clearPose()
      // Staff resume their routines at home. Pedestrians retain their route segment.
      if (!n.isCrowd && spawn) {
        pos.copy(spawn.position)
        p.yaw = spawn.yaw
      } else {
        pos.y = world.floor(pos.x, pos.z)
      }
      p.group.rotation.set(0,p.yaw,0)
      p.setOpacity?.(1)
      Object.assign(n, {
        dead:false, hp:100, landing:null, fall:false, corpseY:null, panic:0, startle:0,
        stun:0, fight:null, mood:n.persona?.mood || 'calm', state:n.isCrowd?'routine':'idle',
        goal:null, path:null, station:null, spotFor:null, seq:0, waitT:0, timer:1
      })
      if (n.isPolice) Object.assign(n,{reinforceQueued:false,aimT:0,burst:0})
      p.current?.stopFading().setEffectiveWeight(1)
      p.mixer.update(0)
      count++
    }
    // Streaming stores health independently when a pedestrian leaves the active area.
    for (const r of ctx.crowd.residents) {
      if (!r.live && r.hp <= 0) {
        r.hp = 100
        r.dwellLeft = 0
        count++
      }
    }
    clearDebris()
    ctx.notice(count ? 'Restored '+count+(count===1?' person':' people') : 'Everyone is already up')
  }

  for (const type of ['pointerdown','mousedown','touchstart']) {
    button.addEventListener(type,e=>e.stopPropagation())
  }
  button.addEventListener('click',e=>{e.stopPropagation();restore();button.blur()})
  window.addEventListener('keydown',e=>{
    if (e.code!=='Backspace'||e.metaKey||e.altKey||e.ctrlKey||!available()||
        e.target.isContentEditable||e.target.closest?.('input,textarea,select')) return
    e.preventDefault()
    if (!e.repeat) restore()
  })
  return () => {
    const hidden = !available()
    if (button.hidden!==hidden) button.hidden=hidden
  }
}
