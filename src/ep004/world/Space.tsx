import React, { useMemo } from "react";
import * as THREE from "three";
import { random } from "remotion";
import { Cam, V3, clamp01 } from "../../lib/util";
import { Glow } from "../../three/Props";
import { Stage } from "../../three/Stage";

/* ---------- shared GLSL noise ---------- */
const NOISE = /* glsl */ `
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n2(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
`;

const diskMat = (halo: boolean) =>
  new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uIn: { value: 1 }, uOut: { value: 4 }, uI: { value: 1 }, uDop: { value: 0.55 }, uHot: { value: 0 } },
    vertexShader: `varying vec2 vP; void main(){ vP=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader:
      NOISE +
      `varying vec2 vP; uniform float uT,uIn,uOut,uI,uDop,uHot;
void main(){
 float r=length(vP); float a=atan(vP.y,vP.x);
 float x=clamp((r-uIn)/(uOut-uIn),0.,1.);
 float om=uT*1.4/pow(r/uIn,1.5)+2.2*log(r/uIn);
 float c=cos(om),s=sin(om); vec2 q=mat2(c,-s,s,c)*vP/uIn;
 float tex=fbm(q*vec2(2.4,2.4)+vec2(r*1.3,0.));
 float bands=.65+.35*sin(r/uIn*9.+tex*6.);
 float edge=smoothstep(0.,.07,x)*pow(1.-x,1.5);
 float heat=pow(1.-x,2.);
 vec3 col=mix(vec3(.85,.18,.03),vec3(1.,.62,.22),heat);
 col=mix(col,vec3(1.,.95,.85),pow(heat,5.));
 col=mix(col,vec3(1.,.12,.05),uHot);
 ${halo ? "float dop=.55+.45*abs(sin(a)); dop*=1.+.8*pow(1.-x,6.);" : "float dop=1.+uDop*cos(a);"}
 float v=(.35+.95*tex)*bands*edge*dop*uI;
 gl_FragColor=vec4(col*v,1.);
}`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
  });

/** rotation that makes a +Z-facing plane at `pos` face the camera */
const faceCam = (pos: V3, cam: Cam) => {
  const m = new THREE.Matrix4().lookAt(new THREE.Vector3(...cam.p), new THREE.Vector3(...pos), new THREE.Vector3(0, 1, 0));
  return new THREE.Euler().setFromRotationMatrix(m);
};

/** 3D black hole: shadow, photon ring, accretion disk + lensed halo (billboard). R = horizon radius. */
export const BlackHole: React.FC<{ t: number; cam: Cam; position?: V3; R?: number; tilt?: V3; bright?: number; hot?: number; disk?: number; spin?: number }> = ({
  t, cam, position = [0, 0, 0], R = 4, tilt = [0.0, 0, 0.12], bright = 1, hot = 0, disk = 1, spin = 1,
}) => {
  const m = useMemo(() => ({ d: diskMat(false), h: diskMat(true) }), []);
  for (const [mm, inn, out, I] of [
    [m.d, 1.55, 5.2, 1.5],
    [m.h, 1.04, 2.5, 1.25],
  ] as const) {
    mm.uniforms.uT.value = t * spin;
    mm.uniforms.uIn.value = inn * R;
    mm.uniforms.uOut.value = out * R;
    mm.uniforms.uI.value = I * bright * disk;
    mm.uniforms.uHot.value = hot;
  }
  const rot = faceCam(position, cam);
  return (
    <group position={position}>
      <mesh renderOrder={1}>
        <sphereGeometry args={[R, 64, 48]} />
        <meshBasicMaterial color="#000000" />
      </mesh>
      {/* lensed image of the far side of the disk + photon ring, always facing the camera */}
      <group rotation={rot}>
        <mesh material={m.h} renderOrder={2}>
          <ringGeometry args={[1.04 * R, 2.5 * R, 256, 6]} />
        </mesh>
        <mesh renderOrder={3}>
          <ringGeometry args={[1.0 * R, 1.06 * R, 256, 1]} />
          <meshBasicMaterial color={hot > 0.5 ? "#ff5a3a" : "#ffe6c0"} transparent opacity={0.9 * bright * disk} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
      </group>
      <group rotation={tilt}>
        <mesh material={m.d} rotation={[-Math.PI / 2, 0, 0]} renderOrder={4}>
          <ringGeometry args={[1.55 * R, 5.2 * R, 256, 12]} />
        </mesh>
      </group>
      <Glow color={hot > 0.5 ? "#ff3010" : "#ff8a2a"} size={R * 9} opacity={0.22 * bright * disk} />
    </group>
  );
};

/** background stars, gravitationally lensed by a point lens at `bh` (primary + secondary image) */
const starMat = (sec: boolean) =>
  new THREE.ShaderMaterial({
    uniforms: { uBH: { value: new THREE.Vector3() }, uE: { value: 0.05 }, uPx: { value: 1 }, uO: { value: 1 } },
    vertexShader: `attribute float aSize; attribute vec3 aCol; varying vec3 vCol; varying float vA;
