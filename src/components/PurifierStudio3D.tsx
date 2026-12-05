import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { ArrowRight, ChevronDown, ChevronUp, Droplets, RotateCcw, ShoppingBag } from 'lucide-react';
import { ONLINE_CHECKOUT_ENABLED } from '../config/storeMode';
import { useLanguage } from '../context/LanguageContext';
import { PURIFIER_PRODUCTS } from '../data/products';
import { ArtworkKind, PurifierProduct } from '../types/commerce';

interface PurifierStudio3DProps {
  products?: PurifierProduct[];
  initialProductId?: string;
  onAddToCart: (product: PurifierProduct) => void;
  onInspectProduct: (product: PurifierProduct) => void;
}

type FinishPreset = 'arctic' | 'navy' | 'titanium';
type CameraPreset = 'hero' | 'cutaway' | 'top' | 'spout';

interface ExplodablePart {
  obj: THREE.Object3D;
  basePos: THREE.Vector3;
  offset: THREE.Vector3;
}

// Pre-allocated scratch math helpers (Zero GC inside animation loop)
const _vec3 = new THREE.Vector3();
const _targetCamPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3(1, 1, 1);

const FINISH_COLORS: Record<
  FinishPreset,
  { label: string; hex: string; color: number; roughness: number; metalness: number }
> = {
  arctic: { label: 'Arctic White', hex: '#f7fafc', color: 0xf7fafc, roughness: 0.24, metalness: 0.06 },
  navy: { label: 'Oceanic Navy', hex: '#142c47', color: 0x142c47, roughness: 0.32, metalness: 0.22 },
  titanium: { label: 'Brushed Steel', hex: '#cbd5e1', color: 0xcbd5e1, roughness: 0.22, metalness: 0.88 },
};

