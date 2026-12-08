import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { cssColorToRgb } from "@/lib/css-color";

/**
 * Shared 3D stage for the whole bot: one real WebGL glass object refracting a
 * painted backdrop, mounted once behind every page. It reads the same semantic
 * tokens as the rest of the interface, so a palette change moves the scene too.
 */

const BG_VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const BG_FRAG = `uniform sampler2D uTex; varying vec2 vUv;
void main(){
  gl_FragColor = texture2D(uTex, vUv);
  #include <colorspace_fragment>
}`;

const GLASS_VERT = `varying vec3 vNormal; varying vec3 vEye;
void main(){
  vec4 worldPos = modelMatrix * vec4(position, 1.0);
  vec4 mvPos = viewMatrix * worldPos;
  gl_Position = projectionMatrix * mvPos;
  vNormal = normalize(normalMatrix * normal);
  vEye = normalize(mvPos.xyz);
}`;

const GLASS_FRAG = `uniform sampler2D uTexture; uniform vec2 uResolution;
varying vec3 vNormal; varying vec3 vEye;
const int LOOP = 6;
void main(){
  vec2 uv = gl_FragCoord.xy / uResolution;
  vec3 n = normalize(vNormal);
  vec3 eye = normalize(vEye);
  vec3 color = vec3(0.0);
  for (int i = 0; i < LOOP; i++) {
    float slide = float(i) / float(LOOP) * 0.05;
    color += texture2D(uTexture, uv + refract(eye, n, 1.18).xy * (0.26 + slide) * 0.7).rgb;
  }
  color /= float(LOOP);
  float luma = dot(color, vec3(0.2125, 0.7154, 0.0721));
  color = mix(vec3(luma), color, 1.18);
  vec3 light = normalize(vec3(-1.0, 1.0, 1.0));
  vec3 halfVec = normalize(-eye + light);
  color += pow(max(dot(n, halfVec), 0.0), 55.0) * 0.9;
  float f = pow(1.0 + dot(eye, n), 4.0);
  color = mix(color, vec3(1.0), clamp(f, 0.0, 1.0) * 0.55);
  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
}`;

