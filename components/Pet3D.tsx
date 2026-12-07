import { GLView, type ExpoWebGLRenderingContext } from 'expo-gl';
import { useEffect, useMemo, useRef } from 'react';
import { PanResponder, View } from 'react-native';
import * as THREE from 'three';
import { itemById } from '../features/game/catalog';
import type { PetProps } from './petProps';

const STAGE_SCALE: Record<string, number> = { baby: 0.82, child: 0.92, teen: 1, adult: 1.08 };
const mat = (color: string | number, rough = 0.55) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.02 });
const ball = (r: number, m: THREE.Material, s: [number, number, number] = [1, 1, 1]) => {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 24), m);
  mesh.scale.set(...s);
  return mesh;
};
const put = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number, parent: THREE.Object3D) => { o.position.set(x, y, z); parent.add(o); return o; };

interface Rig { root: THREE.Group; eyes: THREE.Object3D[]; smile: THREE.Object3D; frown: THREE.Object3D; mouth: THREE.Object3D; cheeks: THREE.Object3D[]; sparkle: THREE.Object3D | null }

/** Builds the whole pet from primitives, so no model files are needed. */
function buildPet(p: Pick<PetProps, 'species' | 'color' | 'equipped' | 'stage'>): Rig {
  const root = new THREE.Group();
  const body = mat(p.color);
  const pink = mat('#FF9EC4', 0.7);
  const dark = mat('#2B1D4E', 0.3);
  const white = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });

  put(ball(1, body, [1.05, 0.95, 1]), 0, 0, 0, root);
  for (const sx of [-1, 1]) {
    put(ball(0.26, body, [1, 0.8, 1.2]), sx * 0.45, -0.88, 0.4, root);
  }

  const ears = new THREE.Group();
  for (const sx of [-1, 1]) {
    const ear = new THREE.Group();
    if (p.species === 'bunny') {
      put(new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.7, 8, 16), body), 0, 0.45, 0, ear);
      put(new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.5, 8, 16), pink), 0, 0.45, 0.1, ear);
      ear.position.set(sx * 0.42, 0.85, 0); ear.rotation.z = -sx * 0.22;
    } else if (p.species === 'cat') {
      put(new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.6, 4), body), 0, 0.3, 0, ear);
      put(new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.36, 4), pink), 0, 0.26, 0.1, ear);
      ear.position.set(sx * 0.6, 0.78, 0); ear.rotation.z = -sx * 0.4; ear.rotation.y = Math.PI / 4;
    } else if (p.species === 'bear') {
      put(ball(0.3, body), 0, 0, 0, ear); put(ball(0.16, pink, [1, 1, 0.6]), 0, 0, 0.18, ear);
      ear.position.set(sx * 0.72, 0.8, 0);
    } else {
      put(new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.5, 12), mat('#FFF1B8')), 0, 0.25, 0, ear);
      ear.position.set(sx * 0.4, 0.92, 0); ear.rotation.z = -sx * 0.35;
      const wing = ball(0.4, mat('#AEDBFF'), [0.3, 1, 0.8]);
      put(wing, sx * 1.0, 0.1, -0.1, root); wing.rotation.z = sx * 0.4;
    }
    ears.add(ear);
  }
  root.add(ears);
  if (p.species === 'dragon') { put(ball(0.22, body), 0, -0.6, -0.95, root); put(ball(0.13, mat('#AEDBFF')), 0, -0.55, -1.15, root); }
  if (p.species === 'cat') { const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.7, 8, 12), body); put(tail, 0.8, -0.45, -0.5, root); tail.rotation.z = -0.9; }
  if (p.species === 'bear' || p.species === 'bunny') put(ball(p.species === 'bear' ? 0.2 : 0.26, mat('#FFFFFF', 0.8)), 0, -0.4, -0.95, root);

  const eyes: THREE.Object3D[] = [];
  for (const sx of [-1, 1]) {
    const eye = new THREE.Group();
    put(ball(0.14, dark, [1, 1.25, 0.6]), 0, 0, 0, eye);
    put(ball(0.045, white), -0.04, 0.07, 0.07, eye);
    put(ball(0.025, white), 0.045, -0.05, 0.08, eye);
    eye.position.set(sx * 0.36, 0.14, 0.87);
    root.add(eye); eyes.push(eye);
  }
  const cheeks = [-1, 1].map((sx) => put(ball(0.15, mat('#FF8FBB', 0.9), [1, 0.6, 0.4]), sx * 0.62, -0.12, 0.74, root));
  put(ball(0.06, dark, [1.4, 0.9, 0.8]), 0, 0.01, 0.99, root);
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.025, 8, 20, Math.PI), dark);
  put(smile, 0, -0.1, 0.97, root); smile.rotation.z = Math.PI;
  const frown = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.025, 8, 20, Math.PI), dark);
  put(frown, 0, -0.18, 0.97, root);
  const mouth = ball(0.1, mat('#E25C8E', 0.5), [1, 0.4, 0.5]);
  put(mouth, 0, -0.15, 0.95, root); mouth.visible = false;

  const eq = p.equipped ?? {};
  const hat = eq.hat && itemById(eq.hat)?.id;
  if (hat === 'bow') {
    const bow = new THREE.Group();
    for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.34, 16), mat('#FF6FA5')); put(w, sx * 0.2, 0, 0, bow); w.rotation.z = sx * -Math.PI / 2; }
    put(ball(0.1, mat('#FF4F94')), 0, 0, 0, bow);
    put(bow, 0.5, 0.88, 0.45, root); bow.rotation.z = -0.4;
  } else if (hat === 'crown') {
    const crown = new THREE.Group(); const gold = mat('#FFD35A', 0.3);
    put(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.3, 0.2, 20), gold), 0, 0, 0, crown);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; put(new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.2, 8), gold), Math.cos(a) * 0.28, 0.2, Math.sin(a) * 0.28, crown); }
    put(crown, 0, 1.0, 0.1, root);
  }
  if (eq.face === 'glasses') {
    const frame = mat('#35285C', 0.3);
    for (const sx of [-1, 1]) put(new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 8, 24), frame), sx * 0.36, 0.14, 0.93, root);
    const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.18, 6), frame); put(bridge, 0, 0.16, 0.95, root); bridge.rotation.z = Math.PI / 2;
  }
  if (eq.neck === 'scarf') {
    const s = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.13, 12, 32), mat('#FF7FA8', 0.8)); put(s, 0, -0.5, 0.05, root); s.rotation.x = Math.PI / 2 - 0.15;
    put(new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.3, 6, 10), mat('#FF7FA8', 0.8)), 0.5, -0.8, 0.65, root);
  }
  if (eq.toy === 'ball') put(ball(0.24, mat('#7BC4FF', 0.4)), 0.95, -0.75, 0.55, root);
  if (eq.toy === 'teddy') { const t = new THREE.Group(); const br = mat('#C58B5C', 0.8); put(ball(0.22, br), 0, 0, 0, t); put(ball(0.09, br), -0.15, 0.2, 0, t); put(ball(0.09, br), 0.15, 0.2, 0, t); put(t, 0.95, -0.7, 0.55, root); }

  let sparkle: THREE.Object3D | null = null;
  if (p.stage === 'adult') { const halo = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.045, 10, 32), mat('#FFD35A', 0.3)); put(halo, 0, 1.55, 0, root); halo.rotation.x = Math.PI / 2; sparkle = halo; }
  root.scale.setScalar(STAGE_SCALE[p.stage ?? 'teen'] ?? 1);
  return { root, eyes, smile, frown, mouth, cheeks, sparkle };
}

