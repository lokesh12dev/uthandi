const { chromium } = require('playwright')
const fs = require('fs')

;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    headless: false,
    args: ['--ignore-gpu-blocklist'],
  })
  try {
    const page = await browser.newPage({ viewport: { width: 820, height: 480 } })
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    await page.route('**/v3-verify', route => route.fulfill({
      contentType: 'text/html',
      body: '<script type="importmap">{"imports":{"three":"/vendor/package/build/three.module.js","three/addons/":"/vendor/package/examples/jsm/"}}</script><body><div id="menu"></div></body>',
    }))
    await page.goto('http://127.0.0.1:8765/v3-verify', { waitUntil: 'domcontentloaded' })
    const res = await page.evaluate(async () => {
      const T = await import('three')
      const { Person } = await import('/src/people.js')
      const { loadout } = await import('/src/props.js')
      const { createPatrol } = await import('/src/patrol.js')
      const { createStreetCrowd } = await import('/src/crowd.js')
      const { makeWorld } = await import('/src/atlas.js')
      const { registerSite } = await import('/src/gym.js')

      const s = new T.Scene()
      s.background = new T.Color(0x8899ab)
      const cam = new T.PerspectiveCamera(48, 820 / 480, 0.04, 80)
      const r = new T.WebGLRenderer({ antialias: true })
      r.setSize(820, 480)
      r.toneMapping = T.ACESFilmicToneMapping
      const key = new T.DirectionalLight(0xfff1dc, 2.3); key.position.set(3, 5, 4)
      s.add(key, new T.HemisphereLight(0xf6f9ff, 0x5c6875, 1.4))
      const fl = new T.Mesh(new T.PlaneGeometry(30, 30), new T.MeshStandardMaterial({ color: 0x4c545d, roughness: 0.9 }))
      fl.rotation.x = -Math.PI / 2; s.add(fl)
      const snap = (cx, cy, cz, lx, ly, lz) => {
        cam.position.set(cx, cy, cz); cam.lookAt(lx, ly, lz); r.render(s, cam)
        return r.domElement.toDataURL('image/jpeg', 0.93)
      }

      const shots = {}
      const luca = new Person('You', 'metro/lucaalt.glb', { height: 1.045, top: 0xe54a24 })
      await luca.load(); s.add(luca.group)
      luca.group.rotation.y = Math.PI / 2
      for (let i = 0; i < 4; i++) {
        luca.mixer.stopAllAction(); luca.current = null
        luca.play('Run', 0); luca.update(i * 0.18)
        shots['sprint' + i] = snap(0, 1.2, 3.6, 0, 0.98, 0)
      }

      const kit = loadout(s)
      await kit.ready
      // First-person weapon shots (pistol hip, pistol ADS, ak47, smg, carbine, shotgun, bat)
      luca.group.visible = false
      cam.position.set(0, 1.6, 0); cam.lookAt(0, 1.6, -5)
      kit.root.visible = true
      for (const [label, slot, fire, recoil] of [
        ['fp_pistol', 1, false, 0],
        ['fp_pistol_fire', 1, true, 0.85],
        ['fp_ak47', 6, false, 0],
        ['fp_ak47_fire', 6, true, 0.75],
        ['fp_smg', 7, false, 0],
        ['fp_carbine', 8, false, 0],
        ['fp_shotgun', 9, false, 0],
        ['fp_bat', 2, false, 0],
      ]) {
        kit.update(slot, true, false, recoil, fire, false)
        const offset = slot >= 6 ? [0.148, -0.195, -0.455] : [0.167, -0.175, -0.395]
        kit.root.position.set(cam.position.x + offset[0], cam.position.y + offset[1], cam.position.z + offset[2])
        kit.root.quaternion.copy(cam.quaternion)
        if (slot !== 2) kit.root.rotateY(slot >= 6 ? 0.07 : 0.09)
        else { kit.root.rotateZ(-0.32); kit.root.rotateX(-0.98) }
        r.render(s, cam)
        shots[label] = r.domElement.toDataURL('image/jpeg', 0.93)
      }

      // Third-person aim poses with real weapon attached to right hand
      luca.group.visible = true
      luca.group.position.set(0, 0, 0); luca.group.rotation.y = 0.78
      for (const [label, clip, slot] of [['tp_pistol', 'Idle_Gun_Pointing', 1], ['tp_rifle', 'Idle_Rifle_Aim', 6]]) {
        luca.mixer.stopAllAction(); luca.current = null
        luca.play(clip, 0); luca.update(0.25)
        kit.update(slot, false, false, 0, false, false)
        luca.boneWorld('Wrist.R', kit.root.position)
        kit.root.rotation.set(0, 0.78 + Math.PI, 0)
        shots[label] = snap(0.6, 1.38, 2.75, 0, 1.18, 0)
      }

      // Multi-unit police & officer-down replacement simulation check
      const world = makeWorld(); registerSite(world)
      const npcs = new Map()
      const patrol = createPatrol(new T.Scene(), world)
      await patrol.ready
      const ctx = { uiMode: () => 'play', combat: { down: 0 }, notice() {}, alertNpc() {}, patrolCombat() {} }
      const game = { driving: false, car: { x: 10, z: -286 }, walk: { x: 14, z: -280 } }
      patrol.report(true)
      patrol.report(true) // Escalate to level 3 -> 2 cruisers & up to 4 officers!
      for (let i = 0; i < 60; i++) {
        await new Promise(rr => setTimeout(rr, 40))
        patrol.tick(0.05, game, npcs, ctx)
      }
      const beforeNames = patrol.activeOfficers.map(o => o.person.name)
      const cruisers = patrol.units.length
      // Kill the first officer and confirm replacement spawns after ~5s!
      const victim = patrol.activeOfficers[0]
      victim.dead = true; victim.hp = 0
      for (let i = 0; i < 120; i++) patrol.tick(0.05, game, npcs, ctx)
      const afterNames = patrol.activeOfficers.map(o => o.person.name)
      const replaced = afterNames.length >= beforeNames.length && !afterNames.includes(victim.person.name)

      // Crowd routines & waypoints check
      const crowd = createStreetCrowd(new T.Scene(), world, new Map(), { activeCount: 24 })
      const sampleRes = crowd.residents.slice(0, 6).map(r => ({
        role: r.persona.role, mood: r.persona.mood, temper: r.persona.temper, wps: r.waypoints.length
      }))

      return {
        shots,
        police: { level: patrol.level, cruisers, beforeCount: beforeNames.length, afterCount: afterNames.length, replaced, beforeNames, afterNames },
        crowd: sampleRes,
      }
    })
    if (errors.length) console.log('PAGE ERRORS:', errors)
    console.log(JSON.stringify({ police: res.police, crowd: res.crowd }))
    for (const [k, url] of Object.entries(res.shots)) {
      fs.writeFileSync('work/v3-' + k + '.jpg', Buffer.from(url.split(',')[1], 'base64'))
    }
    if (!res.police.replaced) throw new Error('Officer replacement failed: ' + JSON.stringify(res.police))
  } finally {
    await browser.close()
  }
})().catch(e => { console.error(e); process.exit(1) })