function tokenHex(name: string, fallback: string) {
  const rgb = cssColorToRgb(getComputedStyle(document.documentElement).getPropertyValue(name).trim());
  if (!rgb) return fallback;
  return `#${rgb.map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
}

/** Paint the backdrop the glass will bend: field, glow, hairline grid, sparks. */
function paintBackdrop(canvas: HTMLCanvasElement, width: number, height: number, dpr: number) {
  canvas.width = Math.max(1, Math.round(width * dpr));
  canvas.height = Math.max(1, Math.round(height * dpr));
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const field = tokenHex("--background", "#102a2e");
  const deep = tokenHex("--poster-ink", "#0b2024");
  const lime = tokenHex("--primary", "#ccff00");
  const coral = tokenHex("--accent", "#ff7a45");
  const azure = tokenHex("--poster-blue", "#4fb3ff");

  const wash = ctx.createLinearGradient(0, 0, width, height);
  wash.addColorStop(0, deep);
  wash.addColorStop(0.55, field);
  wash.addColorStop(1, deep);
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, width, height);

  const glow = (x: number, y: number, r: number, color: string, alpha: number) => {
    const radial = ctx.createRadialGradient(x, y, 0, x, y, r);
    radial.addColorStop(0, color);
    radial.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = alpha;
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, width, height);
    ctx.globalAlpha = 1;
  };
  glow(width * 0.18, height * 0.16, Math.max(width, height) * 0.5, lime, 0.2);
  glow(width * 0.86, height * 0.78, Math.max(width, height) * 0.45, coral, 0.16);
  glow(width * 0.62, height * 0.35, Math.max(width, height) * 0.4, azure, 0.12);

  ctx.strokeStyle = "rgba(255,255,255,0.05)";
  ctx.lineWidth = 1;
  const step = Math.max(48, Math.min(width, height) / 9);
  for (let x = 0; x <= width; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y <= height; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  ctx.fillStyle = "rgba(255,255,255,0.5)";
  for (let i = 0; i < 90; i++) {
    const x = Math.random() * width;
    const y = Math.random() * height;
    const r = Math.random() * 1.6 + 0.3;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function Scene3D() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "low-power" });
    } catch {
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(dpr);
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(0, 0, 10);
    camera.lookAt(0, 0, 0);

    const backdropCanvas = document.createElement("canvas");
    const backdropTexture = new THREE.CanvasTexture(backdropCanvas);
    backdropTexture.colorSpace = THREE.SRGBColorSpace;
    backdropTexture.minFilter = THREE.LinearFilter;
    backdropTexture.magFilter = THREE.LinearFilter;
    backdropTexture.generateMipmaps = false;

    const bgScene = new THREE.Scene();
    const bgQuad = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        vertexShader: BG_VERT,
        fragmentShader: BG_FRAG,
        uniforms: { uTex: { value: backdropTexture } },
        depthTest: false,
        depthWrite: false,
      }),
    );
    bgQuad.frustumCulled = false;
    bgScene.add(bgQuad);

    const glassMaterial = new THREE.ShaderMaterial({
      vertexShader: GLASS_VERT,
      fragmentShader: GLASS_FRAG,
      uniforms: {
        uTexture: { value: null },
        uResolution: { value: new THREE.Vector2(1, 1) },
      },
    });

    const scene = new THREE.Scene();
    const pivot = new THREE.Group();
    const spinner = new THREE.Group();
    spinner.rotation.set(-0.4, 0.6, 0.16);
    pivot.add(spinner);
    scene.add(pivot);

    const core = new THREE.Mesh(new RoundedBoxGeometry(1, 1, 1, 6, 0.18), glassMaterial);
    spinner.add(core);

    const shardGeometry = new THREE.IcosahedronGeometry(0.16, 0);
    const shardPaths = [0, 1, 2].map((index) => ({
      orbit: (index / 3) * Math.PI * 2,
      radius: 1.55 + index * 0.35,
      tilt: 0.35 + index * 0.22,
    }));
    const shards = shardPaths.map(() => {
      const shard = new THREE.Mesh(shardGeometry, glassMaterial);
      spinner.add(shard);
      return shard;
    });

    const renderTarget = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
    glassMaterial.uniforms["uTexture"]!.value = renderTarget.texture;

    let disposed = false;
    const layout = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      const rtWidth = Math.max(1, Math.round(width * dpr * 0.5));
      const rtHeight = Math.max(1, Math.round(height * dpr * 0.5));
      renderTarget.setSize(rtWidth, rtHeight);
      glassMaterial.uniforms["uResolution"]!.value.set(
        Math.round(width * dpr),
        Math.round(height * dpr),
      );
      paintBackdrop(backdropCanvas, width, height, dpr);
      backdropTexture.needsUpdate = true;

      const visibleHeight = 2 * Math.tan(THREE.MathUtils.degToRad(34) / 2) * 10;
      const visibleWidth = visibleHeight * camera.aspect;
      const compact = width < 760;
      pivot.position.set(
        (compact ? 0.28 : 0.33) * visibleWidth,
        (0.5 - (compact ? 0.3 : 0.42)) * visibleHeight,
        0,
      );
      const span = Math.min(height * (compact ? 0.5 : 0.42), width * (compact ? 0.62 : 0.34));
      pivot.scale.setScalar((span / height) * visibleHeight);
    };

    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const onPointer = (event: PointerEvent) => {
      pointer.tx = (event.clientX / window.innerWidth - 0.5) * 2;
      pointer.ty = (event.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("pointermove", onPointer, { passive: true });

    let visible = true;
    const onVisibility = () => { visible = !document.hidden; };
    document.addEventListener("visibilitychange", onVisibility);

    const X = new THREE.Vector3(1, 0, 0);
    const Y = new THREE.Vector3(0, 1, 0);
    const q = new THREE.Quaternion();
    let frame = 0;
    let elapsed = 0;
    let last = performance.now();

    const draw = () => {
      renderer.setRenderTarget(renderTarget);
      renderer.render(bgScene, camera);
      renderer.setRenderTarget(null);
      renderer.render(bgScene, camera);
      renderer.autoClear = false;
      renderer.clearDepth();
      renderer.render(scene, camera);
      renderer.autoClear = true;
    };

    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (disposed || !visible) return;
      elapsed += dt;
      pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * 3);
      pointer.y += (pointer.ty - pointer.y) * Math.min(1, dt * 3);
      camera.position.x = pointer.x * 0.55;
      camera.position.y = -pointer.y * 0.4;
      camera.lookAt(0, 0, 0);
      spinner.quaternion.premultiply(q.setFromAxisAngle(Y, dt * 0.22));
      spinner.quaternion.premultiply(q.setFromAxisAngle(X, dt * 0.07));
      shards.forEach((shard, index) => {
        const path = shardPaths[index] ?? shardPaths[0]!;
        const angle = path.orbit + elapsed * (0.32 + index * 0.1);
        shard.position.set(
          Math.cos(angle) * path.radius,
          Math.sin(angle * 0.8) * path.tilt,
          Math.sin(angle) * path.radius,
        );
        shard.rotation.set(angle * 0.7, angle, 0);
      });
      draw();
    };

    layout();
    const resize = () => layout();
    window.addEventListener("resize", resize);
    if (calm) {
      draw();
    } else {
      frame = requestAnimationFrame(loop);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointer);
      document.removeEventListener("visibilitychange", onVisibility);
      core.geometry.dispose();
      shardGeometry.dispose();
      bgQuad.geometry.dispose();
      (bgQuad.material as THREE.Material).dispose();
      glassMaterial.dispose();
      renderTarget.dispose();
      backdropTexture.dispose();
      renderer.dispose();
    };
  }, []);

  return <canvas ref={canvasRef} className="scene3d" aria-hidden="true" />;
}

export default Scene3D;