function dispose(o: THREE.Object3D) {
  o.traverse((n) => {
    const m = n as THREE.Mesh;
    m.geometry?.dispose();
    const mm = m.material;
    if (Array.isArray(mm)) mm.forEach((x) => x.dispose()); else mm?.dispose();
  });
}

export function Pet3D(props: PetProps & { onFail: () => void }) {
  const { size = 200, onPress, onFail } = props;
  const live = useRef(props);
  live.current = props;
  const yaw = useRef({ drag: 0, active: false });
  const api = useRef<{ rebuild: () => void } | null>(null);
  const alive = useRef(true);
  const key = `${props.species}|${props.color}|${props.stage}|${JSON.stringify(props.equipped ?? {})}`;
  useEffect(() => { api.current?.rebuild(); }, [key]);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  const pan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: () => { yaw.current.active = true; },
    onPanResponderMove: (_e, g) => { yaw.current.drag = Math.max(-1.1, Math.min(1.1, g.dx / 90)); },
    onPanResponderRelease: (_e, g) => {
      yaw.current.active = false;
      if (Math.abs(g.dx) < 6 && Math.abs(g.dy) < 6) live.current.onPress?.();
    },
    onPanResponderTerminate: () => { yaw.current.active = false; },
  }), []);

  async function onContextCreate(gl: ExpoWebGLRenderingContext) {
    try {
      const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
      const canvas = { width: w, height: h, clientWidth: w, clientHeight: h, style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => gl } as unknown as HTMLCanvasElement;
      const renderer = new THREE.WebGLRenderer({ canvas, context: gl as unknown as WebGLRenderingContext, antialias: true, alpha: true });
      renderer.setPixelRatio(1); renderer.setSize(w, h, false); renderer.setClearColor(0x000000, 0);
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 50);
      camera.position.set(0, 0.25, 5.4); camera.lookAt(0, 0.05, 0);
      scene.add(new THREE.HemisphereLight('#FFFFFF', '#CDB8FF', 1.15));
      const sun = new THREE.DirectionalLight('#FFFFFF', 1.6); sun.position.set(2.5, 4, 4); scene.add(sun);
      const rim = new THREE.DirectionalLight('#FFB7D5', 0.7); rim.position.set(-3, 1, -2); scene.add(rim);

      let rig: Rig | null = null;
      const rebuild = () => {
        if (rig) { scene.remove(rig.root); dispose(rig.root); }
        const p = live.current;
        rig = buildPet(p); scene.add(rig.root);
      };
      rebuild();
      api.current = { rebuild };

      const start = Date.now();
      let reactionId = -1, reactionAt = 0, nextBlink = 2;
      let yawNow = 0;
      const frame = () => {
        if (!alive.current) return;
        requestAnimationFrame(frame);
        if (!rig) return;
        const p = live.current;
        const t = (Date.now() - start) / 1000;
        const asleep = p.mood === 'sleepy' || p.reaction?.action === 'sleep';
        const sad = p.mood === 'sad' || p.mood === 'hungry' || p.mood === 'messy';
        if (p.reaction && p.reaction.id !== reactionId) { reactionId = p.reaction.id; reactionAt = t; }
        const dt = t - reactionAt;
        const react = p.reaction ? p.reaction.action : null;

        let y = Math.sin(t * (asleep ? 1 : 2)) * 0.05;
        let squash = 1;
        if (react && dt < 1.6) {
          squash = 1 + 0.16 * Math.sin(dt * 18) * Math.exp(-dt * 4.5);
          if (react === 'play' || react === 'cuddle') y += Math.abs(Math.sin(dt * 9)) * 0.45 * Math.exp(-dt * 1.4);
          if (react === 'feed') y += Math.abs(Math.sin(dt * 14)) * 0.12 * Math.exp(-dt * 2);
        }
        if (p.talking) { y += Math.abs(Math.sin(t * 7)) * 0.07; squash += 0.025 * Math.sin(t * 14); }
        const base = STAGE_SCALE[p.stage ?? 'teen'] ?? 1;
        rig.root.position.y = y;
        rig.root.scale.set(base / Math.sqrt(squash), base * squash, base / Math.sqrt(squash));

        const target = yaw.current.active ? yaw.current.drag : Math.sin(t * 0.6) * 0.18;
        yawNow += (target - yawNow) * (yaw.current.active ? 0.5 : 0.06);
        rig.root.rotation.y = yawNow;
        rig.root.rotation.z = asleep ? 0.12 : sad ? -0.05 : 0;
        if (rig.sparkle) rig.sparkle.rotation.z = t;

        if (t > nextBlink) { nextBlink = t + 2.2 + Math.random() * 2.5; rig.eyes.forEach((e) => { (e as THREE.Object3D & { __b?: number }).__b = t; }); }
        for (const e of rig.eyes) {
          const b = (e as THREE.Object3D & { __b?: number }).__b ?? -9;
          const closing = t - b < 0.14;
          e.scale.y = asleep ? 0.08 : closing ? 0.1 : 1;
        }
        rig.mouth.visible = !!p.talking || react === 'feed';
        if (rig.mouth.visible) rig.mouth.scale.y = 0.35 + Math.abs(Math.sin(t * 13)) * 0.9;
        rig.smile.visible = !sad && !rig.mouth.visible && !asleep;
        rig.frown.visible = sad && !rig.mouth.visible;
        rig.cheeks.forEach((c) => { c.visible = p.stage !== 'baby'; });

        renderer.render(scene, camera);
        gl.endFrameEXP();
      };
      frame();
    } catch (e) {
      console.warn('3D pet failed, using 2D fallback', e);
      onFail();
    }
  }

  return (
    <View {...pan.panHandlers} accessible accessibilityRole={onPress ? 'button' : 'image'}
      accessibilityLabel={`${props.name ?? 'Your pet'}, a ${props.species}, feeling ${props.mood ?? 'happy'}${onPress ? '. Tap to cuddle, drag to turn' : ''}`}
      style={{ width: size, height: size }}>
      <GLView style={{ width: size, height: size }} onContextCreate={onContextCreate} pointerEvents="none" />
    </View>
  );
}
