import { spot, clamp, PI } from './atlas.js'

// GTA-VI-inspired rotating circular radar minimap (top-left HUD)
// Renders roads, campus landmarks (Gym, Café, Fit Mart), parked BMW, live crowd dots,
// flashing red hostile blips, pulsing objective marker, curved HP/Stamina arcs, and N compass pip.
export function createRadar(api) {
  const { game: g, world: W } = api
  const wrap = document.createElement('div')
  wrap.id = 'gtaRadar'
  wrap.hidden = true
  wrap.innerHTML =
    '<div class="radarRing">' +
    '<canvas width="264" height="264"></canvas>' +
    '<span class="radarN">N</span>' +
    '<span class="radarAim"></span>' +
    '</div>' +
    '<div class="radarPlace"><i class="dot"></i><span>UTHANDI · ECR</span></div>'
  document.body.append(wrap)

  const canvas = wrap.querySelector('canvas')
  const ctx = canvas.getContext('2d')
  const nBadge = wrap.querySelector('.radarN')
  const placeText = wrap.querySelector('.radarPlace span')
  const aimPip = wrap.querySelector('.radarAim')

  const size = 264
  const R = size * 0.5
  const bgGrad = ctx.createRadialGradient(R, R, 8, R, R, R)
  bgGrad.addColorStop(0, '#122029')
  bgGrad.addColorStop(1, '#091117')
  const coneGrad = ctx.createRadialGradient(0, 0, 4, 0, -24, 54)
  coneGrad.addColorStop(0, 'rgba(255,255,255,0.22)')
  coneGrad.addColorStop(1, 'rgba(255,255,255,0)')
  let lastT = -1, lastHeat

  // Landmark footprints for instant spatial clarity
  const LANDMARKS = [
    { name: 'GYM', x: 39, z: -280, w: 28, d: 16, col: '#f7d117', fill: 'rgba(247,209,23,0.34)', dot: '#ffda44' },
    { name: 'CAFÉ', x: 39, z: -306, w: 15, d: 11, col: '#ffae52', fill: 'rgba(255,174,82,0.34)', dot: '#ffba66' },
    { name: 'MART', x: 39, z: -254, w: 15, d: 11, col: '#1ee6ff', fill: 'rgba(30,230,255,0.30)', dot: '#1ee6ff' },
  ]

  const touch=matchMedia('(pointer:coarse)').matches
  function update(dt, now, visible) {
    wrap.hidden = !visible
    if (!visible) return
    const heat=api.traffic?.patrol?.heatState
    if(heat===lastHeat&&now>=lastT&&now-lastT<(touch&&!g.driving?1/12:1/24))return
    lastHeat=heat;lastT=now

    const me = g.driving ? g.car : g.walk
    const px = me.x, pz = me.z
    const yaw = g.driving ? (g.car.yaw || 0) : (g.walk.yaw || 0)
    const range = g.driving ? 115 : 68 // zoom out cleanly while driving!
    const scale = (R - 14) / range

    // Rotate N compass marker around rim (world North = -Z)
    const nAng = -yaw - PI * 0.5
    const nR = R - 11
    nBadge.style.left = (50 + Math.cos(nAng) * (nR / R) * 50) + '%'
    nBadge.style.top = (50 + Math.sin(nAng) * (nR / R) * 50) + '%'

    ctx.clearRect(0, 0, size, size)
    ctx.save()
    // Clip to crisp circular viewport
    ctx.beginPath()
    ctx.arc(R, R, R - 12, 0, PI * 2)
    ctx.clip()

    // Deep slate oceanic radar background
    ctx.fillStyle = bgGrad
    ctx.fillRect(0, 0, size, size)

    // Subtle concentric range grid rings
    ctx.strokeStyle = 'rgba(130,200,215,0.11)'
    ctx.lineWidth = 1.2
    for (const frac of [0.35, 0.68]) {
      ctx.beginPath()
      ctx.arc(R, R, (R - 14) * frac, 0, PI * 2)
      ctx.stroke()
    }

    // Rotate world space so player forward points straight UP
    ctx.translate(R, R)
    ctx.rotate(yaw)

    // Helper: world -> rotated local pixel coords
    const wx = x => (x - px) * scale
    const wz = z => (z - pz) * scale

    // Roads
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    for (const { pts, kind } of W.roads || []) {
      ctx.beginPath()
      let started = false
      for (const [x, z] of pts) {
        if (Math.abs(x - px) > range * 2.5 && Math.abs(z - pz) > range * 2.5) continue
        const X = wx(x), Z = wz(z)
        if (!started) { ctx.moveTo(X, Z); started = true }
        else ctx.lineTo(X, Z)
      }
      if (!started) continue
      ctx.strokeStyle = kind === 'main' ? '#3d515e' : '#2b3942'
      ctx.lineWidth = Math.max(4, (kind === 'main' ? 14 : 8) * scale)
      ctx.stroke()
      if (kind === 'main') {
        ctx.strokeStyle = 'rgba(255,244,200,0.22)'
        ctx.setLineDash([7, 7])
        ctx.lineWidth = 1.4
        ctx.stroke()
        ctx.setLineDash([])
      }
    }

    // Generic buildings
    ctx.fillStyle = 'rgba(84,104,116,0.52)'
    for (const b of W.buildings || []) {
      if (Math.abs(b.x - px) > range + b.w || Math.abs(b.z - pz) > range + b.d) continue
      ctx.save()
      ctx.translate(wx(b.x), wz(b.z))
      ctx.rotate(-b.yaw)
      ctx.fillRect(-b.w * 0.5 * scale, -b.d * 0.5 * scale, b.w * scale, b.d * scale)
      ctx.restore()
    }

    // Prominent 3-Building Campus Footprints + subtle glow borders
    for (const l of LANDMARKS) {
      const X = wx(l.x), Z = wz(l.z)
      const rw = l.w * scale, rd = l.d * scale
      ctx.fillStyle = l.fill
      ctx.strokeStyle = l.col
      ctx.lineWidth = 2.2
      ctx.fillRect(X - rw * 0.5, Z - rd * 0.5, rw, rd)
      ctx.strokeRect(X - rw * 0.5, Z - rd * 0.5, rw, rd)
    }

    const patrol=api.traffic?.patrol
    for(const unit of patrol?.units||[]){
      if(unit.hp===0)continue
      ctx.save();ctx.translate(wx(unit.x),wz(unit.z));ctx.rotate(-unit.yaw)
      ctx.fillStyle=patrol.heatState!=='spotted'?'#ffc951':Math.sin(now*17)>0?'#ff4659':'#468dff'
      ctx.strokeStyle='#fff';ctx.lineWidth=1.5
      ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(7,7);ctx.lineTo(0,4);ctx.lineTo(-7,7);ctx.closePath()
      ctx.fill();ctx.stroke();ctx.restore()
    }
    // Live NPC crowd dots (neutral white / gym mint / fighting flashing crimson!)
    const npcs = api.gym?.npcs
    if (npcs) {
      for (const n of npcs.values()) {
        if (n.dead || !n.person?.group?.visible) continue
        const pos = n.person.group.position
        const d = Math.hypot(pos.x - px, pos.z - pz)
        if (d > range * 1.05) continue
        const X = wx(pos.x), Z = wz(pos.z)
        if (n.fight) {
          const pulse = 0.5 + 0.5 * Math.sin(now * 14)
          ctx.fillStyle = pulse > 0.45 ? '#ff2f3f' : '#ff9944'
          ctx.beginPath()
          ctx.arc(X, Z, 5.2 + pulse * 1.6, 0, PI * 2)
          ctx.fill()
        } else if (n.isCrowd) {
          ctx.fillStyle = 'rgba(235,244,248,0.82)'
          ctx.beginPath()
          ctx.arc(X, Z, 2.7, 0, PI * 2)
          ctx.fill()
        } else {
          ctx.fillStyle = '#58e3c4'
          ctx.beginPath()
          ctx.arc(X, Z, 3.6, 0, PI * 2)
          ctx.fill()
        }
      }
    }

    // Parked BMW blip (electric ice blue diamond)
    if (!g.driving && g.car) {
      const cx = wx(g.car.x), cz = wz(g.car.z)
      if (Math.hypot(cx, cz) < R - 16) {
        ctx.save()
        ctx.translate(cx, cz)
        ctx.rotate(PI * 0.25)
        ctx.fillStyle = '#48c8ff'
        ctx.strokeStyle = '#07131a'
        ctx.lineWidth = 1.5
        ctx.fillRect(-4.5, -4.5, 9, 9)
        ctx.strokeRect(-4.5, -4.5, 9, 9)
        ctx.restore()
      }
    }

    // Landmark center beacons (un-rotated text dots inside!)
    for (const l of LANDMARKS) {
      const X = wx(l.x), Z = wz(l.z)
      ctx.fillStyle = l.dot
      ctx.beginPath()
      ctx.arc(X, Z, 4.2, 0, PI * 2)
      ctx.fill()
    }

    // Active objective target beacon + route vector line (to Gym / Reception / active target)
    const obj = api.gym?.story?.getGoal?.() || { x: 28.5, z: -276.1, label: 'Gym' }
    const ox = wx(obj.x), oz = wz(obj.z)
    const od = Math.hypot(ox, oz)
    if (od > 6) {
      const clampD = Math.min(od, R - 20)
      const ux = ox / od, uz = oz / od
      // Subtle cyan/gold route guide line
      ctx.strokeStyle = 'rgba(255,212,68,0.45)'
      ctx.lineWidth = 2.4
      ctx.setLineDash([5, 5])
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(ux * clampD, uz * clampD)
      ctx.stroke()
      ctx.setLineDash([])
      // Pulsing target ring
      const pulse = 0.5 + 0.5 * Math.sin(now * 6)
      ctx.fillStyle = '#ffda44'
      ctx.strokeStyle = 'rgba(255,218,68,' + (0.35 + pulse * 0.55) + ')'
      ctx.lineWidth = 3 + pulse * 3
      ctx.beginPath()
      ctx.arc(ux * clampD, uz * clampD, 5.2, 0, PI * 2)
      ctx.fill()
      ctx.stroke()
    }

    // Player directional FOV cone + white chevron at exact center
    ctx.restore()
    ctx.save()
    ctx.translate(R, R)
    ctx.fillStyle = coneGrad
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.arc(0, 0, 56, -PI * 0.72, -PI * 0.28)
    ctx.closePath()
    ctx.fill()

    // Crisp player pointer triangle
    ctx.fillStyle = '#ffffff'
    ctx.strokeStyle = '#071217'
    ctx.lineWidth = 2.2
    ctx.beginPath()
    ctx.moveTo(0, -10)
    ctx.lineTo(7.5, 8)
    ctx.lineTo(0, 4)
    ctx.lineTo(-7.5, 8)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.restore()

    // Outer sleek bezel + GTA-VI curved bottom HP & Stamina/Armor arcs!
    const hp = clamp((api.gym?.combat?.hp ?? 100) / (api.gym?.combat?.max ?? 100), 0, 1)
    const nitro = g.driving ? clamp(g.car.nitro ?? 0, 0, 1) : 1
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'
    ctx.lineWidth = 3.5
    ctx.beginPath()
    ctx.arc(R, R, R - 11.5, 0, PI * 2)
    ctx.stroke()

    // Left bottom arc: Health (emerald -> amber -> crimson)
    ctx.strokeStyle = 'rgba(0,0,0,0.55)'
    ctx.lineWidth = 7.5
    ctx.beginPath()
    ctx.arc(R, R, R - 5.5, PI * 0.54, PI * 0.96)
    ctx.stroke()
    ctx.strokeStyle = hp > 0.5 ? '#2ee88a' : hp > 0.25 ? '#ffc43d' : '#ff3847'
    ctx.lineWidth = 5.5
    ctx.beginPath()
    ctx.arc(R, R, R - 5.5, PI * 0.96 - (PI * 0.42) * hp, PI * 0.96)
    ctx.stroke()

    // Right bottom arc: Armor / Stamina / Nitro (electric cyan)
    ctx.strokeStyle = 'rgba(0,0,0,0.55)'
    ctx.lineWidth = 7.5
    ctx.beginPath()
    ctx.arc(R, R, R - 5.5, PI * 0.04, PI * 0.46)
    ctx.stroke()
    ctx.strokeStyle = '#1ee6ff'
    ctx.lineWidth = 5.5
    ctx.beginPath()
    ctx.arc(R, R, R - 5.5, PI * 0.04, PI * 0.04 + (PI * 0.42) * nitro)
    ctx.stroke()

    // District name pill underneath radar
    const label = Math.hypot(px - 39, pz + 306) < 10 ? 'COASTAL CAFÉ · ECR'
      : Math.hypot(px - 39, pz + 254) < 10 ? 'FIT MART · ECR'
      : Math.hypot(px - 39, pz + 280) < 16 ? 'BODY MECHANICS · GYM'
      : (spot(px, pz) || 'UTHANDI · ECR').toUpperCase()
    if (placeText.textContent !== label) placeText.textContent = label

    // Slight combat threat flash around bezel when any NPC is attacking!
    const fighting = api.gym?.combat?.attackers > 0
    wrap.classList.toggle('alert', fighting)
    wrap.classList.toggle('wanted', api.traffic?.patrol?.heatState==='spotted')
    aimPip.hidden = true
  }

  return { update, el: wrap }
}
