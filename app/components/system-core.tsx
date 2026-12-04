import * as THREE from "three";
import {
  phrases,
  sampleFormations,
  type Formation,
} from "./particle-formations";

export interface ParticleField {
  setPaused(value: boolean): void;
  setDrift(value: boolean): void;
  dispose(): void;
}

// Speed (px/s) at which a particle reaches full heat.
const HEAT_SPEED = 750;
// Longest per-particle start delay of a formation change, in seconds.
const SWEEP = 0.6;
const JITTER = 0.2;

export function createParticleField(
  host: HTMLElement,
  onReady: (ready: boolean) => void,
): ParticleField {
  const mobile = matchMedia("(pointer: coarse)").matches || innerWidth < 680;
  const count = mobile
    ? 7800
    : navigator.hardwareConcurrency <= 4
      ? 20000
      : 30000;
  const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: false,
    powerPreference: "high-performance",
  });
  const canvas = renderer.domElement;
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 1.75));
  renderer.setClearColor(0, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 4000);
  camera.position.z = 2000;
  const geometry = new THREE.BufferGeometry();
  const position = new Float32Array(count * 3);
  const velocity = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  const colors = new Float32Array(count * 3);
  const helix = new Float32Array(count * 3);
  const heat = new Float32Array(count);
  const tint = new Float32Array(count);
  const delays = new Float32Array(count);
  const styles = getComputedStyle(host);
  const token = (name: string) =>
    new THREE.Color(styles.getPropertyValue(name).trim());
  const lime = token("--lime"),
    ink = token("--ink"),
    muted = token("--muted");
  // Resting texture: mostly lime with a few paler grains. Orange is reserved
  // for the accent word and for motion.
  const palette = [
    lime,
    lime,
    lime,
    lime,
    lime.clone().lerp(ink, 0.3),
    lime.clone().lerp(muted, 0.3),
  ];
  for (let i = 0; i < count; i++) {
    seeds[i] = Math.random();
    palette[Math.floor(Math.random() * palette.length)].toArray(colors, i * 3);
    // Sample two opposite strands once so each particle keeps its place as they turn.
    const along = Math.random() - 0.5;
    const angle = along * 5 * Math.PI + (i % 2) * Math.PI;
    const crossAngle = Math.random() * 2 * Math.PI;
    const thickness = 0.1 * Math.sqrt(Math.random());
    const radius = 1 + thickness * Math.cos(crossAngle);
    helix[i * 3] = along + 0.04 * thickness * Math.sin(crossAngle);
    helix[i * 3 + 1] = radius * Math.cos(angle);
    helix[i * 3 + 2] = radius * Math.sin(angle);
  }
  const points = new THREE.BufferAttribute(position, 3).setUsage(
    THREE.DynamicDrawUsage,
  );
  const heatAttribute = new THREE.BufferAttribute(heat, 1).setUsage(
    THREE.DynamicDrawUsage,
  );
  const tintAttribute = new THREE.BufferAttribute(tint, 1).setUsage(
    THREE.DynamicDrawUsage,
  );
  geometry.setAttribute("position", points);
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute("seed", new THREE.BufferAttribute(seeds, 1));
  geometry.setAttribute("heat", heatAttribute);
  geometry.setAttribute("accent", tintAttribute);
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexColors: true,
    // Overlapping dots add up, so dense strokes and hot trails glow.
    blending: THREE.AdditiveBlending,
    uniforms: {
      helixMode: { value: false },
      lime: { value: lime },
      orange: { value: token("--orange") },
      cream: { value: new THREE.Color("#fff3d6") },
      time: { value: 0 },
      size: { value: 2 },
      dpr: { value: renderer.getPixelRatio() },
    },
    vertexShader: `
      attribute float seed, heat, accent;
      uniform float time, size, dpr;
      uniform bool helixMode;
      uniform vec3 lime, orange, cream;
      varying vec3 tint;
      varying float opacity;
      void main() {
        vec3 p = position;
        p.xy += vec2(sin(time*.68 + seed*103.), cos(time*.54 + seed*91.)) * (.35 + seed*.65);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
        gl_PointSize = max(1., dpr * size * (.64 + seed*.84) * (1. + heat*.7));
        // Vertex parity matches the strand offset used to build the helix.
        vec3 base = helixMode
          ? ((gl_VertexID % 2 == 0) ? lime : orange)
          : mix(color, orange, accent);
        // Moving particles run hot: orange, then near-white at full speed.
        vec3 hot = mix(orange, cream, smoothstep(.55, 1., heat));
        tint = mix(base, hot, smoothstep(.05, .55, heat));
        opacity = (.42 + seed*.4) * (1. + heat*.45);
      }`,
    fragmentShader: `
      varying vec3 tint;
      varying float opacity;
      void main() {
        float radius = length(gl_PointCoord - .5);
        gl_FragColor = vec4(tint, opacity * (1. - smoothstep(.22, .5, radius)));
        #include <colorspace_fragment>
      }`,
  });
  const cloud = new THREE.Points(geometry, material);
  cloud.frustumCulled = false;
  scene.add(cloud);
  let width = 0,
    height = 0,
    active = count,
    phrase = 0,
    age = 0,
    time = 0;
  let formations: Formation[];
  let drift = false,
    paused = false,
    visible = false,
    lost = false,
    frame = 0,
    last = 0;
  let pointerX = 0,
    pointerY = 0,
    hovering = false;
  let interval = 0,
    samples = 0;
  // A formation change: each particle keeps following `from` until its own
  // delay passes, so the change sweeps across instead of moving as one blob.
  let from: Float32Array = position,
    fromAccent: Float32Array = tint,
    switching = false,
    switchAge = 0;

  function beginSwitch(
    source: Float32Array,
    sourceAccent: Float32Array,
    order: Float32Array,
  ) {
    from = source;
    fromAccent = sourceAccent;
    switching = true;
    switchAge = 0;
    for (let i = 0; i < count; i++) {
      const x = Math.min(1, Math.max(0, order[i * 3] / width + 0.5));
      delays[i] = x * SWEEP + seeds[i] * JITTER;
    }
  }

  function scatter() {
    const spread = Math.min(width, height);
    const cloudPoints = new Float32Array(count * 3);
    for (let j = 0; j < count * 3; j += 3) {
      const angle = Math.random() * Math.PI * 2;
      const reach = 0.12 + Math.sqrt(Math.random()) * 0.95;
      cloudPoints[j] = Math.cos(angle) * reach * width * 0.65;
      cloudPoints[j + 1] = Math.sin(angle) * reach * height * 0.7;
      cloudPoints[j + 2] = (Math.random() - 0.5) * spread * 0.6;
    }
    return cloudPoints;
  }

  function resize() {
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h || (w === width && h === height)) return;
    const initial = !width;
    width = w;
    height = h;
    formations = sampleFormations(
      w,
      h,
      count,
      styles.getPropertyValue("--font-sans").trim() || undefined,
    );
    const target = formations[phrase];
    if (initial) {
      // Open on a loose cloud that gathers into the name from left to right.
      const start = scatter();
      position.set(start);
      tint.set(target.accent);
      beginSwitch(start, target.accent, target.coords);
    } else {
      // Old formation arrays no longer match the new size.
      switching = false;
      if (paused && !drift) position.set(target.coords);
      tint.set(target.accent);
    }
    points.needsUpdate = true;
    tintAttribute.needsUpdate = true;
    Object.assign(camera, {
      left: -w / 2,
      right: w / 2,
      top: h / 2,
      bottom: -h / 2,
    });
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    material.uniforms.size.value = dotSize();
    if (!lost) renderer.render(scene, camera);
  }
  function dotSize() {
    return Math.min(
      3.9,
      Math.max(1.1, Math.sqrt(formations[phrase].area / active) * 1.22),
    );
  }
  function locate(e: PointerEvent) {
    const rect = host.getBoundingClientRect();
    const x = e.clientX - rect.left,
      y = e.clientY - rect.top;
    pointerX = x - width / 2;
    pointerY = height / 2 - y;
    hovering = true;
    host.style.setProperty("--px", x + "px");
    host.style.setProperty("--py", y + "px");
  }
  function leave() {
    hovering = false;
    host.style.removeProperty("--px");
    host.style.removeProperty("--py");
  }
  function detonate(e: PointerEvent) {
    if (paused || e.button !== 0) return;
    locate(e);
    const radius = Math.min(210, width * 0.28);
    for (let j = 0; j < active * 3; j += 3) {
      const x = position[j] - pointerX,
        y = position[j + 1] - pointerY;
      const distance = Math.hypot(x, y);
      if (distance >= radius) continue;
      const impulse = 1350 * (1 - distance / radius);
      velocity[j] += (x * impulse) / Math.max(distance, 1);
      velocity[j + 1] += (y * impulse) / Math.max(distance, 1);
      velocity[j + 2] += impulse * (seeds[j / 3] - 0.35);
    }
  }
  function release(e: PointerEvent) {
    if (e.pointerType !== "mouse") leave();
  }
  function tick(now: number) {
    const elapsed = last ? (now - last) / 1000 : 1 / 60;
    last = now;
    const dt = Math.min(elapsed, 0.033);
    time += dt;
    if (!drift && (age += Math.min(elapsed, 0.1)) >= 4.65) {
      age = 0;
      const previous = formations[phrase];
      phrase = (phrase + 1) % phrases.length;
      host.dataset.formation = phrases[phrase];
      // Departure order follows where each particle is now.
      beginSwitch(previous.coords, previous.accent, previous.coords);
    }
    if (switching && (switchAge += dt) > SWEEP + JITTER + 1.4)
      switching = false;
    // Measure sustained frame time; scattered samples span each complete glyph at any draw count.
    interval += elapsed;
    samples++;
    if (samples >= 75) {
      if (interval / samples > 0.023)
        active = Math.max(mobile ? 2600 : 6500, Math.floor(active * 0.78));
      else if (interval / samples < 0.0175)
        active = Math.min(count, active + 700);
      geometry.setDrawRange(0, active);
      interval = 0;
      samples = 0;
    }
    const goal = formations[phrase].coords;
    const goalAccent = formations[phrase].accent;
    const damping = Math.exp(-8 * dt),
      pull = 43 * dt,
      swirl = 15 * dt,
      cool = Math.min(1, dt * 2.4),
      fade = Math.min(1, dt * 5);
    const radius = Math.min(102, width * 0.17),
      radius2 = radius * radius;
    const rotation = time * 0.45;
    const cos = Math.cos(rotation),
      sin = Math.sin(rotation);
    const coilRadius = Math.min(height * 0.32, width * 0.17);
    for (let i = 0, j = 0; i < active; i++, j += 3) {
      const waiting = switching && switchAge < delays[i];
      const target = waiting ? from : goal;
      let x = target[j],
        y = target[j + 1],
        z = target[j + 2];
      if (drift) {
        const radialY = helix[j + 1],
          radialZ = helix[j + 2];
        y = coilRadius * (radialY * cos - radialZ * sin);
        z = coilRadius * (radialY * sin + radialZ * cos);
        // Angle the coil toward the camera so its winding reads at rest, too.
        x = helix[j] * width * 0.8 + z * 0.34;
      } else if (switching) {
        const accentGoal = waiting ? fromAccent[i] : goalAccent[i];
        tint[i] += (accentGoal - tint[i]) * fade;
        if (!waiting) {
          // A sideways pull proportional to the remaining distance bends each
          // path into an arc that settles as the particle arrives.
          const curl = (seeds[i] * 2 - 1) * swirl;
          velocity[j] -= (y - position[j + 1]) * curl;
          velocity[j + 1] += (x - position[j]) * curl;
        }
      }
      const dx = position[j] - pointerX,
        dy = position[j + 1] - pointerY;
      const dist2 = dx * dx + dy * dy;
      if (hovering && dist2 < radius2) {
        const dist = Math.max(1, Math.sqrt(dist2));
        const push = ((1 - dist / radius) * radius * 2) / dist;
        x += dx * push;
        y += dy * push;
      }
      const vx = (velocity[j] + (x - position[j]) * pull) * damping,
        vy = (velocity[j + 1] + (y - position[j + 1]) * pull) * damping;
      velocity[j] = vx;
      velocity[j + 1] = vy;
      velocity[j + 2] =
        (velocity[j + 2] + (z - position[j + 2]) * pull) * damping;
      position[j] += vx * dt;
      position[j + 1] += vy * dt;
      position[j + 2] += velocity[j + 2] * dt;
      // Heat jumps up with speed and cools off slowly, leaving warm trails.
      const speed = Math.min(1, Math.sqrt(vx * vx + vy * vy) / HEAT_SPEED);
      const warmth = heat[i];
      heat[i] = speed > warmth ? speed : warmth + (speed - warmth) * cool;
    }
    cloud.rotation.y +=
      ((hovering ? (pointerX / width) * 0.16 : 0) - cloud.rotation.y) * dt * 5;
    cloud.rotation.x +=
      ((hovering ? (-pointerY / height) * 0.11 : 0) - cloud.rotation.x) *
      dt *
      5;
    material.uniforms.time.value = time;
    material.uniforms.size.value +=
      (dotSize() - material.uniforms.size.value) * dt * 6;
    for (const attribute of [points, heatAttribute, tintAttribute]) {
      if (attribute === tintAttribute && !switching) continue;
      attribute.clearUpdateRanges();
      attribute.addUpdateRange(0, active * attribute.itemSize);
      attribute.needsUpdate = true;
    }
    renderer.render(scene, camera);
    frame = requestAnimationFrame(tick);
  }
  function schedule() {
    cancelAnimationFrame(frame);
    last = 0;
    interval = 0;
    samples = 0;
    if (!document.hidden && visible && !paused && !lost)
      frame = requestAnimationFrame(tick);
  }
  function contextLost(e: Event) {
    e.preventDefault();
    lost = true;
    onReady(false);
    schedule();
  }
  function restored() {
    lost = false;
    renderer.render(scene, camera);
    onReady(true);
    schedule();
  }
  const resizeObserver = new ResizeObserver(resize);
  const viewport = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  });
  function dispose() {
    cancelAnimationFrame(frame);
    resizeObserver.disconnect();
    viewport.disconnect();
    document.removeEventListener("visibilitychange", schedule);
    host.removeEventListener("pointermove", locate);
    host.removeEventListener("pointerleave", leave);
    host.removeEventListener("pointerdown", detonate);
    host.removeEventListener("pointerup", release);
    host.removeEventListener("pointercancel", leave);
    canvas.removeEventListener("webglcontextlost", contextLost);
    canvas.removeEventListener("webglcontextrestored", restored);
    leave();
    geometry.dispose();
    material.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  }
  try {
    host.append(canvas);
    host.dataset.formation = phrases[phrase];
    resize();
    resizeObserver.observe(host);
    viewport.observe(host);
    document.addEventListener("visibilitychange", schedule);
    host.addEventListener("pointermove", locate);
    host.addEventListener("pointerleave", leave);
    host.addEventListener("pointerdown", detonate);
    host.addEventListener("pointerup", release);
    host.addEventListener("pointercancel", leave);
    canvas.addEventListener("webglcontextlost", contextLost);
    canvas.addEventListener("webglcontextrestored", restored);
    onReady(true);
  } catch (error) {
    dispose();
    throw error;
  }
  return {
    dispose,
    setPaused(value) {
      paused = value;
      schedule();
    },
    setDrift(value) {
      drift = value;
      material.uniforms.helixMode.value = value;
      if (value) switching = false;
      else if (width) {
        // Sweep from the coil back into the current word.
        age = 0;
        const snapshot = position.slice();
        beginSwitch(snapshot, tint.slice(), snapshot);
      }
    },
  };
}
