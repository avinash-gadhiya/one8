import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { STEPS } from '../data/features.js'
import { createContactShadow } from '../lib/contactShadow.js'

const MODEL_URL = '/models/Seam_XVIII_OG.glb'
const MODEL_BYTES = 12_318_412
const HIGHLIGHT = new THREE.Color(0xc9a24a)
const smooth = (t) => t * t * (3 - 2 * t)
const easeOut = (t) => 1 - Math.pow(1 - t, 3)
// intro timeline (seconds after model load)
const INTRO = { walk: 3.4, zoom: 5.0, hold: 7.0, end: 8.6 }
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const matsOf = (o) => (Array.isArray(o.material) ? o.material : [o.material])

/**
 * Sticky full-screen three.js stage.
 * progressRef.current = fractional step index driven by page scroll.
 * onAnchor(x, y, opacity, stepIndex) is called every frame for the callout line.
 */
export default function ShoeViewer({ progressRef, colorway, onAnchor, onProgress, onLoaded, introEnabled = true, onIntroPhase, skipRef, paused = false }) {
  const mountRef = useRef(null)
  const materialsRef = useRef({})
  const cbRef = useRef({})
  cbRef.current = { onAnchor, onProgress, onLoaded, introEnabled, onIntroPhase, skipRef, paused }

  useEffect(() => {
    const mount = mountRef.current
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 0.82
    renderer.shadowMap.enabled = false
    mount.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const pmrem = new THREE.PMREMGenerator(renderer)
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environment = envTex
    scene.environmentIntensity = 0.6 // softer reflections so white leather keeps its detail

    const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 50)
    const BASE_DIST = 0.85

    const key = new THREE.DirectionalLight(0xfff1e0, 1.5)
    key.position.set(0.25, 1.6, 0.45)
    key.castShadow = true
    key.shadow.mapSize.set(2048, 2048)
    Object.assign(key.shadow.camera, { left: -0.4, right: 0.4, top: 0.4, bottom: -0.4, near: 0.1, far: 4 })
    key.shadow.radius = 14
    key.shadow.blurSamples = 20
    key.shadow.bias = -0.0004
    key.shadow.normalBias = 0.02
    scene.add(key)
    scene.add(new THREE.HemisphereLight(0xffffff, 0xc68a4e, 0.25))
    // soft fill that travels with the camera, so the sole / top views are never in the dark
    const fill = new THREE.DirectionalLight(0xffffff, 0.55)
    scene.add(fill)
    scene.add(fill.target)

    // stage = screen shift, pivot = rotation, model centred inside pivot
    const stage = new THREE.Group()
    const pivot = new THREE.Group()
    stage.add(pivot)
    scene.add(stage)

    // real contact shadow rendered from below the floor every frame
    const FLOOR = -0.05 // floor height in stage space
    const shadow = createContactShadow(renderer, { width: 0.56, height: 0.56, resolution: 512, blur: 3, darkness: 1.1, opacity: 0.32, far: 0.1 })
    shadow.group.position.y = FLOOR
    stage.add(shadow.group)
    const restBox = new THREE.Box3()

    let model = null
    const stepMats = [] // per step: Set of materials to highlight
    const highlighted = new Set()
    const anchorWorld = new THREE.Vector3()
    let disposed = false

    new GLTFLoader().load(
      MODEL_URL,
      (gltf) => {
        if (disposed) return
        model = gltf.scene
        const box = new THREE.Box3().setFromObject(model)
        const c = box.getCenter(new THREE.Vector3())
        model.position.set(-c.x, -box.min.y, -c.z)
        model.traverse((o) => {
          if (!o.isMesh) return
          // Model is shown as uploaded. Meshes exported without UVs (the gum tread)
          // can't place a bump map, so it is switched off there to avoid black noise;
          // nothing else about the model is changed.
          if (!o.geometry?.attributes.uv) {
            matsOf(o).forEach((m) => {
              if (m.normalMap) { m.normalMap = null; m.needsUpdate = true }
            })
          }
          o.castShadow = true
          o.receiveShadow = true
          matsOf(o).forEach((m) => {
            // solid, opaque look: glTF transmission makes the gum sole see-through on a transparent canvas
            if ('transmission' in m) m.transmission = 0
            m.transparent = false
            m.opacity = 1
            m.depthWrite = true
            m.needsUpdate = true
            materialsRef.current[m.name] = m
            if (m.emissive && !m.userData.baseEmissive) m.userData.baseEmissive = m.emissive.clone()
          })
        })
        STEPS.forEach((s, i) => {
          const set = new Set()
          ;(s.meshes || []).forEach((n) => model.getObjectByName(n)?.traverse((o) => o.isMesh && matsOf(o).forEach((m) => m.emissive && set.add(m))))
          stepMats[i] = set
        })
        pivot.add(model)

        // Warm up the GPU behind the loader: upload every texture, compile all
        // shaders, and draw a few frames so the first visible frame has no hitch.
        const warmUp = async () => {
          model.traverse((o) => {
            if (!o.isMesh) return
            matsOf(o).forEach((m) => Object.values(m).forEach((v) => v && v.isTexture && renderer.initTexture(v)))
          })
          // async compile only where the GPU supports it (avoids a three.js warning elsewhere)
          if (renderer.extensions.has('KHR_parallel_shader_compile')) {
            await renderer.compileAsync(scene, camera)
          } else {
            renderer.compile(scene, camera)
          }
          for (let i = 0; i < 3; i++) {
            renderer.render(scene, camera)
            await new Promise((r) => requestAnimationFrame(r))
          }
        }
        warmUp()
          .catch((e) => console.warn('GPU warm-up skipped', e))
          .finally(() => {
            if (!disposed) {
              cbRef.current.onProgress?.(100)
              cbRef.current.onLoaded?.()
            }
          })
      },
      (e) => {
        if (disposed) return
        // fall back to the known file size when the server sends no length
        const total = e.total || MODEL_BYTES
        cbRef.current.onProgress?.(Math.min(99, Math.round((e.loaded / total) * 100)))
      },
      (err) => {
        console.error('Model load failed', err)
        // never leave the preloader stuck: let the page continue without the model
        if (!disposed) cbRef.current.onLoaded?.()
      },
    )

    const cur = { yaw: STEPS[0].yaw, pitch: STEPS[0].pitch, zoom: 1.0, shift: 0, spin: 0, orbit: 0, mx: 0, my: 0, tilt: 0 }

    // pointer anywhere on the page (the hero overlay sits above the canvas)
    const pointer = { nx: 0, ny: 0, dragging: false, lastX: 0, lastY: 0, dragDX: 0, dragDY: 0 }
    const onMove = (e) => {
      pointer.nx = (e.clientX / window.innerWidth) * 2 - 1
      pointer.ny = (e.clientY / window.innerHeight) * 2 - 1
      if (pointer.dragging) { pointer.dragDX += e.clientX - pointer.lastX; pointer.dragDY += e.clientY - pointer.lastY; pointer.lastX = e.clientX; pointer.lastY = e.clientY }
    }
    const onDown = (e) => {
      // drag-to-spin only on the home screen and not when pressing a control
      if ((progressRef.current ?? 0) > 0.4 || e.target.closest('button, a, input, nav, header')) return
      pointer.dragging = true
      pointer.lastX = e.clientX
      pointer.lastY = e.clientY
    }
    const onUp = () => { pointer.dragging = false }
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onDown)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    const intro = { state: cbRef.current.introEnabled ? 'pending' : 'done', start: null, phase: null }
    const brandPos = new THREE.Vector3()
    if (intro.state === 'done') cbRef.current.onIntroPhase?.('done')
    const clock = new THREE.Clock()

    const resize = () => {
      const w = mount.clientWidth
      const h = mount.clientHeight
      renderer.setSize(w, h)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    resize()
    window.addEventListener('resize', resize)

    let raf
    const tick = () => {
      raf = requestAnimationFrame(tick)
      // hidden behind the loader/intro: skip drawing so they stay smooth (GPU warm-up already done)
      if (cbRef.current.paused) { clock.getDelta(); return }
      const dt = Math.min(clock.getDelta(), 0.05)
      const t = clock.elapsedTime
      const p = clamp(progressRef.current ?? 0, 0, STEPS.length - 1)
      const i = Math.floor(p)
      const a = STEPS[i]
      const b = STEPS[Math.min(i + 1, STEPS.length - 1)]
      // hold on each step, blend in the middle of the scroll between steps
      const f = smooth(clamp((p - i - 0.25) / 0.5, 0, 1))

      const spinOn = f < 0.5 ? a.spin : b.spin
      cur.spin = spinOn ? cur.spin + dt * 0.5 : cur.spin * Math.pow(0.05, dt)

      // ---- home page: continuous left→right 360° turntable + mouse control ----
      const homeW = 1 - smooth(clamp(p / 0.6, 0, 1)) // 1 on the hero, fades out as you scroll away
      if (homeW > 0.01 && !pointer.dragging) cur.orbit += dt * 0.45 * homeW // auto turn (rad/s)
      if (homeW <= 0.01) {
        // settle on the nearest full turn so leaving the hero never unwinds several spins
        const target = Math.round(cur.orbit / (Math.PI * 2)) * Math.PI * 2
        cur.orbit += (target - cur.orbit) * (1 - Math.pow(0.002, dt))
      }
      // mouse hover tilts/turns a little; drag spins it by hand
      cur.mx += ((pointer.nx || 0) * homeW - cur.mx) * (1 - Math.pow(0.004, dt))
      cur.my += ((pointer.ny || 0) * homeW - cur.my) * (1 - Math.pow(0.004, dt))
      if (pointer.dragDX) { cur.orbit += pointer.dragDX * 0.012; pointer.dragDX = 0 }
      // drag up/down tilts the shoe over (clamped so it never flips); springs back to upright on release
      if (pointer.dragDY) { cur.tilt = clamp(cur.tilt + pointer.dragDY * 0.008, -1.1, 1.1); pointer.dragDY = 0 }
      if (!pointer.dragging) cur.tilt *= Math.pow(0.08, dt)
      cur.tilt *= homeW > 0.01 ? 1 : 0
      const k = 1 - Math.pow(0.0015, dt)
      cur.yaw += (THREE.MathUtils.lerp(a.yaw, b.yaw, f) - cur.yaw) * k
      cur.pitch += (THREE.MathUtils.lerp(a.pitch, b.pitch, f) - cur.pitch) * k
      cur.zoom += (THREE.MathUtils.lerp(a.zoom, b.zoom, f) - cur.zoom) * k
      cur.shift += (THREE.MathUtils.lerp(a.shift, b.shift, f) - cur.shift) * k

      pivot.rotation.set(cur.pitch + cur.my * 0.22 + cur.tilt, cur.yaw + Math.sin(cur.spin) * 0.6 + cur.orbit + cur.mx * 0.55, 0)
      // keep the sole planted on the ground: no bobbing, lift only by what pitch raises the heel/toe
      pivot.position.y = -0.05 + Math.abs(Math.sin(cur.pitch)) * 0.05
      // hide the floor shadow when the shoe is tipped up (top / sole views)

      const narrow = camera.aspect < 0.9
      const dist = BASE_DIST * cur.zoom * (narrow ? 2.3 : 1)
      camera.position.set(0, 0.05, dist)
      fill.position.set(camera.position.x, camera.position.y + 0.1, camera.position.z)
      camera.lookAt(0, -0.022, 0)
      const halfW = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * dist * camera.aspect
      stage.position.x = narrow ? 0 : cur.shift * halfW * 0.9
      stage.position.y = (narrow ? 0.035 : 0) + THREE.MathUtils.lerp(a.y || 0, b.y || 0, f)
      stage.rotation.z = 0

      // ---------- INTRO: walk in left→right, zoom to brand print, pull back ----------
      if (model && intro.state !== 'done') {
        if (intro.start === null) intro.start = t
        if (cbRef.current.skipRef?.current) intro.start = t - INTRO.end
        const it = t - intro.start
        const restX = stage.position.x
        const restY = stage.position.y
        const restCam = camera.position.clone()
        const restLook = new THREE.Vector3(0, -0.022, 0)

        // 1) walk: heel-toe rocking gait while travelling across the screen
        const w = clamp(it / INTRO.walk, 0, 1)
        const startX = -halfW * 1.5
        const wx = THREE.MathUtils.lerp(startX, restX, easeOut(w))
        const gait = Math.sin(it * Math.PI * 2 * 1.4) * (1 - easeOut(w)) // fades out as it arrives
        const rock = gait * 0.16
        stage.position.x = wx
        stage.rotation.z = -rock // toe-down / heel-down rocking
        stage.position.y = restY + Math.abs(Math.sin(rock)) * 0.14 + Math.max(0, gait) * 0.012
        pivot.rotation.set(0.06, -0.05, 0)

        // 2) zoom to brand print, 3) hold, 4) pull back to hero pose
        let z = 0
        if (it > INTRO.walk) z = smooth(clamp((it - INTRO.walk) / (INTRO.zoom - INTRO.walk), 0, 1))
        if (it > INTRO.hold) z = 1 - smooth(clamp((it - INTRO.hold) / (INTRO.end - INTRO.hold), 0, 1))
        const back = it > INTRO.hold ? 1 - z : 0
        if (z > 0 || back > 0) {
          const yawZ = THREE.MathUtils.lerp(-0.05, 1.35, z)
          const pitchZ = THREE.MathUtils.lerp(0.06, 0.75, z)
          if (back > 0) {
            pivot.rotation.set(THREE.MathUtils.lerp(pitchZ, cur.pitch, back), THREE.MathUtils.lerp(yawZ, cur.yaw, back), 0)
          } else {
            pivot.rotation.set(pitchZ, yawZ, 0)
          }
          pivot.position.y = -0.05 + Math.abs(Math.sin(pivot.rotation.x)) * 0.05
        }
        scene.updateMatrixWorld(true)
        const print = model.getObjectByName('Tongue_Print')
        if (print && z > 0) {
          print.getWorldPosition(brandPos)
          const camTo = brandPos.clone().add(new THREE.Vector3(0, 0.07, 0.16))
          camera.position.lerpVectors(restCam, camTo, z)
          camera.lookAt(restLook.lerp(brandPos, z))
        }

        const phase = it < INTRO.walk ? 'walk' : it < INTRO.zoom ? 'zoom' : it < INTRO.hold ? 'brand' : it < INTRO.end ? 'settle' : 'done'
        if (phase !== intro.phase) {
          intro.phase = phase
          cbRef.current.onIntroPhase?.(phase)
        }
        if (phase === 'done') intro.state = 'done'
      }

      // nearest feature: highlight + callout anchor
      const near = Math.round(p)
      const step = STEPS[near]
      const vis = clamp(1 - (Math.abs(p - near) - 0.12) / 0.2, 0, 1)
      const pulse = 0.5 + 0.5 * Math.sin(t * 3)
      const wanted = stepMats[near] || new Set()
      highlighted.forEach((m) => {
        if (!wanted.has(m)) {
          m.emissive.copy(m.userData.baseEmissive)
          highlighted.delete(m)
        }
      })
      wanted.forEach((m) => {
        highlighted.add(m)
        m.emissive.copy(m.userData.baseEmissive).lerp(HIGHLIGHT, 0.14 * pulse * vis)
      })

      if (model && step.anchor) {
        anchorWorld.set(step.anchor[0], step.anchor[1], step.anchor[2])
        model.localToWorld(anchorWorld)
        anchorWorld.project(camera)
        const x = (anchorWorld.x * 0.5 + 0.5) * mount.clientWidth
        const y = (-anchorWorld.y * 0.5 + 0.5) * mount.clientHeight
        cbRef.current.onAnchor?.(x, y, vis, near)
      } else {
        cbRef.current.onAnchor?.(0, 0, 0, near)
      }

      if (model) {
        // physics: whatever the rotation, the lowest point of the shoe touches the floor (never sinks through it)
        stage.updateMatrixWorld(true)
        restBox.setFromObject(model)
        const floorWorld = stage.position.y + FLOOR
        pivot.position.y += floorWorld - restBox.min.y
        // keep the framing: when the shoe stands taller (tipped up), lower shoe + floor together
        // so its centre stays where an upright shoe's centre would be (≈5.5 cm above the floor)
        const centre = (restBox.min.y + restBox.max.y) / 2 + (floorWorld - restBox.min.y)
        const excess = centre - (floorWorld + 0.055)
        if (excess > 0) stage.position.y -= excess
        stage.updateMatrixWorld(true)
        shadow.update(scene)
      }

      renderer.render(scene, camera)
    }
    tick()

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      scene.traverse((o) => {
        if (!o.isMesh) return
        o.geometry?.dispose()
        matsOf(o).forEach((m) => {
          Object.values(m).forEach((v) => v && v.isTexture && v.dispose())
          m.dispose()
        })
      })
      shadow.dispose()
      envTex.dispose()
      pmrem.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement)
      materialsRef.current = {}
    }
  }, [progressRef])

  // colorway tint (waits for model)
  useEffect(() => {
    const apply = () => {
      const m = materialsRef.current
      if (!m.Leather_White) return false
      const set = (name, hex) => m[name] && m[name].color.set(hex)
      set('Leather_White', colorway.upper)
      set('Gum_Rubber', colorway.gum)
      set('Gum_Tread', colorway.gum)
      set('Stitch_Green', colorway.stitch)
      return true
    }
    if (apply()) return undefined
    const id = setInterval(() => apply() && clearInterval(id), 200)
    return () => clearInterval(id)
  }, [colorway])

  return <div ref={mountRef} className="absolute inset-0" aria-label="3D model of the Seam XVIII OG sneaker" />
}
