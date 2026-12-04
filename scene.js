/* Fresco Fragrances — Three.js hero: a hand-built Sensation V1 bottle */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const container = document.getElementById("heroCanvas");

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
  } catch { return false; }
}

if (container && hasWebGL()) init();

async function init() {
  /* ---------- Renderer / scene ---------- */
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0xfbf8f4, 1);
  renderer.domElement.style.touchAction = "pan-y";
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = makeBackdrop();

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0.35, 9);

  /* ---------- Lights ---------- */
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(4, 6, 6);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xffe9e4, 1.6);
  rim.position.set(-5, 3, -4);
  scene.add(rim);
  scene.add(new THREE.AmbientLight(0xffffff, 0.35));

  /* ---------- Bottle ---------- */
  const bottle = new THREE.Group();
  const pivot = new THREE.Group(); // pivot for float/tilt
  pivot.add(bottle);
  scene.add(pivot);

  const W = 2.7, H = 1.72, D = 1.1;

  // Liquid / red glass core
  const liquidMat = new THREE.MeshPhysicalMaterial({
    color: 0xc0101c,
    roughness: 0.08,
    metalness: 0,
    transmission: 0.55,
    thickness: 1.2,
    ior: 1.45,
    attenuationColor: new THREE.Color(0x7a0010),
    attenuationDistance: 0.9,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.2,
  });
  const liquid = new THREE.Mesh(new RoundedBoxGeometry(W - 0.22, H - 0.26, D - 0.2, 6, 0.12), liquidMat);
  liquid.position.y = 0.04;
  bottle.add(liquid);

  // Outer glass shell (thick, glossy)
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xd41a26,
    roughness: 0.02,
    metalness: 0,
    transparent: true,
    opacity: 0.32,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    envMapIntensity: 2.2,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const glass = new THREE.Mesh(new RoundedBoxGeometry(W, H, D, 8, 0.07), glassMat);
  glass.renderOrder = 2;
  bottle.add(glass);

  // Shoulder ring (glass lip at the top)
  const lipMesh = new THREE.Mesh(
    new RoundedBoxGeometry(W - 0.1, 0.06, D - 0.08, 4, 0.03),
    new THREE.MeshPhysicalMaterial({ color: 0xe02a35, roughness: 0.05, transparent: true, opacity: 0.6, clearcoat: 1, envMapIntensity: 2 })
  );
  lipMesh.position.y = H / 2 - 0.02;
  bottle.add(lipMesh);

  // Black satin material for neck + cap
  const capMat = new THREE.MeshPhysicalMaterial({
    color: 0x0d0d0e,
    roughness: 0.32,
    metalness: 0.25,
    clearcoat: 0.6,
    clearcoatRoughness: 0.25,
    envMapIntensity: 1.1,
  });

  // Neck collar
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.46, 64), capMat);
  neck.position.y = H / 2 + 0.23;
  bottle.add(neck);

  // Ribbed cap — five stacked bands
  const cap = new THREE.Group();
  const ribGeo = new RoundedBoxGeometry(2.1, 0.088, 0.95, 4, 0.04);
  for (let i = 0; i < 5; i++) {
    const rib = new THREE.Mesh(ribGeo, capMat);
    rib.position.y = i * 0.1;
    cap.add(rib);
  }
  const capCore = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.48, 0.88), new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.6 }));
  capCore.position.y = 0.2;
  cap.add(capCore);
  cap.position.y = H / 2 + 0.46 + 0.05;
  bottle.add(cap);

  // Label (canvas texture)
  const VARIANTS = [
    { name: "Sensation V1", liquid: 0xc0101c, atten: 0x7a0010, glass: 0xd41a26, lip: 0xe02a35, dots: 0xb8323f },
    { name: "Seduction V1", liquid: 0xf25a9e, atten: 0xd8357f, glass: 0xf590c0, lip: 0xf9b0d2, dots: 0xe0559a },
  ];
  const labels = [];
  for (const v of VARIANTS) labels.push(await makeLabelTexture(renderer, v.name));
  const labelTex = labels[0];
  const labelMat = new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.85, metalness: 0 });
  const label = new THREE.Mesh(new THREE.PlaneGeometry(1.27, 1.23), labelMat);
  label.position.set(0, -0.04, D / 2 + 0.004);
  label.renderOrder = 3;
  bottle.add(label);

  // Center the bottle vertically (total height ≈ H + 0.96)
  bottle.position.y = -0.38;

  /* ---------- Contact shadow ---------- */
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 2.2),
    new THREE.MeshBasicMaterial({ map: makeShadowTexture(), transparent: true, depthWrite: false, opacity: 0.9 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -0.38 - H / 2 - 0.25;
  scene.add(shadow);

  /* ---------- Floating mist particles ---------- */
  const COUNT = 140;
  const pGeo = new THREE.BufferGeometry();
  const pos = new Float32Array(COUNT * 3);
  const seeds = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 9;
    pos[i * 3 + 1] = (Math.random() - 0.5) * 5;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 4 - 0.5;
    seeds[i] = Math.random() * 100;
  }
  pGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const particles = new THREE.Points(pGeo, new THREE.PointsMaterial({
    size: 0.05,
    map: makeDotTexture(),
    color: 0xb8323f,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
    sizeAttenuation: true,
  }));
  scene.add(particles);

  /* ---------- Layout ---------- */
  let isMobile = false;
  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    isMobile = window.innerWidth <= 860;
    const visH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
    const visW = visH * camera.aspect;
    if (isMobile) {
      pivot.position.set(0, 0.15, 0);
      const s = Math.min(1, visW / 4.2, visH / 3.6);
      pivot.scale.setScalar(s);
      shadow.position.x = 0;
      shadow.position.y = pivot.position.y + (-0.38 - H / 2 - 0.25) * s;
      shadow.scale.setScalar(s);
    } else {
      const x = visW * 0.22;
      const s = Math.min(1.15, visW / 9.5);
      pivot.position.set(x, 0.1, 0);
      pivot.scale.setScalar(s);
      shadow.position.x = x;
      shadow.position.y = 0.1 + (-0.38 - H / 2 - 0.25) * s;
      shadow.scale.setScalar(s);
    }
    baseShadowY = shadow.position.y;
    basePivotY = pivot.position.y;
  }
  let baseShadowY = 0, basePivotY = 0;
  window.addEventListener("resize", resize);
  resize();

  /* ---------- Interaction ---------- */
  const mouse = new THREE.Vector2();
  const smooth = new THREE.Vector2();
  let dragging = false, lastX = 0, dragRot = 0, dragVel = 0;

  window.addEventListener("pointermove", (e) => {
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.y = (e.clientY / window.innerHeight) * 2 - 1;
    if (dragging) {
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      dragVel = dx * 0.008;
      dragRot += dragVel;
    }
  });
  renderer.domElement.addEventListener("pointerdown", (e) => { dragging = true; lastX = e.clientX; });
  window.addEventListener("pointerup", () => { dragging = false; });

  let scrollP = 0;
  window.addEventListener("scroll", () => {
    scrollP = Math.min(window.scrollY / window.innerHeight, 1.2);
  }, { passive: true });

  // Hero visibility — pause when off-screen
  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0 }).observe(container);

  /* ---------- Variant switching ---------- */
  let current = 0, spinStart = -10, swapped = true, pauseUntil = 0;
  const SPIN = 1.6;
  const tgt = {
    liquid: new THREE.Color(VARIANTS[0].liquid), atten: new THREE.Color(VARIANTS[0].atten),
    glass: new THREE.Color(VARIANTS[0].glass), lip: new THREE.Color(VARIANTS[0].lip), dots: new THREE.Color(VARIANTS[0].dots),
  };
  const btns = [...document.querySelectorAll("#heroSwitch button")];
  function setVariant(i, t) {
    if (i === current) return;
    current = i; spinStart = t; swapped = false;
    const v = VARIANTS[i];
    tgt.liquid.set(v.liquid); tgt.atten.set(v.atten); tgt.glass.set(v.glass); tgt.lip.set(v.lip); tgt.dots.set(v.dots);
    btns.forEach((b, k) => b.classList.toggle("is-active", k === i));
  }
  btns.forEach((b) => b.addEventListener("click", () => {
    const t = clock.getElapsedTime();
    pauseUntil = t + 14;
    setVariant(Number(b.dataset.bottle), t);
  }));
  let nextAuto = 8;
  const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

  /* ---------- Intro + loop ---------- */
  const clock = new THREE.Clock();
  const introStart = performance.now() + 1300;
  container.classList.add("ready");

  function tick() {
    requestAnimationFrame(tick);
    if (!visible) return;
    const t = clock.getElapsedTime();

    const intro = THREE.MathUtils.clamp((performance.now() - introStart) / 2200, 0, 1);
    const e = 1 - Math.pow(1 - intro, 4);

    smooth.lerp(mouse, 0.05);
    if (!dragging) { dragVel *= 0.94; dragRot += dragVel; }

    // Auto-cycle through the collection
    if (t > nextAuto && t > pauseUntil) { setVariant((current + 1) % VARIANTS.length, t); nextAuto = t + 8; }
    if (t < pauseUntil) nextAuto = Math.max(nextAuto, pauseUntil);

    // Spin + swap label at the half-way point
    const sp = THREE.MathUtils.clamp((t - spinStart) / SPIN, 0, 1);
    const spin = easeInOut(sp) * Math.PI * 2;
    if (!swapped && sp >= 0.5) { labelMat.map = labels[current]; labelMat.needsUpdate = true; swapped = true; }
    const k = 0.06;
    liquidMat.color.lerp(tgt.liquid, k); liquidMat.attenuationColor.lerp(tgt.atten, k);
    glassMat.color.lerp(tgt.glass, k); lipMesh.material.color.lerp(tgt.lip, k);
    particles.material.color.lerp(tgt.dots, k);

    // Bottle motion
    const idle = Math.sin(t * 0.35) * 0.42;
    bottle.rotation.y = (1 - e) * -2.4 + spin + idle + dragRot + scrollP * 1.4 + smooth.x * 0.18;
    pivot.rotation.x = smooth.y * 0.08 + 0.04;
    pivot.rotation.z = Math.sin(t * 0.6) * 0.012;

    const bob = Math.sin(t * 0.9) * 0.06;
    pivot.position.y = basePivotY + bob + (1 - e) * -0.6 + scrollP * 0.8;
    shadow.material.opacity = (0.85 - bob * 2) * e * (1 - Math.min(scrollP, 1) * 0.8);
    shadow.position.y = baseShadowY;

    // Particles drift
    const p = pGeo.attributes.position.array;
    for (let i = 0; i < COUNT; i++) {
      p[i * 3 + 1] += 0.0015 + Math.sin(t + seeds[i]) * 0.0006;
      p[i * 3] += Math.cos(t * 0.5 + seeds[i]) * 0.0008;
      if (p[i * 3 + 1] > 2.6) p[i * 3 + 1] = -2.6;
    }
    pGeo.attributes.position.needsUpdate = true;
    particles.material.opacity = 0.45 * e;
    particles.rotation.y = smooth.x * 0.05;

    camera.position.x = smooth.x * 0.15;
    camera.lookAt(0, 0.1, 0);

    renderer.render(scene, camera);
  }
  tick();
}

