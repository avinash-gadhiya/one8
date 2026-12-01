import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { STEPS } from '../data/features.js'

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
export default function ShoeViewer({ progressRef, colorway, onAnchor, onProgress, onLoaded, introEnabled = true, onIntroPhase, skipRef }) {
  const mountRef = useRef(null)
  const materialsRef = useRef({})
  const cbRef = useRef({})
  cbRef.current = { onAnchor, onProgress, onLoaded, introEnabled, onIntroPhase, skipRef }

  useEffect(() => {
    const mount = mountRef.current
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 0.82
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    mount.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const pmrem = new THREE.PMREMGenerator(renderer)
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environment = envTex
    scene.environmentIntensity = 0.6 // softer reflections so white leather keeps its detail

    const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 50)
    const BASE_DIST = 0.85

    const key = new THREE.DirectionalLight(0xfff1e0, 1.5)
    key.position.set(0.6, 1.2, 0.8)
    key.castShadow = true
    key.shadow.mapSize.set(2048, 2048)
    Object.assign(key.shadow.camera, { left: -0.4, right: 0.4, top: 0.4, bottom: -0.4, near: 0.1, far: 4 })
    key.shadow.radius = 8
    scene.add(key)
    scene.add(new THREE.HemisphereLight(0xffffff, 0xc68a4e, 0.25))

    // stage = screen shift, pivot = rotation, model centred inside pivot
    const stage = new THREE.Group()
    const pivot = new THREE.Group()
    stage.add(pivot)
    scene.add(stage)

    const ground = new THREE.Mesh(new THREE.CircleGeometry(0.4, 64), new THREE.ShadowMaterial({ opacity: 0.18 }))
    ground.rotation.x = -Math.PI / 2
    ground.position.y = -0.05
    ground.receiveShadow = true
    stage.add(ground)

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

    const cur = { yaw: STEPS[0].yaw, pitch: STEPS[0].pitch, zoom: 1.0, shift: 0, spin: 0 }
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
      const k = 1 - Math.pow(0.0015, dt)
      cur.yaw += (THREE.MathUtils.lerp(a.yaw, b.yaw, f) - cur.yaw) * k
      cur.pitch += (THREE.MathUtils.lerp(a.pitch, b.pitch, f) - cur.pitch) * k
      cur.zoom += (THREE.MathUtils.lerp(a.zoom, b.zoom, f) - cur.zoom) * k
      cur.shift += (THREE.MathUtils.lerp(a.shift, b.shift, f) - cur.shift) * k

      pivot.rotation.set(cur.pitch, cur.yaw + Math.sin(cur.spin) * 0.6, 0)
      // keep the sole planted on the ground: no bobbing, lift only by what pitch raises the heel/toe
      pivot.position.y = -0.05 + Math.abs(Math.sin(cur.pitch)) * 0.05

      const narrow = camera.aspect < 0.9
      const dist = BASE_DIST * cur.zoom * (narrow ? 1.7 : 1)
      camera.position.set(0, 0.05, dist)
      camera.lookAt(0, -0.022, 0)
      const halfW = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * dist * camera.aspect
      stage.position.x = narrow ? 0 : cur.shift * halfW * 0.9
      stage.position.y = narrow ? 0.035 : 0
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

      renderer.render(scene, camera)
    }
    tick()

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      scene.traverse((o) => {
        if (!o.isMesh) return
        o.geometry?.dispose()
        matsOf(o).forEach((m) => {
          Object.values(m).forEach((v) => v && v.isTexture && v.dispose())
          m.dispose()
        })
      })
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
