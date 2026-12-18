import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Profile sweeps keep the corner radius independent of the bevel on the face.
export function slabGeometry(w, h, d, r, edge) {
  const positions = [],
    normals = [],
    uvs = [],
    indices = []
  r = Math.min(r, w * 0.499, h * 0.499)
  // Subdivide by the actual curve size. A pin on the circuit board
  // needs far fewer vertices than a full-width chassis.
  const bevel = Math.min(edge, d * 0.49, r * 0.98)
  const count = r < 0.018 ? 1 : r < 0.045 ? 2 : r <= 0.08 ? 4 : r < 0.16 ? 6 : 9,
    steps = bevel < 0.013 ? 1 : bevel < 0.03 ? 2 : bevel < 0.07 ? 3 : 4,
    lastRing = steps * 2 + 1,
    ring = (count + 1) * 4
  for (let side = 0; side < 2; side++) {
    for (let k = 0; k <= steps; k++) {
      const a = ((k / steps + side - 1) * Math.PI) / 2
      for (let corner = 0; corner < 4; corner++) {
        for (let j = 0; j <= count; j++) {
          const angle = ((j / count + corner) * Math.PI) / 2
          const dx = Math.cos(angle),
            dy = Math.sin(angle)
          const radius = r - bevel * (1 - Math.cos(a))
          const x = (w / 2 - r) * ([0, 3].includes(corner) ? 1 : -1) + dx * radius
          const y = (h / 2 - r) * (corner < 2 ? 1 : -1) + dy * radius
          const z = (d / 2 - bevel) * (side ? 1 : -1) + Math.sin(a) * bevel
          positions.push(x, y, z)
          normals.push(dx * Math.cos(a), dy * Math.cos(a), Math.sin(a))
          uvs.push(x / w + 0.5, y / h + 0.5)
        }
      }
    }
  }
  for (let i = 0; i < ring; i++) {
    const next = (i + 1) % ring
    for (let k = 0; k < lastRing; k++) {
      const v = k * ring + i,
        u = k * ring + next
      indices.push(v, u, v + ring, u, u + ring, v + ring)
    }
    if (i > 0 && i < ring - 1) {
      const n = lastRing * ring
      indices.push(0, i + 1, i, n, n + i, n + i + 1)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setIndex(indices)
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  return geo
}

export function paint(
  hex,
  { map, gloss = 0.22, led = 0, grain = 0.024, depth = 1, finish = '' } = {},
) {
  // Studio softboxes, a grazing edge light and fine powder-coat grain.
  // Colour values and art textures use display space throughout the shader.
  const color = new T.Color(hex).convertLinearToSRGB()
  return new T.ShaderMaterial({
    uniforms: {
      ink: { value: color },
      gloss: { value: gloss },
      led: { value: led },
      grain: { value: grain },
      depth: { value: depth },
      hit: { value: 0 },
      design: { value: map || null },
    },
    defines: { ...(map ? { PRINTED: 1 } : {}), ...(finish ? { [finish]: 1 } : {}) },
    vertexShader: `
      varying vec3 n, view, local;
      varying vec2 tex;
      varying float face;
      void main(){
        vec4 vertex = vec4(position,1.);
        #ifdef USE_INSTANCING
          vertex=instanceMatrix*vertex;
        #endif
        vec4 point = modelViewMatrix * vertex;
        n = normalMatrix * normal;
        #ifdef USE_INSTANCING
          n=normalMatrix*mat3(instanceMatrix)*normal;
        #endif
        view = -point.xyz;
        face = normal.z;
        local = position;
        tex = uv;
        gl_Position = projectionMatrix * point;
      }
    `,
    fragmentShader: `
      uniform vec3 ink;
      uniform float gloss, grain, depth, hit, led;
      uniform sampler2D design;
      varying vec3 n, view, local;
      varying vec2 tex;
      varying float face;
      float satin(vec2 co){
        return fract(52.982 * fract(dot(co,vec2(.06711056,.00583715))));
      }
      void main(){
        vec3 N = normalize(n);
        vec3 V = normalize(view);
        vec3 R = reflect(-V,N);
        vec3 base = ink;
        #ifdef PRINTED
          base = mix(base, texture2D(design,tex).rgb,smoothstep(.65,.99,face));
        #endif
        float key = max(0.,dot(N,normalize(vec3(-.58,.86,.86))));
        float fill = max(0.,dot(N,normalize(vec3(.9,.45,.28))));
        float top = max(0., N.y);
        float shade = .24 + .61 * key + .205 * fill + .09 * top + .10 * N.z;
        float fresnel = pow(clamp(1.-dot(N,V),0.,1.),3.);
        float roll = clamp(.78 + .22*local.z/depth*2.,.38,1.);
        float side = smoothstep(.05,.99,face);
        shade *= mix(roll,1.,side);
        float shine = pow(max(0., dot(R,normalize(vec3(-.6,.8,.48)))),8.) * .44
                    + pow(max(0.,dot(R,normalize(vec3(-.92,-.08,.45)))),42.) * .82
                    + pow(max(0.,dot(R,normalize(vec3(.66,.6,.1)))),18.) * .6
                    + pow(max(0.,dot(R,normalize(vec3(.32,-.94,-.16)))),28.) * .36;
        vec3 film = vec3(.94,.976,1.) * (shine * gloss + fresnel * (.095 + .29 * gloss));
        // Two long diffusers show the exact curvature of a polished bevel.
        float edgeLight = smoothstep(.79,.93,R.y+.19*R.x)*(1.-smoothstep(.94,1.15,R.y+.19*R.x));
        float bounce = 1.-smoothstep(.0,.1,abs(R.y-.22*R.x+.56));
        vec3 col = base * mix(shade,1.,led) + film;
        col+=gloss*(vec3(.34,.35,.38)*edgeLight + vec3(.33,.255,.16)*bounce)*(.34+.66*(1.-side));
        #ifdef LEAD
          float twill=sin(tex.x*1780.+tex.y*75.)*sin(tex.x*1780.-tex.y*75.);
          col*=.99+.035*twill*(1.-smoothstep(.25,2.2,fwidth(tex.x)*285.));
          col+=vec3(.12,.065,.035)*edgeLight;
        #endif
        #ifdef IVORY
          // Ambient occlusion under the name rail and alongside the key bed.
          col *= .99-.36*smoothstep(.74,1.,tex.y)-.13*pow(abs(2.*tex.x-1.),12.);
          col += .047*smoothstep(.68,1.,N.z)*sin(tex.y*3.14);
        #endif
        #ifdef WALNUT
          vec2 p = local.xy;
          float grainLine=105.*(p.x+.041*sin(2.4*p.y+6.*p.x)) + local.z*35.;
          col *= .87+.14*sin(grainLine)+.073*sin(grainLine*3.26);
          col+=vec3(.062,.038,.01)*fresnel;
        #endif
        #ifdef DRIVER
          float r=length(local.xy);
          float uv=atan(local.y,local.x);
          col*=.91+.095*cos(r*165.)+.065*sin(uv*300.)*cos(r*235.);
          col+=vec3(.019,.02,.022)*edgeLight;
        #endif
        col = mix(col, vec3(1.,.36,.075) * (.75+.35*shade), hit*.85);
        #ifdef ALLOY
          float brush = satin(floor(vec2(local.x*3.,local.y*270.)));
          col += (brush-.5)*.025;
          float reflectLine = 1.-smoothstep(.0,.115,abs(R.y-.54*R.x-.8));
          col += vec3(.077,.078,.084)*reflectLine;
          col += vec3(.18,.175,.158)*pow(max(0.,1.-abs(R.x+.4*R.y-.25)),8.);
          col *= .94 + .022 * local.y;
        #endif
        #ifdef GLASS
          float strip=R.x + .58*R.y;
          float reflection = smoothstep(.48,.5,strip)*(1.-smoothstep(.52,.73,strip));
          col += vec3(.69,.82,1.)*(.095*reflection+.035*smoothstep(.36,.9,strip));
          col += vec3(.5,.63,.8)*.085*(1.-smoothstep(.001,.034,abs(strip-.41)));
        #endif
        #ifdef RUBBER
          col += .043*pow(max(0.,N.y),4.)+(.022*satin(floor(local.xy*174.))-.01);
          col *= .91+.12*smoothstep(-.09,.065,local.z);
        #endif
        #ifdef CHROME
          col = mix(vec3(.059,.068,.082),vec3(.77,.8,.84),smoothstep(-.81,.61,R.y));
          col *= .73+.27*cos(3.5*R.x+R.z*2.);
          col += .26*smoothstep(.84,.93,R.y);
          col *= .22+.78*smoothstep(.025,.064,abs(R.y+.06));
          col += .31*pow(abs(R.x),14.)+vec3(.32,.115,.04)*pow(max(0.,-R.y),5.);
        #endif
        col += (satin(gl_FragCoord.xy)-.5) * grain;
        gl_FragColor = vec4(col,1.);
      }
    `,
  })
}

export function part(parent, geo, mat, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geo, mat)
  m.position.set(x, y, z)
  parent.add(m)
  return m
}

export function slab(parent, mat, x, y, z, w, h, d, radius = 0.09, edge = 0.018) {
  return part(parent, slabGeometry(w, h, d, radius, edge), mat, x, y, z)
}

export function cylinder(parent, mat, x, y, z, radius, height, slices = 48) {
  if (slices === 48 && radius < 0.4) slices = radius < 0.07 ? 12 : radius < 0.2 ? 20 : 32
  const geo = new T.CylinderGeometry(radius, radius, height, slices)
  geo.rotateX(Math.PI / 2)
  return part(parent, geo, mat, x, y, z)
}

// Collapse repeated rigid parts (screw heads, chips, knurls) into one draw per finish.
export function batch(parent) {
  const groups = new Map()
  for (const m of parent.children) {
    if (!m.isMesh || m.userData.action) continue
    if (!groups.has(m.material)) groups.set(m.material, [])
    groups.get(m.material).push(m)
  }
  for (const [material, meshes] of groups) {
    if (meshes.length < 2) continue
    const indexed = meshes.every((m) => m.geometry.index)
    const geo = mergeGeometries(
      meshes.map((m) => {
        m.updateMatrix()
        const g = indexed || !m.geometry.index ? m.geometry : m.geometry.toNonIndexed()
        g.applyMatrix4(m.matrix)
        m.geometry.dispose()
        parent.remove(m)
        return g
      }),
    )
    part(parent, geo, material)
  }
}
// Bake rigid subassemblies before merging so the ports and their trim
// share one draw per finish. Moving parts retain local transforms.
export function flatten(group) {
  const parent = group.parent
  group.updateMatrix()
  for (const part of [...group.children]) {
    part.applyMatrix4(group.matrix)
    parent.add(part)
  }
  parent.remove(group)
}