uniform vec3 uBH; uniform float uE,uPx;
void main(){
 vec3 d=normalize(position); vec3 b=normalize(uBH-cameraPosition);
 float c=clamp(dot(d,b),-1.,1.); float th=acos(c);
 vec3 ax=d-b*c; float l=length(ax); ax= l>1e-5 ? ax/l : vec3(0.,1.,0.);
 float E=max(uE,1e-4); float s=sqrt(th*th+4.*E*E);
 float u=th/E; float A=(u*u+2.)/(u*sqrt(u*u+4.)+1e-4);
 ${sec ? "float th2=.5*(th-s); float amp=(A-1.)*.5;" : "float th2=.5*(th+s); float amp=(A+1.)*.5;"}
 vec3 nd=b*cos(th2)+ax*sin(th2);
 gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+nd*200.,1.);
 gl_PointSize=aSize*uPx*clamp(sqrt(amp),.25,3.);
 vA=clamp(amp,0.,2.); vCol=aCol;
}`,
    fragmentShader: `varying vec3 vCol; varying float vA; uniform float uO;
void main(){ float r=length(gl_PointCoord-.5); float a=smoothstep(.5,.05,r); gl_FragColor=vec4(vCol*a*min(vA,1.6)*uO,1.); }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });

export const LensedStars: React.FC<{ bh: V3; einstein: number; n?: number; o?: number; seed?: string }> = ({ bh, einstein, n = 5000, o = 1, seed = "ls" }) => {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const p = new Float32Array(n * 3), c = new Float32Array(n * 3), s = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const u = random(`${seed}u${i}`) * 2 - 1, a = random(`${seed}a${i}`) * Math.PI * 2, q = Math.sqrt(1 - u * u);
      // concentrate some stars in a galactic band
      const band = random(`${seed}g${i}`) < 0.45;
      const uu = band ? (random(`${seed}v${i}`) - 0.5) * 0.25 : u;
      const qq = Math.sqrt(1 - uu * uu);
      p.set(band ? [Math.cos(a) * qq, uu, Math.sin(a) * qq] : [Math.cos(a) * q, u, Math.sin(a) * q], i * 3);
      const w = 0.4 + random(`${seed}b${i}`) ** 3 * 1.2, tint = random(`${seed}t${i}`);
      c.set(tint > 0.85 ? [w, w * 0.75, w * 0.5] : tint < 0.3 ? [w * 0.7, w * 0.85, w] : [w, w, w], i * 3);
      s[i] = 2 + random(`${seed}s${i}`) ** 4 * 7;
    }
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    g.setAttribute("aCol", new THREE.BufferAttribute(c, 3));
    g.setAttribute("aSize", new THREE.BufferAttribute(s, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    return g;
  }, [n, seed]);
  const m = useMemo(() => ({ a: starMat(false), b: starMat(true) }), []);
  for (const mm of [m.a, m.b]) {
    mm.uniforms.uBH.value.set(...bh);
    mm.uniforms.uE.value = einstein;
    mm.uniforms.uO.value = o;
  }
  return (
    <>
      <points geometry={geo} material={m.a} frustumCulled={false} />
      {einstein > 0.002 && <points geometry={geo} material={m.b} frustumCulled={false} />}
    </>
  );
};

