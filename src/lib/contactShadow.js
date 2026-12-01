import * as THREE from 'three'
import { HorizontalBlurShader } from 'three/examples/jsm/shaders/HorizontalBlurShader.js'
import { VerticalBlurShader } from 'three/examples/jsm/shaders/VerticalBlurShader.js'

/**
 * Real-time contact shadow (port of three.js example `webgl_shadow_contact`,
 * the same technique as drei's <ContactShadows/>).
 *
 * An orthographic camera sits on the floor looking UP and renders the scene with
 * a depth material: pixels are darker the closer the geometry is to the floor.
 * The result is blurred twice and drawn on a floor plane, so the shadow always
 * matches the object's real silhouette, angle and height — at any rotation.
 */
export function createContactShadow(renderer, { width = 0.6, height = 0.6, resolution = 512, blur = 2.6, darkness = 1.25, opacity = 0.62, far = 0.16 } = {}) {
  const group = new THREE.Group()

  const rt = new THREE.WebGLRenderTarget(resolution, resolution)
  rt.texture.generateMipmaps = false
  const rtBlur = new THREE.WebGLRenderTarget(resolution, resolution)
  rtBlur.texture.generateMipmaps = false

  // floor plane that shows the shadow texture
  const planeGeo = new THREE.PlaneGeometry(width, height).rotateX(Math.PI / 2)
  const planeMat = new THREE.MeshBasicMaterial({ map: rt.texture, opacity, transparent: true, depthWrite: false })
  const plane = new THREE.Mesh(planeGeo, planeMat)
  plane.renderOrder = 1
  plane.scale.y = -1 // the texture is rendered from below, flip it
  group.add(plane)

  // helper plane used for the blur passes
  const blurPlane = new THREE.Mesh(planeGeo)
  blurPlane.visible = false
  group.add(blurPlane)

  // camera on the floor looking up
  const cam = new THREE.OrthographicCamera(-width / 2, width / 2, height / 2, -height / 2, 0, far)
  cam.rotation.x = Math.PI / 2
  group.add(cam)

  // depth material: black, alpha by closeness to the floor
  const depthMat = new THREE.MeshDepthMaterial()
  depthMat.userData.darkness = { value: darkness }
  depthMat.onBeforeCompile = (shader) => {
    shader.uniforms.darkness = depthMat.userData.darkness
    shader.fragmentShader = /* glsl */ `
      uniform float darkness;
      ${shader.fragmentShader.replace(
        'gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );',
        'gl_FragColor = vec4( vec3( 0.0 ), ( 1.0 - fragCoordZ ) * darkness );',
      )}
    `
  }
  depthMat.depthTest = false
  depthMat.depthWrite = false

  const hBlur = new THREE.ShaderMaterial(HorizontalBlurShader)
  hBlur.depthTest = false
  const vBlur = new THREE.ShaderMaterial(VerticalBlurShader)
  vBlur.depthTest = false

  const blurPass = (amount) => {
    blurPlane.visible = true
    blurPlane.material = hBlur
    hBlur.uniforms.tDiffuse.value = rt.texture
    hBlur.uniforms.h.value = amount / 256
    renderer.setRenderTarget(rtBlur)
    renderer.render(blurPlane, cam)

    blurPlane.material = vBlur
    vBlur.uniforms.tDiffuse.value = rtBlur.texture
    vBlur.uniforms.v.value = amount / 256
    renderer.setRenderTarget(rt)
    renderer.render(blurPlane, cam)
    blurPlane.visible = false
  }

  /** Render the shadow for `scene` (call once per frame before the main render). */
  const update = (scene, hide = []) => {
    const prevBg = scene.background
    const prevOverride = scene.overrideMaterial
    const prevClear = renderer.getClearAlpha()
    plane.visible = false
    hide.forEach((o) => (o.visible = false))
    scene.background = null
    scene.overrideMaterial = depthMat
    renderer.setClearAlpha(0)

    renderer.setRenderTarget(rt)
    renderer.clear()
    renderer.render(scene, cam)

    scene.overrideMaterial = prevOverride
    blurPass(blur)
    blurPass(blur * 0.4) // second, finer pass removes banding

    renderer.setRenderTarget(null)
    renderer.setClearAlpha(prevClear)
    scene.background = prevBg
    hide.forEach((o) => (o.visible = true))
    plane.visible = true
  }

  const dispose = () => {
    rt.dispose(); rtBlur.dispose(); planeGeo.dispose(); planeMat.dispose()
    depthMat.dispose(); hBlur.dispose(); vBlur.dispose()
  }

  return { group, plane, update, dispose, material: planeMat }
}
