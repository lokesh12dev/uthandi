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
    await page.route('**/verify-preview', route => route.fulfill({
      contentType: 'text/html',
      body: '<script type="importmap">{"imports":{"three":"/vendor/package/build/three.module.js","three/addons/":"/vendor/package/examples/jsm/"}}</script><body><div id="menu"></div></body>',
    }))
    await page.goto('http://127.0.0.1:8765/verify-preview')
    const out = await page.evaluate(async () => {
      const T = await import('three')
      const { Person } = await import('/src/people.js')
      const { loadCruiser, uniform } = await import('/src/unit07.js')
      const { createPatrol } = await import('/src/patrol.js')
      const { makeWorld } = await import('/src/atlas.js')
      const { registerSite } = await import('/src/gym.js')

      // 1) Isolated studio preview for officer cap, interceptor livery, and Luca physique + strikes
      const s = new T.Scene()
      s.background = new T.Color(0x9cb0c4)
      const cam = new T.PerspectiveCamera(34, 820 / 480, 0.05, 80)
      const renderer = new T.WebGLRenderer({ antialias: true })
      renderer.setSize(820, 480)
      renderer.toneMapping = T.ACESFilmicToneMapping
      renderer.toneMappingExposure = 1.0
      const key = new T.DirectionalLight(0xfff1dc, 2.2)
      key.position.set(4, 6, 5)
      const fill = new T.HemisphereLight(0xf6f9ff, 0x62707d, 1.35)
      s.add(key, fill)
      const floor = new T.Mesh(new T.PlaneGeometry(40, 40), new T.MeshStandardMaterial({ color: 0x5c646d, roughness: 0.9 }))
      floor.rotation.x = -Math.PI / 2
      s.add(floor)
      const snap = (cx, cy, cz, lx, ly, lz) => {
        cam.position.set(cx, cy, cz)
        cam.lookAt(lx, ly, lz)
        renderer.render(s, cam)
        return renderer.domElement.toDataURL('image/jpeg', 0.94)
      }

      const cop = new Person('Inspector Ravi', 'metro/ryan.glb', { height: 1.02 })
      await cop.load()
      uniform(cop)
      s.add(cop.group)
      cop.play('Idle', 0); cop.update(0.15)
      const car = new T.Group()
      const anim = await loadCruiser(car)
      anim(0.2, 0.14, 0.5)
      car.position.set(-3.2, 0, -1.6)
      car.rotation.y = 0.55
      s.add(car)
      const shots = {}
      shots.copCap = snap(0.32, 1.72, 1.05, 0, 1.66, 0)
      shots.copAndCar = snap(-0.5, 1.45, 5.4, -1.5, 1.05, -0.8)
      cop.group.visible = false
      shots.carSide = snap(-3.2 + 3.4, 1.15, -1.6 + 2.8, -3.2, 0.72, -1.6)

      cop.group.visible = false
      car.visible = false
      const luca = new Person('You', 'metro/lucaalt.glb', { height: 1.045, top: 0xe54a24 })
      await luca.load()
      s.add(luca.group)
      luca.play('Idle', 0); luca.update(0.1)
      shots.lucaFront = snap(0.15, 1.48, 2.35, 0, 1.32, 0)
      shots.lucaBack = snap(-0.15, 1.48, -2.35, 0, 1.32, 0)
      luca.group.rotation.y = 0.85
      luca.play('Punch_Left', 0); luca.update(0.38)
      shots.lucaPunch = snap(0.3, 1.32, 3.1, 0, 1.08, 0)
      luca.play('Kick_Right', 0); luca.update(0.55)
      shots.lucaKick = snap(0.3, 1.32, 3.25, 0, 1.02, 0)

      // 2) Simulation test: congested traffic obstacle avoidance, reverse recovery, and indoor boundary
      const world = makeWorld(); registerSite(world)
      const blockerPos = { x: 0, z: -565, r: 2.3 }
      const patrol = createPatrol(new T.Scene(), world, (x, z, r) => Math.hypot(x - blockerPos.x, z - blockerPos.z) < blockerPos.r + r)
      await patrol.ready
      const npcs = new Map()
      const ctx = { uiMode: () => 'play', combat: { down: 0 }, notice() {}, alertNpc() {}, patrolCombat() {} }
      patrol.report(true)
      const driver = { driving: true, car: { x: 0, z: -530 }, walk: { x: 0, z: -530 } }
      patrol.tick(0.05, driver, npcs, ctx)
      const startZ = patrol.vehicle.z
      let avoided = false
      for (let i = 0; i < 260; i++) {
        driver.car.z -= 0.45
        patrol.tick(0.05, driver, npcs, ctx)
        if (Math.hypot(patrol.vehicle.x - blockerPos.x, patrol.vehicle.z - blockerPos.z) > blockerPos.r + 0.5 && patrol.vehicle.z < blockerPos.z - 6) {
          avoided = true
        }
      }
      const endPos = { x: +patrol.vehicle.x.toFixed(1), z: +patrol.vehicle.z.toFixed(1), startZ: +startZ.toFixed(1), avoided }

      // Indoor gym hold boundary: officer must load, deploy outside, and stay <= 25.5m outside the gym lobby
      patrol.reset()
      patrol.report(true)
      const indoorWalk = { driving: false, car: { x: 10, z: -286 }, walk: { x: 30, z: -280 } }
      for (let i = 0; i < 120; i++) {
        await new Promise(r => setTimeout(r, 80))
        patrol.tick(0.05, indoorWalk, npcs, ctx)
        if (npcs.has('patrol07') && i > 40) break
      }
      const officer = npcs.get('patrol07')
      for (let i = 0; i < 60; i++) patrol.tick(0.05, indoorWalk, npcs, ctx)
      const copIndoorOk = !!officer && officer.person.group.position.x <= 25.5
      const copPos = officer ? officer.person.group.position.toArray().map(n => +n.toFixed(2)) : null
      return { shots, endPos, copIndoorOk, copPos, level: patrol.level }
    })
    if (errors.length) console.log('PAGE ERRORS:', errors)
    console.log(JSON.stringify({ endPos: out.endPos, copIndoorOk: out.copIndoorOk, copPos: out.copPos, level: out.level }))
    for (const [k, url] of Object.entries(out.shots)) {
      fs.writeFileSync('work/verify-' + k + '.jpg', Buffer.from(url.split(',')[1], 'base64'))
    }
    if (!out.copIndoorOk) throw new Error('Officer entered indoor gym lobby: ' + JSON.stringify(out.copPos))
  } finally {
    await browser.close()
  }
})().catch(e => { console.error(e); process.exit(1) })