/* ================= Textures ================= */

function makeBackdrop() {
  const c = document.createElement("canvas");
  c.width = 1024; c.height = 1024;
  const g = c.getContext("2d");
  const lin = g.createLinearGradient(0, 0, 0, 1024);
  lin.addColorStop(0, "#ffffff");
  lin.addColorStop(1, "#f7f3ee");
  g.fillStyle = lin; g.fillRect(0, 0, 1024, 1024);
  const rad = g.createRadialGradient(700, 480, 20, 700, 480, 620);
  rad.addColorStop(0, "rgba(250,232,230,0.85)");
  rad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = rad; g.fillRect(0, 0, 1024, 1024);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeShadowTexture() {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 256;
  const g = c.getContext("2d");
  const r = g.createRadialGradient(256, 128, 10, 256, 128, 250);
  r.addColorStop(0, "rgba(60,10,15,0.55)");
  r.addColorStop(0.35, "rgba(80,15,20,0.22)");
  r.addColorStop(1, "rgba(80,15,20,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 512, 256);
  return new THREE.CanvasTexture(c);
}

function makeDotTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(255,255,255,1)");
  r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

async function makeLabelTexture(renderer, productName = "Sensation V1") {
  const timeout = new Promise((res) => setTimeout(res, 2500));
  try {
    await Promise.race([
      Promise.all([
        document.fonts.load('600 260px "Cormorant Garamond"'),
        document.fonts.load('400 60px "Jost"'),
        document.fonts.load('500 52px "Jost"'),
        document.fonts.load('110px "Pinyon Script"'),
      ]),
      timeout,
    ]);
  } catch { /* fall back to system fonts */ }

  const Wc = 1024, Hc = 992;
  const c = document.createElement("canvas");
  c.width = Wc; c.height = Hc;
  const g = c.getContext("2d");

  // Paper
  g.fillStyle = "#f4efe6";
  g.fillRect(0, 0, Wc, Hc);
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = `rgba(120,100,80,${Math.random() * 0.05})`;
    g.fillRect(Math.random() * Wc, Math.random() * Hc, 1.4, 1.4);
  }

  const crimson = "#6c1020";
  g.textAlign = "center";
  g.textBaseline = "alphabetic";

  // Fresco
  g.fillStyle = crimson;
  g.font = '600 250px "Cormorant Garamond", Georgia, serif';
  g.fillText("Fresco", Wc / 2, 380);

  // FRAGRANCES with rules
  const spaced = (text, x, y, spacing) => {
    const chars = [...text];
    const widths = chars.map((ch) => g.measureText(ch).width);
    const total = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1);
    let cx = x - total / 2;
    g.textAlign = "left";
    chars.forEach((ch, i) => { g.fillText(ch, cx, y); cx += widths[i] + spacing; });
    g.textAlign = "center";
    return total;
  };
  g.font = '500 50px "Jost", Arial, sans-serif';
  const tw = spaced("FRAGRANCES", Wc / 2, 492, 14);
  g.strokeStyle = crimson; g.lineWidth = 3;
  g.beginPath();
  g.moveTo(Wc / 2 - tw / 2 - 150, 474); g.lineTo(Wc / 2 - tw / 2 - 30, 474);
  g.moveTo(Wc / 2 + tw / 2 + 30, 474); g.lineTo(Wc / 2 + tw / 2 + 150, 474);
  g.stroke();

  // Sensation V1
  g.fillStyle = "#4a2328";
  g.font = '400 62px "Jost", Arial, sans-serif';
  spaced(productName, Wc / 2, 720, 3);

  // Eau de parfum (script)
  g.fillStyle = crimson;
  g.font = '112px "Pinyon Script", "Brush Script MT", cursive';
  g.fillText("Eau de parfum", Wc / 2, 850);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}