/** faint nebula backdrop */
const nebMat = () =>
  new THREE.ShaderMaterial({
    uniforms: { uO: { value: 1 } },
    vertexShader: `varying vec3 vD; void main(){ vD=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader:
      NOISE +
      `varying vec3 vD; uniform float uO;
void main(){ vec2 p=vec2(atan(vD.z,vD.x)*2.,vD.y*3.);
 float n=fbm(p*1.3+vec2(3.,1.)); float m=fbm(p*2.7+vec2(9.,4.));
 float band=exp(-vD.y*vD.y*9.);
 vec3 c=mix(vec3(.10,.03,.20),vec3(.02,.10,.22),m)*pow(n,2.2)*(.5+band*1.6);
 gl_FragColor=vec4(c*uO,1.); }`,
    side: THREE.BackSide,
    depthWrite: false,
    toneMapped: false,
  });
export const Nebula: React.FC<{ o?: number }> = ({ o = 1 }) => {
  const m = useMemo(nebMat, []);
  m.uniforms.uO.value = o;
  return (
    <mesh material={m} renderOrder={-10}>
      <sphereGeometry args={[250, 48, 32]} />
    </mesh>
  );
};

/** space stage with lensed stars around a black hole at `bh` */
export const Space: React.FC<{ cam: Cam; bh?: V3; R?: number; children: React.ReactNode; stars?: number; filter?: string; neb?: number }> = ({
  cam, bh = [0, 0, 0], R = 4, children, stars = 1, filter, neb = 1,
}) => {
  const d = Math.hypot(cam.p[0] - bh[0], cam.p[1] - bh[1], cam.p[2] - bh[2]);
  const E = Math.min(0.6, Math.atan((R * 2.1) / Math.max(d, R * 1.2)));
  return (
    <Stage cam={cam} bg="#010104" filter={filter}>
      <Nebula o={neb} />
      <LensedStars bh={bh} einstein={E} o={stars} />
      <ambientLight intensity={0.25} color="#8aa0ff" />
      <pointLight position={[bh[0], bh[1] + R * 0.5, bh[2] + R * 2]} intensity={60} distance={R * 30} decay={1.2} color="#ffa040" />
      {children}
    </Stage>
  );
};

/** spacetime "funnel" (embedding diagram), centred on origin, sinking to -depth */
export const Funnel: React.FC<{ R?: number; depth?: number; o?: number; color?: string; rings?: number; size?: number }> = ({
  R = 4, depth = 10, o = 1, color = "#3fe0ff", rings = 22, size = 40,
}) => {
  const geo = useMemo(() => {
    const pts: number[] = [];
    const y = (r: number) => -depth * Math.pow(R * 1.2 / Math.max(r, R * 1.2), 1.4);
    for (let i = 0; i < rings; i++) {
      const r = R * 1.25 + (size - R * 1.25) * (i / (rings - 1)) ** 1.6;
      for (let k = 0; k < 96; k++) {
        const a0 = (k / 96) * Math.PI * 2, a1 = ((k + 1) / 96) * Math.PI * 2;
        pts.push(Math.cos(a0) * r, y(r), Math.sin(a0) * r, Math.cos(a1) * r, y(r), Math.sin(a1) * r);
      }
    }
    for (let k = 0; k < 40; k++) {
      const a = (k / 40) * Math.PI * 2;
      for (let j = 0; j < 40; j++) {
        const r0 = R * 1.25 + (size - R * 1.25) * (j / 40) ** 1.6, r1 = R * 1.25 + (size - R * 1.25) * ((j + 1) / 40) ** 1.6;
        pts.push(Math.cos(a) * r0, y(r0), Math.sin(a) * r0, Math.cos(a) * r1, y(r1), Math.sin(a) * r1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pts), 3));
    return g;
  }, [R, depth, rings, size]);
  return (
    <lineSegments geometry={geo}>
      <lineBasicMaterial color={color} transparent opacity={0.55 * o} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </lineSegments>
  );
};

/** light rays in the XY plane around a hole at origin; each ray bends (pseudo-Newtonian) and either escapes or falls in */
export const LightRays: React.FC<{ R?: number; k: number; o?: number; rays: { from: V3; dir: V3; color?: string }[] }> = ({ R = 4, k, o = 1, rays }) => {
  const tubes = useMemo(
    () =>
      rays.map((ray) => {
        const p = new THREE.Vector3(...ray.from), v = new THREE.Vector3(...ray.dir).normalize().multiplyScalar(1);
        const pts = [p.clone()];
        const GM = R * 0.55;
        for (let i = 0; i < 900; i++) {
          const r = p.length();
          if (r < R * 1.0 || r > 80) break;
          const acc = p.clone().multiplyScalar(-GM * 1.5 / (r * r * r));
          v.add(acc.multiplyScalar(0.05)).normalize();
          p.add(v.clone().multiplyScalar(0.05));
          if (i % 3 === 0) pts.push(p.clone());
        }
        const curve = new THREE.CatmullRomCurve3(pts);
        const g = new THREE.TubeGeometry(curve, Math.max(8, pts.length), 0.2, 8, false);
        return { g, n: g.index!.count, color: ray.color ?? "#fff3b0", tip: pts };
      }),
    [R, rays],
  );
  return (
    <>
      {tubes.map((tb, i) => {
        tb.g.setDrawRange(0, Math.floor(tb.n * clamp01(k) / 6) * 6);
        const tip = tb.tip[Math.min(tb.tip.length - 1, Math.floor((tb.tip.length - 1) * clamp01(k)))];
        return (
          <group key={i}>
            <mesh geometry={tb.g}>
              <meshBasicMaterial color={tb.color} transparent opacity={o} toneMapped={false} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            {k > 0 && k < 1 && <Glow position={[tip.x, tip.y, tip.z]} color={tb.color} size={2.8} opacity={o} />}
          </group>
        );
      })}
    </>
  );
};

/** small observer station: dome + ring + engine glow */
export const Station: React.FC<{ t: number; position?: V3; rotation?: V3; scale?: number; children?: React.ReactNode }> = ({ t, position, rotation, scale = 1, children }) => (
  <group position={position} rotation={rotation} scale={scale}>
    <mesh position={[0, -0.25, 0]}>
      <cylinderGeometry args={[1.6, 1.9, 0.5, 48]} />
      <meshStandardMaterial color="#c9ced8" metalness={0.6} roughness={0.35} />
    </mesh>
    <mesh position={[0, -0.25, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[2.6, 0.12, 12, 64]} />
      <meshStandardMaterial color="#7d8594" metalness={0.7} roughness={0.3} />
    </mesh>
    {[0, 1, 2, 3].map((i) => (
      <mesh key={i} position={[Math.cos((i * Math.PI) / 2 + t * 0.2) * 2.6, -0.25, Math.sin((i * Math.PI) / 2 + t * 0.2) * 2.6]}>
        <sphereGeometry args={[0.13, 12, 8]} />
        <meshBasicMaterial color={i % 2 ? "#3fe0ff" : "#ff3b4e"} toneMapped={false} />
      </mesh>
    ))}
    <mesh position={[0, 0, 0]}>
      <sphereGeometry args={[1.45, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <meshPhysicalMaterial color="#bfe8ff" transparent opacity={0.18} roughness={0.05} metalness={0} depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
    <Glow position={[0, -0.9, 0]} color="#3fe0ff" size={3} opacity={0.6} />
    {children}
  </group>
);

/** 3D share icon (three nodes) */
export const ShareIcon: React.FC<{ position?: V3; rotation?: V3; scale?: number; color?: string }> = ({ position, rotation, scale = 1, color = "#5DFFB0" }) => {
  const nodes: V3[] = [[0.9, 0.75, 0], [-0.8, 0, 0], [0.9, -0.75, 0]];
  const link = (a: V3, b: V3, i: number) => {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    return (
      <mesh key={i} position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0]} rotation={[0, 0, Math.atan2(dy, dx) - Math.PI / 2]}>
        <cylinderGeometry args={[0.09, 0.09, Math.hypot(dx, dy), 12]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
    );
  };
  return (
    <group position={position} rotation={rotation} scale={scale}>
      {link(nodes[1], nodes[0], 0)}
      {link(nodes[1], nodes[2], 1)}
      {nodes.map((n, i) => (
        <mesh key={i} position={n}>
          <sphereGeometry args={[0.3, 24, 16]} />
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
      ))}
      <Glow color={color} size={4} opacity={0.4} />
    </group>
  );
};

/** particles spiralling into the hole */
export const Inflow: React.FC<{ t: number; R?: number; n?: number; o?: number; color?: string; seed?: string }> = ({ t, R = 4, n = 400, o = 1, color = "#ffb070", seed = "in" }) => {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    return g;
  }, [n]);
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < n; i++) {
    const ph = (random(`${seed}p${i}`) + t * (0.08 + random(`${seed}s${i}`) * 0.1)) % 1;
    const r = R * (1.1 + 7 * (1 - ph) ** 1.5);
    const a = random(`${seed}a${i}`) * 6.283 + t * 3 / Math.pow(r / R, 1.5) + (1 - ph) * 4;
    const y = (random(`${seed}y${i}`) - 0.5) * r * 0.15;
    p.setXYZ(i, Math.cos(a) * r, y, Math.sin(a) * r);
  }
  p.needsUpdate = true;
  return (
    <points geometry={geo}>
      <pointsMaterial color={color} size={0.09 * R / 4} sizeAttenuation transparent opacity={o} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </points>
  );
};