const CAMERA_PRESETS: Record<CameraPreset, { label: string; pos: [number, number, number]; target: [number, number, number] }> = {
  hero: { label: 'Hero 3/4', pos: [2.35, 1.55, 3.05], target: [0, 0.88, 0] },
  cutaway: { label: 'Internal', pos: [0.35, 1.15, 2.75], target: [0, 0.9, 0] },
  top: { label: 'Top Array', pos: [0.1, 3.35, 1.45], target: [0, 0.85, 0] },
  spout: { label: 'Dispense', pos: [-1.8, 1.05, 2.25], target: [0, 0.62, 0.25] },
};

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createBrushedMetalTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 2) {
      const shade = 112 + Math.floor(Math.sin(y * 0.7) * 18 + (y % 5) * 4);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(0, y, 256, 1);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 14, 128, 128, 124);
    grad.addColorStop(0, 'rgba(10, 37, 64, 0.45)');
    grad.addColorStop(0.55, 'rgba(10, 37, 64, 0.16)');
    grad.addColorStop(1, 'rgba(10, 37, 64, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createDisplayCanvasTexture(
  title: string,
  metric: string,
  sub: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#071b30';
    ctx.fillRect(0, 0, 512, 256);

    ctx.strokeStyle = '#0088ff';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, 492, 236);

    ctx.fillStyle = '#75d1ff';
    ctx.font = '600 26px sans-serif';
    ctx.fillText(title, 34, 64);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 72px monospace';
    ctx.fillText(metric, 34, 152);

    ctx.fillStyle = '#00c2ff';
    ctx.font = '600 24px sans-serif';
    ctx.fillText(sub, 34, 210);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createRoundedBoxGeometry(w: number, h: number, d: number, r: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const hw = w / 2 - r;
  const hh = h / 2 - r;
  shape.moveTo(-hw, -h / 2);
  shape.lineTo(hw, -h / 2);
  shape.quadraticCurveTo(w / 2, -h / 2, w / 2, -hh);
  shape.lineTo(w / 2, hh);
  shape.quadraticCurveTo(w / 2, h / 2, hw, h / 2);
  shape.lineTo(-hw, h / 2);
  shape.quadraticCurveTo(-w / 2, h / 2, -w / 2, hh);
  shape.lineTo(-w / 2, -hh);
  shape.quadraticCurveTo(-w / 2, -h / 2, -hw, -h / 2);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: d,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 4,
    curveSegments: 12,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

export const PurifierStudio3D: React.FC<PurifierStudio3DProps> = ({
  products = PURIFIER_PRODUCTS,
  initialProductId,
  onAddToCart,
  onInspectProduct,
}) => {
  const { formatPrice } = useLanguage();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const safeProducts = products.length > 0 ? products : PURIFIER_PRODUCTS;

  const [selectedProductId, setSelectedProductId] = useState<string>(
    initialProductId ?? safeProducts[0].id
  );
  const [finish, setFinish] = useState<FinishPreset>('arctic');
  const [explodeTarget, setExplodeTarget] = useState<number>(0);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('hero');
  const [isFlowing, setIsFlowing] = useState<boolean>(true);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [contextLost, setContextLost] = useState<boolean>(false);

  const selectedProduct = useMemo(
    () => safeProducts.find((p) => p.id === selectedProductId) ?? safeProducts[0],
    [selectedProductId, safeProducts]
  );

  // Refs synced to live animation loop without rebuilding WebGL context
  const explodeTargetRef = useRef(explodeTarget);
  explodeTargetRef.current = explodeTarget;

  const isFlowingRef = useRef(isFlowing);
  isFlowingRef.current = isFlowing;

  const rebuildModelRef = useRef<((kind: ArtworkKind, prod: PurifierProduct) => void) | null>(null);
  const updateFinishRef = useRef<((f: FinishPreset) => void) | null>(null);
  const triggerCameraPresetRef = useRef<((preset: CameraPreset) => void) | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'h' && !(e.target instanceof HTMLInputElement)) {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setContextLost(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth, container.clientHeight);

    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xeaf4fc);
    scene.fog = new THREE.FogExp2(0xeaf4fc, 0.032);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTex = pmremGenerator.fromScene(roomEnv, 0.04).texture;
    scene.environment = envTex;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      40,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.1,
      50
    );
    camera.position.set(...CAMERA_PRESETS.hero.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.target.set(...CAMERA_PRESETS.hero.target);
    controls.minDistance = 1.4;
    controls.maxDistance = 6.5;
    controls.maxPolarAngle = Math.PI * 0.49;

    let cameraTransitioning = false;
    controls.addEventListener('start', () => {
      cameraTransitioning = false;
    });

    // Studio Lighting Rig (warm key + cool hemisphere + cyan rim + RectAreaLight on GPU)
    const hemiLight = new THREE.HemisphereLight(0xd9eeff, 0x8ea6bf, 0.8);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff6eb, 2.2);
    keyLight.position.set(3.5, 5.2, 4.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 16;
    keyLight.shadow.camera.left = -3.2;
    keyLight.shadow.camera.right = 3.2;
    keyLight.shadow.camera.top = 3.2;
    keyLight.shadow.camera.bottom = -3.2;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x75d1ff, 1.15);
    rimLight.position.set(-3.8, 2.6, -3.4);
    scene.add(rimLight);

    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softbox = new THREE.RectAreaLight(0xffffff, 2.8, 3.2, 2.2);
      softbox.position.set(-2.6, 2.8, 2.6);
      softbox.lookAt(0, 0.9, 0);
      scene.add(softbox);
    }

    // Studio Floor & Architectural Pedestal
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const brushedTex = createBrushedMetalTexture(maxAniso);
    const contactTex = createContactShadowTexture();

    const floorGeo = new THREE.CircleGeometry(14, 64);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xe3effa,
      roughness: 0.78,
      metalness: 0.04,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -0.04;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const plinthGeo = new THREE.CylinderGeometry(1.18, 1.24, 0.04, 64);
    const plinthMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.35,
      metalness: 0.08,
    });
    const plinthMesh = new THREE.Mesh(plinthGeo, plinthMat);
    plinthMesh.position.y = -0.02;
    plinthMesh.receiveShadow = true;
    scene.add(plinthMesh);

    const ringGeo = new THREE.RingGeometry(1.16, 1.185, 64);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x0088ff,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = 0.002;
    scene.add(ringMesh);

    const shadowPlaneGeo = new THREE.PlaneGeometry(1.9, 1.9);
    const shadowPlaneMat = new THREE.MeshBasicMaterial({
      map: contactTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.75,
    });
    const shadowPlane = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.004;
    scene.add(shadowPlane);

    // Shared Materials Library
    const chassisMat = new THREE.MeshPhysicalMaterial({
      color: FINISH_COLORS.arctic.color,
      roughness: FINISH_COLORS.arctic.roughness,
      metalness: FINISH_COLORS.arctic.metalness,
      clearcoat: 0.45,
      clearcoatRoughness: 0.18,
    });
    const navyAccentMat = new THREE.MeshStandardMaterial({
      color: 0x0a2540,
      roughness: 0.42,
      metalness: 0.18,
    });
    const brushedSteelMat = new THREE.MeshPhysicalMaterial({
      color: 0xdbe4ee,
      roughness: 0.24,
      metalness: 0.92,
      roughnessMap: brushedTex,
      anisotropy: 0.75,
    });
    const copperMat = new THREE.MeshStandardMaterial({
      color: 0xc87544,
      roughness: 0.22,
      metalness: 0.92,
      roughnessMap: brushedTex,
    });
    const azureCartridgeMat = new THREE.MeshStandardMaterial({
      color: 0x005baf,
      roughness: 0.48,
      metalness: 0.12,
    });
    const sedimentMat = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.82,
      metalness: 0.02,
    });
    const carbonMat = new THREE.MeshStandardMaterial({
      color: 0x242c36,
      roughness: 0.78,
      metalness: 0.08,
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xd8f0ff,
      roughness: 0.06,
      metalness: 0,
      transmission: isSoftwareGl ? 0 : 0.85,
      transparent: true,
      opacity: isSoftwareGl ? 0.36 : 1,
      ior: 1.5,
      thickness: 0.2,
      depthWrite: false,
    });
    const waterCoreMat = new THREE.MeshPhysicalMaterial({
      color: 0x0099ff,
      roughness: 0.1,
      metalness: 0,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    });
    const cyanGlowMat = new THREE.MeshStandardMaterial({
      color: 0x00c2ff,
      emissive: 0x00aaff,
      emissiveIntensity: 1.1,
      roughness: 0.25,
    });

    // Dynamic Product Group + Explodable Registry
    const productRoot = new THREE.Group();
    scene.add(productRoot);
    let explodables: ExplodablePart[] = [];
    let currentDisplayTex: THREE.CanvasTexture | null = null;
    const dynamicGeometries: THREE.BufferGeometry[] = [];
    const dynamicMaterials: THREE.Material[] = [];

    const registerExplodable = (obj: THREE.Object3D, ox: number, oy: number, oz: number) => {
      explodables.push({
        obj,
        basePos: obj.position.clone(),
        offset: new THREE.Vector3(ox, oy, oz),
      });
    };

    const clearProductRoot = () => {
      while (productRoot.children.length > 0) {
        productRoot.remove(productRoot.children[0]);
      }
      dynamicGeometries.forEach((g) => g.dispose());
      dynamicGeometries.length = 0;
      dynamicMaterials.forEach((m) => m.dispose());
      dynamicMaterials.length = 0;
      if (currentDisplayTex) {
        currentDisplayTex.dispose();
        currentDisplayTex = null;
      }
      explodables = [];
    };

    const buildModel = (kind: ArtworkKind, product: PurifierProduct) => {
      clearProductRoot();

      const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
        dynamicGeometries.push(g);
        return g;
      };

      if (kind === 'wall-mount' || kind === 'ionizer') {
        const isIonizer = kind === 'ionizer';
        const chassisH = isIonizer ? 1.38 : 1.48;
        const chassisW = isIonizer ? 0.94 : 0.88;

        // 1. Rear Mount Backplate (primary chassis anchor, bottom at y = 0)
        const backMesh = new THREE.Mesh(
          trackGeo(createRoundedBoxGeometry(chassisW, chassisH, 0.24, 0.08)),
          chassisMat
        );
        backMesh.position.set(0, chassisH / 2 + 0.03, -0.14);
        backMesh.castShadow = true;
        backMesh.receiveShadow = true;
        productRoot.add(backMesh);
        registerExplodable(backMesh, 0, 0, -0.22);

        // 2. Front Sculpted Visor Door
        const frontShell = new THREE.Mesh(
          trackGeo(createRoundedBoxGeometry(chassisW - 0.04, chassisH * 0.44, 0.24, 0.06)),
          chassisMat
        );
        frontShell.position.set(0, chassisH * 0.74, 0.14);
        frontShell.castShadow = true;
        productRoot.add(frontShell);
        registerExplodable(frontShell, 0, 0.14, 0.48);

        // 3. Navy Lower Skirt
        const skirt = new THREE.Mesh(
          trackGeo(createRoundedBoxGeometry(chassisW - 0.04, chassisH * 0.36, 0.22, 0.06)),
          navyAccentMat
        );
        skirt.position.set(0, chassisH * 0.22, 0.12);
        skirt.castShadow = true;
        productRoot.add(skirt);
        registerExplodable(skirt, 0, -0.05, 0.42);

        // 4. Digital Telemetry Visor Screen
        currentDisplayTex = createDisplayCanvasTexture(
          isIonizer ? 'ALKAPURE ORP' : 'PUREFLOW TDS',
          isIonizer ? '9.2 pH' : '028 ppm',
          isIonizer ? '-250 mV · STAGE 8' : '95% REJECT · UV-C ON',
          maxAniso
        );
        const screenMat = new THREE.MeshStandardMaterial({
          map: currentDisplayTex,
          roughness: 0.18,
          metalness: 0.1,
          emissive: 0x0a2540,
          emissiveIntensity: 0.35,
        });
        dynamicMaterials.push(screenMat);
        const screenMesh = new THREE.Mesh(
          trackGeo(new THREE.PlaneGeometry(0.46, 0.22)),
          screenMat
        );
        screenMesh.position.set(0, chassisH * 0.75, 0.3);
        productRoot.add(screenMesh);
        registerExplodable(screenMesh, 0, 0.14, 0.56);

        // 5. Internal 4-Cartridge Filtration Bank (revealed on explode!)
        const cartridgeSpecs = [
          { x: -0.27, mat: sedimentMat, r: 0.072 },
          { x: -0.09, mat: carbonMat, r: 0.072 },
          { x: 0.09, mat: azureCartridgeMat, r: 0.076 },
          { x: 0.27, mat: isIonizer ? brushedSteelMat : copperMat, r: 0.072 },
        ];
        cartridgeSpecs.forEach((spec, idx) => {
          const cartGroup = new THREE.Group();
          const body = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(spec.r, spec.r, 0.72, 24)),
            spec.mat
          );
          body.castShadow = true;
          const capTop = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(spec.r * 0.65, spec.r * 0.85, 0.08, 20)),
            navyAccentMat
          );
          capTop.position.y = 0.4;
          cartGroup.add(body, capTop);
          cartGroup.position.set(spec.x, 0.82, 0.02);
          productRoot.add(cartGroup);
          registerExplodable(cartGroup, (idx - 1.5) * 0.12, 0.04 * (idx % 2), 0.18);
        });

        // 6. Crystalline Glass Reservoir Window + Water Volume
        const glassWin = new THREE.Mesh(
          trackGeo(createRoundedBoxGeometry(chassisW - 0.12, 0.42, 0.2, 0.04)),
          glassMat
        );
        glassWin.renderOrder = 3;
        glassWin.position.set(0, 0.56, 0.16);
        productRoot.add(glassWin);
        registerExplodable(glassWin, 0, 0, 0.36);

        const waterFill = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(chassisW - 0.2, 0.28, 0.14)),
          waterCoreMat
        );
        waterFill.renderOrder = 2;
        waterFill.position.set(0, 0.51, 0.14);
        productRoot.add(waterFill);
        registerExplodable(waterFill, 0, 0, 0.28);

        // 7. Chrome Dispense Spout (TubeGeometry) + Aqua LED Halo
        const spoutCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0.48, 0.24),
          new THREE.Vector3(0, 0.44, 0.36),
          new THREE.Vector3(0, 0.36, 0.4),
        ]);
        const spoutMesh = new THREE.Mesh(
          trackGeo(new THREE.TubeGeometry(spoutCurve, 20, 0.022, 12, false)),
          brushedSteelMat
        );
        spoutMesh.castShadow = true;
        productRoot.add(spoutMesh);
        registerExplodable(spoutMesh, 0, -0.05, 0.48);

        const haloRing = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(0.055, 0.01, 12, 32)),
          cyanGlowMat
        );
        haloRing.position.set(0, 0.48, 0.29);
        productRoot.add(haloRing);
        registerExplodable(haloRing, 0, -0.05, 0.48);

        // 8. Drip Tray at bottom front
        const dripTray = new THREE.Mesh(
          trackGeo(createRoundedBoxGeometry(0.42, 0.05, 0.2, 0.02)),
          navyAccentMat
        );
        dripTray.position.set(0, 0.055, 0.34);
        dripTray.castShadow = true;
        productRoot.add(dripTray);
        registerExplodable(dripTray, 0, -0.04, 0.48);
      } else if (kind === 'under-sink') {
        // 1. Compact Tankless Manifold Cabinet
        const mainBox = new THREE.Mesh(
          trackGeo(createRoundedBoxGeometry(0.56, 1.08, 0.72, 0.06)),
          chassisMat
        );
        mainBox.position.set(-0.22, 0.58, 0);
        mainBox.castShadow = true;
        mainBox.receiveShadow = true;
        productRoot.add(mainBox);
        registerExplodable(mainBox, -0.14, 0, -0.16);

        // 2. Brushed Steel Front Faceplate
        const plate = new THREE.Mesh(
          trackGeo(createRoundedBoxGeometry(0.5, 0.98, 0.05, 0.04)),
          brushedSteelMat
        );
        plate.position.set(-0.22, 0.58, 0.41);
        plate.castShadow = true;
        productRoot.add(plate);
        registerExplodable(plate, -0.14, 0, 0.45);

        // 3. Three Bayonet Cartridges Inside
        const mats = [sedimentMat, carbonMat, azureCartridgeMat];
        mats.forEach((m, i) => {
          const cyl = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.082, 0.082, 0.76, 24)),
            m
          );
          cyl.position.set(-0.22 + (i - 1) * 0.14, 0.56, 0.08);
          cyl.castShadow = true;
          productRoot.add(cyl);
          registerExplodable(cyl, -0.14 + (i - 1) * 0.08, 0.16, 0.22);
        });

        // 4. Tall Gooseneck Brushed Nickel Faucet (Lathe base + Tube neck)
        const faucetGroup = new THREE.Group();
        const pts = [
          new THREE.Vector2(0, 0),
          new THREE.Vector2(0.08, 0),
          new THREE.Vector2(0.075, 0.04),
          new THREE.Vector2(0.042, 0.06),
          new THREE.Vector2(0.042, 0.22),
          new THREE.Vector2(0.024, 0.24),
        ];
        const baseMesh = new THREE.Mesh(
          trackGeo(new THREE.LatheGeometry(pts, 28)),
          brushedSteelMat
        );
        baseMesh.castShadow = true;

        const neckCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0.22, 0),
          new THREE.Vector3(0, 0.78, 0),
          new THREE.Vector3(0.08, 0.94, 0),
          new THREE.Vector3(0.24, 0.92, 0),
          new THREE.Vector3(0.28, 0.76, 0),
        ]);
        const neckMesh = new THREE.Mesh(
          trackGeo(new THREE.TubeGeometry(neckCurve, 32, 0.024, 16, false)),
          brushedSteelMat
        );
        neckMesh.castShadow = true;

        const ledBase = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(0.052, 0.008, 12, 32)),
          cyanGlowMat
        );
        ledBase.rotation.x = Math.PI / 2;
        ledBase.position.y = 0.045;

        faucetGroup.add(baseMesh, neckMesh, ledBase);
        faucetGroup.position.set(0.45, 0, 0.1);
        productRoot.add(faucetGroup);
        registerExplodable(faucetGroup, 0.28, 0.08, 0.16);
      } else if (kind === 'commercial') {
        // 1. Stainless Tubular Frame Skid
        const frameGroup = new THREE.Group();
        const railGeo = trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 1.38, 12));
        const crossGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.92, 12));
        [
          [-0.44, -0.26],
          [0.44, -0.26],
          [-0.44, 0.26],
          [0.44, 0.26],
        ].forEach(([px, pz]) => {
          const post = new THREE.Mesh(railGeo, brushedSteelMat);
          post.position.set(px, 0.71, pz);
          post.castShadow = true;
          frameGroup.add(post);
        });
        [0.08, 1.38].forEach((py) => {
          [-0.26, 0.26].forEach((pz) => {
            const bar = new THREE.Mesh(crossGeo, brushedSteelMat);
            bar.rotation.z = Math.PI / 2;
            bar.position.set(0, py, pz);
            frameGroup.add(bar);
          });
        });
        productRoot.add(frameGroup);

        // 2. Twin Tall Vertical RO Membrane Vessels
        [-0.2, 0.08].forEach((vx, idx) => {
          const vessel = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 1.18, 28)),
            chassisMat
          );
          vessel.position.set(vx, 0.76, 0.05);
          vessel.castShadow = true;
          productRoot.add(vessel);
          registerExplodable(vessel, (idx === 0 ? -0.1 : 0.05), 0.25, 0.22);
        });

        // 3. Jumbo Pre-Filter Blue Sump
        const sump = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.09, 0.085, 0.56, 24)),
          azureCartridgeMat
        );
        sump.position.set(-0.34, 0.44, 0.14);
        sump.castShadow = true;
        productRoot.add(sump);
        registerExplodable(sump, -0.24, 0, 0.26);

        // 4. Adjacent 40L Domed Stainless Hydro-Tank (LatheGeometry)
        const tankProfile = [
          new THREE.Vector2(0, 0.06),
          new THREE.Vector2(0.24, 0.06),
          new THREE.Vector2(0.26, 0.14),
          new THREE.Vector2(0.26, 0.72),
          new THREE.Vector2(0.22, 0.86),
          new THREE.Vector2(0.08, 0.94),
          new THREE.Vector2(0, 0.94),
        ];
        const tank = new THREE.Mesh(
          trackGeo(new THREE.LatheGeometry(tankProfile, 32)),
          brushedSteelMat
        );
        tank.position.set(0.56, 0, 0.06);
        tank.castShadow = true;
        productRoot.add(tank);
        registerExplodable(tank, 0.34, 0.06, 0.12);

        // 5. Control Panel & Pressure Gauge
        const ctrlBox = new THREE.Mesh(
          trackGeo(createRoundedBoxGeometry(0.36, 0.44, 0.18, 0.03)),
          navyAccentMat
        );
        ctrlBox.position.set(0.28, 1.12, 0.16);
        ctrlBox.castShadow = true;
        productRoot.add(ctrlBox);
        registerExplodable(ctrlBox, 0.1, 0.18, 0.32);
      } else if (kind === 'gas-geyser') {
        // 1. Rear Combustion Chassis Backplate
        const backPlate = new THREE.Mesh(
          trackGeo(createRoundedBoxGeometry(0.76, 1.24, 0.16, 0.05)),
          navyAccentMat
        );
        backPlate.position.set(0, 0.72, -0.14);
        backPlate.castShadow = true;
        productRoot.add(backPlate);
        registerExplodable(backPlate, 0, 0, -0.24);

        // 2. Front Sculpted Heater Cover
        const frontCover = new THREE.Mesh(
          trackGeo(createRoundedBoxGeometry(0.78, 1.26, 0.2, 0.07)),
          chassisMat
        );
        frontCover.position.set(0, 0.72, 0.14);
        frontCover.castShadow = true;
        productRoot.add(frontCover);
        registerExplodable(frontCover, 0, 0.05, 0.48);

        // 3. Top Exhaust Flue Hood
        const flue = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 0.16, 24)),
          brushedSteelMat
        );
        flue.position.set(0, 1.42, 0);
        flue.castShadow = true;
        productRoot.add(flue);
        registerExplodable(flue, 0, 0.24, 0);

        // 4. Internal Oxygen-Free Copper Heat Exchanger Coils (revealed on explode)
        for (let i = 0; i < 4; i++) {
          const coil = new THREE.Mesh(
            trackGeo(new THREE.TorusGeometry(0.18, 0.024, 12, 28)),
            copperMat
          );
          coil.rotation.x = Math.PI / 2;
          coil.position.set(0, 0.62 + i * 0.11, 0);
          coil.castShadow = true;
          productRoot.add(coil);
          registerExplodable(coil, 0, 0.06 * i, 0.14);
        }

        // 5. Digital Temperature Visor Screen
        currentDisplayTex = createDisplayCanvasTexture(
          'GAS WATER HEATER',
          '45 °C',
          product.flowLabel ?? '6 L/MIN · FLAME SAFE',
          maxAniso
        );
        const screenMat = new THREE.MeshStandardMaterial({
          map: currentDisplayTex,
          roughness: 0.18,
          metalness: 0.1,
          emissive: 0x0a2540,
          emissiveIntensity: 0.35,
        });
        dynamicMaterials.push(screenMat);
        const screenMesh = new THREE.Mesh(
          trackGeo(new THREE.PlaneGeometry(0.42, 0.2)),
          screenMat
        );
        screenMesh.position.set(0, 0.88, 0.275);
        productRoot.add(screenMesh);
        registerExplodable(screenMesh, 0, 0.05, 0.52);

        // 6. Three Rotary Control Dials + Brass Inlet/Outlet Manifolds
        [-0.2, 0, 0.2].forEach((dx) => {
          const knob = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.055, 0.06, 0.05, 24)),
            brushedSteelMat
          );
          knob.rotation.x = Math.PI / 2;
          knob.position.set(dx, 0.36, 0.27);
          productRoot.add(knob);
          registerExplodable(knob, dx * 0.2, 0.02, 0.52);

          const pipe = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.18, 16)),
            copperMat
          );
          pipe.position.set(dx, 0.05, 0.02);
          productRoot.add(pipe);
        });
      } else if (kind === 'dispenser') {
        // 1. Tall Floor-Standing Dispenser Body
        const lowerCabinet = new THREE.Mesh(
          trackGeo(createRoundedBoxGeometry(0.66, 0.72, 0.64, 0.05)),
          navyAccentMat
        );
        lowerCabinet.position.set(0, 0.38, 0);
        lowerCabinet.castShadow = true;
        lowerCabinet.receiveShadow = true;
        productRoot.add(lowerCabinet);
        registerExplodable(lowerCabinet, 0, -0.04, 0.1);

        const upperTower = new THREE.Mesh(
          trackGeo(createRoundedBoxGeometry(0.66, 0.78, 0.64, 0.05)),
          chassisMat
        );
        upperTower.position.set(0, 1.12, 0);
        upperTower.castShadow = true;
        productRoot.add(upperTower);
        registerExplodable(upperTower, 0, 0.14, 0);

        // 2. Front Brushed Steel Cabinet Door
        const door = new THREE.Mesh(
          trackGeo(createRoundedBoxGeometry(0.58, 0.6, 0.04, 0.03)),
          brushedSteelMat
        );
        door.position.set(0, 0.38, 0.34);
        productRoot.add(door);
        registerExplodable(door, 0, -0.04, 0.44);

        // 3. Internal SS304 Cold & Hot Reservoirs (revealed on explode)
        const coldTank = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.42, 24)),
          brushedSteelMat
        );
        coldTank.position.set(-0.14, 1.24, -0.02);
        productRoot.add(coldTank);
        registerExplodable(coldTank, -0.22, 0.2, 0.18);

        const hotTank = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.36, 24)),
          copperMat
        );
        hotTank.position.set(0.15, 1.24, -0.02);
        productRoot.add(hotTank);
        registerExplodable(hotTank, 0.22, 0.2, 0.18);

        // 4. Translucent 20L Top Water Reservoir
        const jar = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.44, 28)),
          glassMat
        );
        jar.position.set(0, 1.72, 0);
        jar.renderOrder = 3;
        productRoot.add(jar);
        registerExplodable(jar, 0, 0.38, 0);

        const waterJar = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.19, 0.19, 0.32, 24)),
          waterCoreMat
        );
        waterJar.position.set(0, 1.68, 0);
        waterJar.renderOrder = 2;
        productRoot.add(waterJar);
        registerExplodable(waterJar, 0, 0.38, 0);

        // 5. Triple Chrome Faucets + Drip Tray
        [-0.17, 0, 0.17].forEach((tx, idx) => {
          const tap = new THREE.Mesh(
            trackGeo(createRoundedBoxGeometry(0.07, 0.12, 0.12, 0.02)),
            idx === 0 ? copperMat : idx === 2 ? azureCartridgeMat : brushedSteelMat
          );
          tap.position.set(tx, 1.06, 0.38);
          productRoot.add(tap);
          registerExplodable(tap, tx * 0.25, 0.12, 0.42);
        });

        const tray = new THREE.Mesh(
          trackGeo(createRoundedBoxGeometry(0.56, 0.05, 0.18, 0.02)),
          navyAccentMat
        );
        tray.position.set(0, 0.82, 0.4);
        productRoot.add(tray);
        registerExplodable(tray, 0, 0.04, 0.44);
      } else {
        // Filter Kit: 4 Precision Cartridges Standing Side-by-Side
        const specs = [
          { x: -0.54, mat: sedimentMat, cap: navyAccentMat, h: 0.92 },
          { x: -0.18, mat: carbonMat, cap: chassisMat, h: 0.92 },
          { x: 0.18, mat: azureCartridgeMat, cap: chassisMat, h: 1.02 },
          { x: 0.54, mat: copperMat, cap: brushedSteelMat, h: 0.96 },
        ];
        specs.forEach((s, i) => {
          const group = new THREE.Group();
          const cyl = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.115, 0.115, s.h, 28)),
            s.mat
          );
          cyl.position.y = s.h / 2 + 0.04;
          cyl.castShadow = true;

          const topCap = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.07, 0.118, 0.08, 24)),
            s.cap
          );
          topCap.position.y = s.h + 0.06;

          const botCap = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.118, 0.118, 0.05, 24)),
            s.cap
          );
          botCap.position.y = 0.025;

          group.add(cyl, topCap, botCap);
          group.position.set(s.x, 0, 0);
          productRoot.add(group);
          registerExplodable(group, (i - 1.5) * 0.12, (i % 2) * 0.18, 0);
        });
      }
    };

    // Instanced Water Droplets (36 droplets, zero-GC loop)
    const DROPLET_COUNT = 36;
    const dropletGeo = new THREE.SphereGeometry(0.018, 10, 10);
    const dropletMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: 0x0088ff,
      emissiveIntensity: 0.45,
      roughness: 0.08,
      metalness: 0.1,
      transparent: true,
      opacity: 0.85,
    });
    const dropletInstanced = new THREE.InstancedMesh(dropletGeo, dropletMat, DROPLET_COUNT);
    dropletInstanced.frustumCulled = false;
    scene.add(dropletInstanced);

    const dropletPhases = Array.from({ length: DROPLET_COUNT }, (_, i) => i / DROPLET_COUNT);

    rebuildModelRef.current = buildModel;
    updateFinishRef.current = (f: FinishPreset) => {
      const cfg = FINISH_COLORS[f];
      chassisMat.color.setHex(cfg.color);
      chassisMat.roughness = cfg.roughness;
      chassisMat.metalness = cfg.metalness;
      chassisMat.needsUpdate = true;
    };
    triggerCameraPresetRef.current = (preset: CameraPreset) => {
      const target = CAMERA_PRESETS[preset];
      _targetCamPos.set(...target.pos);
      _targetLook.set(...target.target);
      cameraTransitioning = true;
    };

    buildModel(selectedProduct.artwork, selectedProduct);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Frame Loop with Software-WebGL afterDraw Pacing & Exponential Damping
    let frameId = 0;
    let currentExplode = 0;
    let lastTime = performance.now();
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      // Exponential damping for exploded view
      currentExplode = THREE.MathUtils.damp(currentExplode, explodeTargetRef.current, 7, dt);
      for (let i = 0; i < explodables.length; i++) {
        const part = explodables[i];
        _vec3.copy(part.basePos).addScaledVector(part.offset, currentExplode);
        part.obj.position.copy(_vec3);
      }

      // Exponential damping for camera preset transition
      if (cameraTransitioning) {
        const alpha = 1 - Math.exp(-6.5 * dt);
        camera.position.lerp(_targetCamPos, alpha);
        controls.target.lerp(_targetLook, alpha);
        if (
          camera.position.distanceToSquared(_targetCamPos) < 0.0004 &&
          controls.target.distanceToSquared(_targetLook) < 0.0004
        ) {
          cameraTransitioning = false;
        }
      }

      // Update Instanced Water Droplets
      const flowActive = isFlowingRef.current;
      dropletInstanced.visible = flowActive;
      if (flowActive) {
        for (let i = 0; i < DROPLET_COUNT; i++) {
          dropletPhases[i] = (dropletPhases[i] + dt * 0.42) % 1;
          const t = dropletPhases[i];
          const lane = (i % 4) - 1.5;
          if (t < 0.65) {
            const p = t / 0.65;
            _vec3.set(lane * 0.16, 1.18 - p * 0.68, 0.04 + Math.sin(p * Math.PI) * 0.06);
          } else {
            const p = (t - 0.65) / 0.35;
            _vec3.set(lane * 0.02, 0.38 - p * 0.32, 0.38);
          }
          _mat4.compose(_vec3, _quat, _scale);
          dropletInstanced.setMatrixAt(i, _mat4);
        }
        dropletInstanced.instanceMatrix.needsUpdate = true;
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      clearProductRoot();
      floorGeo.dispose();
      floorMat.dispose();
      plinthGeo.dispose();
      plinthMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      shadowPlaneGeo.dispose();
      shadowPlaneMat.dispose();
      dropletGeo.dispose();
      dropletMat.dispose();
      chassisMat.dispose();
      navyAccentMat.dispose();
      brushedSteelMat.dispose();
      copperMat.dispose();
      azureCartridgeMat.dispose();
      sedimentMat.dispose();
      carbonMat.dispose();
      glassMat.dispose();
      waterCoreMat.dispose();
      cyanGlowMat.dispose();
      brushedTex.dispose();
      contactTex.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  useEffect(() => {
    rebuildModelRef.current?.(selectedProduct.artwork, selectedProduct);
  }, [selectedProduct]);

  useEffect(() => {
    updateFinishRef.current?.(finish);
  }, [finish]);

  const handlePresetClick = (preset: CameraPreset) => {
    setCameraPreset(preset);
    triggerCameraPresetRef.current?.(preset);
  };

  return (
    <section
      className="relative w-full h-[calc(100vh-77px)] min-h-[580px] overflow-hidden bg-[#eaf4fc]"
      aria-label="Interactive 3D Water Purifier Studio"
    >
      {/* Isolated WebGL Mount Container */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* WebGL Context Lost Fallback */}
      {contextLost && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#f4f9fd] p-6">
          <div className="max-w-md bg-white border border-[#d6e6f5] rounded-2xl p-6 text-center space-y-3 shadow-lg">
            <img
              src={selectedProduct.imageUrl}
              alt={selectedProduct.name}
              referrerPolicy="no-referrer"
              className="w-full h-52 object-cover rounded-xl"
            />
            <h2 className="text-lg font-bold text-[#0a2540]">{selectedProduct.name}</h2>
            <p className="text-xs text-[#404754]">
              3D hardware preview is paused while WebGL context recovers.
            </p>
          </div>
        </div>
      )}

      {/* Minimal Top-Left Spec Plaque (Solid/RGBA, NO backdrop-filter over WebGL) */}
      <div className="absolute top-4 left-4 sm:top-6 sm:left-8 z-10 pointer-events-auto max-w-xs sm:max-w-sm rounded-2xl bg-[rgba(255,255,255,0.92)] border border-[#d6e6f5] px-4 py-3.5 shadow-[0_10px_24px_-6px_rgba(10,37,64,0.12)]">
        <p className="font-tech text-[11px] font-semibold text-[#005baf] tracking-wider">
          3D ENGINEERING VIEWPORT · {selectedProduct.sku}
        </p>
        <h1 className="text-base sm:text-lg font-extrabold text-[#0a2540] leading-snug mt-0.5">
          {selectedProduct.name}
        </h1>
        <div className="flex items-center gap-3 mt-1.5 text-xs text-[#404754] font-tech">
          <span className="font-bold text-[#0a2540] tabular-nums">{formatPrice(selectedProduct.price)}</span>
          <span aria-hidden="true">·</span>
          <span>{selectedProduct.stagesCount}-Stage</span>
          <span aria-hidden="true">·</span>
          <span className="text-[#00a86b] font-semibold">{selectedProduct.purityStat}</span>
        </div>
      </div>

      {/* Collapsible Bottom Control Dock (No backdrop-filter over WebGL, <= 15% height) */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 w-[min(940px,95vw)] flex flex-col items-center pointer-events-none">
        <button
          type="button"
          onClick={() => setDockCollapsed((v) => !v)}
          className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 h-7 px-3.5 rounded-full bg-[rgba(255,255,255,0.94)] border border-[#d6e6f5] text-[11px] font-semibold text-[#0a2540] shadow-xs hover:border-[#005baf] cursor-pointer"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5 text-[#005baf]" aria-hidden="true" />
              <span>Show 3D Controls (H)</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5 text-[#005baf]" aria-hidden="true" />
              <span>Hide Controls (H)</span>
            </>
          )}
        </button>

        {!dockCollapsed && (
          <div className="pointer-events-auto w-full rounded-2xl bg-[rgba(255,255,255,0.94)] border border-[#d6e6f5] shadow-[0_18px_34px_-8px_rgba(10,37,64,0.16)] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            {/* Model Selector */}
            <select
              value={selectedProduct.id}
              onChange={(e) => setSelectedProductId(e.target.value)}
              aria-label="Select 3D purifier model"
              className="h-9 px-3 rounded-lg bg-[#f4f9fd] border border-[#d6e6f5] text-xs font-bold text-[#0a2540] focus:outline-none focus:ring-2 focus:ring-[#005baf] cursor-pointer"
            >
              {safeProducts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>

            {/* Exploded View Slider */}
            <div className="flex items-center gap-2.5 min-w-[160px]">
              <label htmlFor="explode-range" className="text-xs font-semibold text-[#404754] whitespace-nowrap">
                Explode
              </label>
              <input
                id="explode-range"
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={explodeTarget}
                onChange={(e) => setExplodeTarget(Number(e.target.value))}
                className="w-24 accent-[#005baf] cursor-pointer"
              />
              <span className="font-tech text-xs font-bold text-[#005baf] w-9 tabular-nums">
                {Math.round(explodeTarget * 100)}%
              </span>
            </div>

            {/* Finish Swatches */}
            <div className="flex items-center gap-1.5" role="group" aria-label="Chassis finish">
              {(Object.keys(FINISH_COLORS) as FinishPreset[]).map((key) => {
                const cfg = FINISH_COLORS[key];
                const active = finish === key;
                return (
                  <button
                    key={key}
                    type="button"
                    title={cfg.label}
                    aria-label={cfg.label}
                    onClick={() => setFinish(key)}
                    className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer ${
                      active ? 'border-[#005baf] scale-110' : 'border-[#d6e6f5]'
                    }`}
                    style={{ backgroundColor: cfg.hex }}
                  />
                );
              })}
            </div>

            {/* Camera Presets */}
            <div className="hidden sm:flex items-center gap-1 p-1 rounded-lg bg-[#f4f9fd] border border-[#d6e6f5]">
              {(Object.keys(CAMERA_PRESETS) as CameraPreset[]).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handlePresetClick(preset)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
                    cameraPreset === preset
                      ? 'bg-white text-[#005baf] shadow-xs'
                      : 'text-[#404754] hover:text-[#0a2540]'
                  }`}
                >
                  {CAMERA_PRESETS[preset].label}
                </button>
              ))}
            </div>

            {/* Flow Toggle + Reset + Actions */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsFlowing((v) => !v)}
                className={`inline-flex items-center gap-1 h-9 px-3 rounded-lg text-xs font-semibold border whitespace-nowrap cursor-pointer ${
                  isFlowing
                    ? 'bg-[#eaf4fc] border-[#005baf] text-[#005baf]'
                    : 'bg-white border-[#d6e6f5] text-[#404754]'
                }`}
              >
                <Droplets className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Flow</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setExplodeTarget(0);
                  handlePresetClick('hero');
                }}
                aria-label="Reset 3D view"
                className="h-9 w-9 rounded-lg border border-[#d6e6f5] bg-white hover:bg-[#f4f9fd] flex items-center justify-center text-[#0a2540] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>

              {ONLINE_CHECKOUT_ENABLED ? (
                <>
                  <button
                    type="button"
                    onClick={() => onAddToCart(selectedProduct)}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#005baf] hover:bg-[#004d94] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Add {formatPrice(selectedProduct.price)}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onInspectProduct(selectedProduct)}
                    className="hidden md:inline-flex items-center gap-1 h-9 px-3 rounded-lg bg-[#0a2540] hover:bg-[#16385d] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                  >
                    <span>Specs</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => onInspectProduct(selectedProduct)}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#005baf] hover:bg-[#004d94] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                >
                  <span>Specs · {formatPrice(selectedProduct.price)}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
