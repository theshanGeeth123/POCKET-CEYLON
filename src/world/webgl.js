import {
  WebGLRenderer,
  ShaderMaterial,
  DoubleSide,
  BufferGeometry,
  BufferAttribute,
  Mesh,
  Scene,
  Camera,
  Vector4,
  Vector3,
  DynamicDrawUsage,
} from 'three'
// The coordinates in the model run east, south, up. This custom orthographic matrix
// is shared with the CPU renderer and the HTML landmark pins.
export function gpu(canvas, context, mesh) {
  const renderer = new WebGLRenderer({
    canvas,
    context,
    antialias: true,
    alpha: true,
    premultipliedAlpha: false,
  })
  const scene = new Scene(),
    camera = new Camera()
  const uniforms = {
    angle: { value: new Vector4() },
    scale: { value: new Vector4() },
    gain: { value: new Vector3() },
    bias: { value: new Vector3() },
  }
  const material = new ShaderMaterial({
    uniforms,
    side: DoubleSide,
    transparent: false,
    vertexShader: `attribute vec3 pigment;
 uniform vec4 angle;
 uniform vec4 scale;
 varying vec3 paint;
 void main(){
 float x=position.x*angle.x+position.y*angle.y;
 float y=position.y*angle.x-position.x*angle.y;
 float sy=y*angle.z-position.z*angle.w;
 float depth=y*angle.w+position.z*angle.z;
 gl_Position=vec4(x*scale.x+scale.z,sy*scale.y+scale.w,-depth/32.0,1.0);
 paint=pigment;
 }`,
    fragmentShader: `uniform vec3 gain;
 uniform vec3 bias;
 varying vec3 paint;
 void main(){gl_FragColor=vec4(clamp(paint*gain+bias,0.0,1.0),1.0);}`,
  })
  function add(data, dynamic = false) {
    const geo = new BufferGeometry()
    geo.setAttribute('position', new BufferAttribute(data.pos, 3))
    geo.setAttribute('pigment', new BufferAttribute(data.colors, 3, true))
    if (dynamic) for (const attr of Object.values(geo.attributes)) attr.setUsage(DynamicDrawUsage)
    const obj = new Mesh(geo, material)
    obj.frustumCulled = false
    scene.add(obj)
    return geo
  }
  add(mesh)
  const live = []
  return {
    name: 'WebGL 2',
    draw(view, groups, filter, width, height, pixelRatio) {
      if (canvas.width !== width || canvas.height !== height) renderer.setSize(width, height, false)
      const { k, c, s, v, w, ox, oy } = view
      uniforms.angle.value.set(c, s, v, w)
      uniforms.scale.value.set(
        (k * 2 * pixelRatio) / width,
        (-k * 2 * pixelRatio) / height,
        (ox * 2 * pixelRatio) / width - 1,
        1 - (oy * 2 * pixelRatio) / height,
      )
      uniforms.gain.value.set(filter[0], filter[1], filter[2])
      uniforms.bias.value.set(filter[3] / 255, filter[4] / 255, filter[5] / 255)
      groups.forEach((g, i) => {
        const geo = live[i] ?? (live[i] = add(g, true))
        geo.setDrawRange(0, g.size / 3)
        for (const attr of Object.values(geo.attributes)) {
          attr.clearUpdateRanges()
          attr.addUpdateRange(0, g.size)
          attr.needsUpdate = true
        }
      })
      renderer.render(scene, camera)
    },
    dispose() {
      scene.traverse((o) => o.geometry?.dispose())
      material.dispose()
      renderer.dispose()
      try {
        renderer.forceContextLoss()
      } catch {
        // Ignore if context is already lost
      }
    },
  }
}
