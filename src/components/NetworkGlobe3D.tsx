import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ChevronDown,
  ChevronUp,
  Compass,
  Eye,
  EyeOff,
  Layers,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CHAPTER_HUBS, type ChapterNode } from '../data/interactupData';

interface NetworkGlobe3DProps {
  selectedHub: ChapterNode;
  onSelectHub: (hub: ChapterNode) => void;
  onJoinChapter: (hub: ChapterNode) => void;
}

type CameraPresetId = 'national' | 'north' | 'south' | 'global';
type AtmosphereId = 'obsidian' | 'blueprint' | 'summit';

const CAMERA_PRESETS: Record<
  CameraPresetId,
  { label: string; position: [number, number, number]; target: [number, number, number] }
> = {
  national: { label: 'All India', position: [0.0, 0.35, 6.7], target: [0, 0.0, 0] },
  north: { label: 'North & NCR', position: [-0.25, 1.55, 5.5], target: [-0.1, 0.55, 1.1] },
  south: { label: 'South Tech', position: [0.35, -1.15, 5.4], target: [0.15, -0.55, 1.1] },
  global: { label: 'Global Bridge', position: [-3.4, 1.25, 5.4], target: [-0.7, 0.3, 0.7] },
};

const ATMOSPHERES: Record<
  AtmosphereId,
  {
    label: string;
    bgHex: number;
    coreHex: string;
    gridStroke: string;
    ringPrimaryHex: number;
    ringSecondaryHex: number;
    keyHex: number;
    rimHex: number;
  }
> = {
  obsidian: {
    label: 'Obsidian Night',
    bgHex: 0x0b101b,
    coreHex: '#101829',
    gridStroke: 'rgba(96, 165, 250, 0.16)',
    ringPrimaryHex: 0xd97706,
    ringSecondaryHex: 0x3b82f6,
    keyHex: 0xfff1d6,
    rimHex: 0x3b82f6,
  },
  blueprint: {
    label: 'Cobalt Blueprint',
    bgHex: 0x071739,
    coreHex: '#0c2354',
    gridStroke: 'rgba(147, 197, 253, 0.22)',
    ringPrimaryHex: 0xf8fafc,
    ringSecondaryHex: 0x38bdf8,
    keyHex: 0xe0f2fe,
    rimHex: 0x60a5fa,
  },
  summit: {
    label: 'Amber Summit',
    bgHex: 0x18100c,
    coreHex: '#241711',
    gridStroke: 'rgba(251, 191, 36, 0.18)',
    ringPrimaryHex: 0xfbbf24,
    ringSecondaryHex: 0xfb923c,
    keyHex: 0xffedd5,
    rimHex: 0xd97706,
  },
};

// Curated visual spread coordinates (preserves relative India & Global geography while preventing beacon/label overlap)
const HUB_SPHERICAL_OFFSETS: Record<string, { latDeg: number; lonDeg: number }> = {
  'delhi-ncr': { latDeg: 24, lonDeg: 1 },
  jaipur: { latDeg: 16, lonDeg: -16 },
  mumbai: { latDeg: -3, lonDeg: -22 },
  pune: { latDeg: -14, lonDeg: -11 },
  hyderabad: { latDeg: -7, lonDeg: 8 },
  bengaluru: { latDeg: -25, lonDeg: -2 },
  chennai: { latDeg: -22, lonDeg: 18 },
  'global-cohort': { latDeg: 13, lonDeg: -50 },
};

// Reusable math helpers outside animation loop (zero per-frame GC)
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vProj = new THREE.Vector3();
const _mid = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();
const _mat4 = new THREE.Matrix4();
const _scaleVec = new THREE.Vector3(1, 1, 1);

function getHubSurfacePos(hub: ChapterNode, radius: number): THREE.Vector3 {
  const mapped = HUB_SPHERICAL_OFFSETS[hub.id];
  const relLat = THREE.MathUtils.degToRad(mapped ? mapped.latDeg : (hub.lat - 19) * 2.5);
  const relLon = THREE.MathUtils.degToRad(mapped ? mapped.lonDeg : (hub.lon - 77) * 2.8);
  const x = radius * Math.cos(relLat) * Math.sin(relLon);
  const y = radius * Math.sin(relLat);
  const z = radius * Math.cos(relLat) * Math.cos(relLon);
  return new THREE.Vector3(x, y, z);
}

// Crisp procedural globe grid texture (100% procedural, zero external files)
function createGlobeGridTexture(baseColor: string, gridColor: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = gridColor;
    ctx.lineWidth = 1.25;
    const cols = 24;
    const rows = 12;
    for (let c = 0; c <= cols; c++) {
      const x = (c / cols) * canvas.width;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let r = 1; r < rows; r++) {
      const y = (r / rows) * canvas.height;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }

    // Subtle intersection dots for architectural clarity
    ctx.fillStyle = gridColor;
    for (let c = 0; c <= cols; c++) {
      for (let r = 1; r < rows; r++) {
        ctx.beginPath();
        ctx.arc((c / cols) * canvas.width, (r / rows) * canvas.height, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// Procedural Web Audio chime (zero external audio files)
function playHubChime(index: number) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const pentatonic = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
    const freq = pentatonic[index % pentatonic.length];

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.005, ctx.currentTime + 0.18);

    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.08, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.42);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.45);
    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 520);
  } catch {
    // Ignore audio context block
  }
}

export function NetworkGlobe3D({
  selectedHub,
  onSelectHub,
  onJoinChapter,
}: NetworkGlobe3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const labelRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const [activePreset, setActivePreset] = useState<CameraPresetId>('national');
  const [atmosphere, setAtmosphere] = useState<AtmosphereId>('obsidian');
  const [explodeFactor, setExplodeFactor] = useState(0);
  const [showAllLabels, setShowAllLabels] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [hoveredCity, setHoveredCity] = useState<string | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  // Mutable refs so React UI updates never tear down the WebGL scene
  const onSelectHubRef = useRef(onSelectHub);
  onSelectHubRef.current = onSelectHub;
  const selectedHubIdRef = useRef(selectedHub.id);
  selectedHubIdRef.current = selectedHub.id;
  const hoveredCityRef = useRef(hoveredCity);
  hoveredCityRef.current = hoveredCity;
  const showAllLabelsRef = useRef(showAllLabels);
  showAllLabelsRef.current = showAllLabels;
  const explodeTargetRef = useRef(explodeFactor);
  explodeTargetRef.current = explodeFactor;
  const atmosphereTargetRef = useRef<AtmosphereId>(atmosphere);
  atmosphereTargetRef.current = atmosphere;
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  const cameraGoalRef = useRef<{
    active: boolean;
    pos: THREE.Vector3;
    target: THREE.Vector3;
  }>({
    active: false,
    pos: new THREE.Vector3(...CAMERA_PRESETS.national.position),
    target: new THREE.Vector3(...CAMERA_PRESETS.national.target),
  });

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const onChange = () => setPrefersReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const triggerPreset = (presetId: CameraPresetId) => {
    setActivePreset(presetId);
    const preset = CAMERA_PRESETS[presetId];
    cameraGoalRef.current.pos.set(...preset.position);
    cameraGoalRef.current.target.set(...preset.target);
    cameraGoalRef.current.active = true;
  };

  useEffect(() => {
    const preset = CAMERA_PRESETS[selectedHub.cameraPreset];
    if (preset) {
      setActivePreset(selectedHub.cameraPreset);
      cameraGoalRef.current.pos.set(...preset.position);
      cameraGoalRef.current.target.set(...preset.target);
      cameraGoalRef.current.active = true;
    }
    if (soundEnabledRef.current) {
      const idx = CHAPTER_HUBS.findIndex((h) => h.id === selectedHub.id);
      playHubChime(Math.max(0, idx));
    }
  }, [selectedHub.id, selectedHub.cameraPreset]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setContextLost(true);
      return;
    }

    let viewportW = container.clientWidth || 960;
    let viewportH = container.clientHeight || 560;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(viewportW, viewportH);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const initAtmo = ATMOSPHERES[atmosphereTargetRef.current];
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(initAtmo.bgHex);
    scene.fog = new THREE.FogExp2(initAtmo.bgHex, 0.036);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(40, viewportW / viewportH, 0.1, 100);
    camera.position.set(...CAMERA_PRESETS.national.position);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 4.5;
    controls.maxDistance = 9.5;
    controls.minPolarAngle = Math.PI * 0.18;
    controls.maxPolarAngle = Math.PI * 0.82;
    controls.autoRotate = false;
    controls.target.set(...CAMERA_PRESETS.national.target);

    const cancelGoalOnUserStart = () => {
      cameraGoalRef.current.active = false;
    };
    controls.addEventListener('start', cancelGoalOnUserStart);

    // 3-Point Warm/Cool Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(initAtmo.keyHex, 2.0);
    keyLight.position.set(5, 6, 7);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(initAtmo.rimHex, 1.35);
    rimLight.position.set(-5, -2, -5);
    scene.add(rimLight);

    const globeGroup = new THREE.Group();
    scene.add(globeGroup);

    const GLOBE_RADIUS = 2.15;

    // 1. Clean Architectural Globe Sphere + Procedural Graticule Texture (no noisy triangle wireframe)
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const globeTextures: Record<AtmosphereId, THREE.CanvasTexture> = {
      obsidian: createGlobeGridTexture(ATMOSPHERES.obsidian.coreHex, ATMOSPHERES.obsidian.gridStroke),
      blueprint: createGlobeGridTexture(
        ATMOSPHERES.blueprint.coreHex,
        ATMOSPHERES.blueprint.gridStroke
      ),
      summit: createGlobeGridTexture(ATMOSPHERES.summit.coreHex, ATMOSPHERES.summit.gridStroke),
    };
    Object.values(globeTextures).forEach((t) => {
      t.anisotropy = maxAniso;
    });

    const coreGeo = new THREE.SphereGeometry(GLOBE_RADIUS, 48, 36);
    const coreMat = new THREE.MeshStandardMaterial({
      map: globeTextures[atmosphereTargetRef.current],
      roughness: 0.78,
      metalness: 0.14,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    globeGroup.add(coreMesh);

    // Subtle outer atmospheric rim shell (clean separation from background)
    const shellGeo = new THREE.SphereGeometry(GLOBE_RADIUS + 0.055, 40, 28);
    const shellMat = new THREE.MeshStandardMaterial({
      color: initAtmo.ringSecondaryHex,
      roughness: 0.5,
      metalness: 0.2,
      transparent: true,
      opacity: 0.06,
      depthWrite: false,
    });
    const shellMesh = new THREE.Mesh(shellGeo, shellMat);
    globeGroup.add(shellMesh);

    // Single sleek Outer Equatorial Orbital Ring (eliminates dual-ring visual crowding)
    const ringMatPrimary = new THREE.MeshStandardMaterial({
      color: initAtmo.ringPrimaryHex,
      metalness: 0.88,
      roughness: 0.22,
    });
    const outerRingGeo = new THREE.TorusGeometry(GLOBE_RADIUS + 0.34, 0.011, 14, 96);
    const outerRing = new THREE.Mesh(outerRingGeo, ringMatPrimary);
    outerRing.rotation.x = Math.PI * 0.44;
    outerRing.rotation.y = Math.PI * 0.08;
    globeGroup.add(outerRing);

    // 2. Subtle Distant Background Stars (pushed far out so center stays crystal clear)
    const starCount = 64;
    const starGeo = new THREE.OctahedronGeometry(0.014, 0);
    const starMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.5,
      metalness: 0.3,
    });
    const starInstanced = new THREE.InstancedMesh(starGeo, starMat, starCount);
    for (let i = 0; i < starCount; i++) {
      const r = 7.4 + (i % 5) * 0.7;
      const theta = i * 2.39996;
      const phi = Math.acos(1 - (2 * (i + 0.5)) / starCount);
      _vA.set(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.cos(phi),
        r * Math.sin(phi) * Math.sin(theta)
      );
      _scaleVec.set(1, 1, 1);
      _quat.identity();
      _mat4.compose(_vA, _quat, _scaleVec);
      starInstanced.setMatrixAt(i, _mat4);
    }
    starInstanced.instanceMatrix.needsUpdate = true;
    starInstanced.computeBoundingSphere();
    scene.add(starInstanced);

    // 3. Composite 3-Part Chapter Hub Beacons + Clean Curved Arc Bridges
    const hubBeacons: {
      hub: ChapterNode;
      group: THREE.Group;
      haloMesh: THREE.Mesh;
      coreMat: THREE.MeshStandardMaterial;
      basePos: THREE.Vector3;
      normalDir: THREE.Vector3;
    }[] = [];
    const hitProxies: THREE.Object3D[] = [];

    const hqHub = CHAPTER_HUBS[0];
    const hqPos = getHubSurfacePos(hqHub, GLOBE_RADIUS);

    const arcCurves: THREE.QuadraticBezierCurve3[] = [];
    const arcMeshes: THREE.Mesh[] = [];
    const disposableGeometries: THREE.BufferGeometry[] = [
      coreGeo,
      shellGeo,
      outerRingGeo,
      starGeo,
    ];
    const disposableMaterials: THREE.Material[] = [
      coreMat,
      shellMat,
      ringMatPrimary,
      starMat,
    ];

    const plinthGeo = new THREE.CylinderGeometry(0.044, 0.062, 0.028, 16);
    const columnGeo = new THREE.CylinderGeometry(0.02, 0.028, 0.13, 12);
    const haloGeo = new THREE.TorusGeometry(0.075, 0.008, 10, 28);
    const proxyGeo = new THREE.SphereGeometry(0.22, 10, 10);
    const proxyMat = new THREE.MeshBasicMaterial({ visible: false });
    disposableGeometries.push(plinthGeo, columnGeo, haloGeo, proxyGeo);
    disposableMaterials.push(proxyMat);

    CHAPTER_HUBS.forEach((hub) => {
      const surfacePos = getHubSurfacePos(hub, GLOBE_RADIUS);
      const normalDir = surfacePos.clone().normalize();

      const beaconGroup = new THREE.Group();
      beaconGroup.position.copy(surfacePos);
      beaconGroup.quaternion.setFromUnitVectors(_up, normalDir);

      const plinthMat = new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        metalness: 0.85,
        roughness: 0.25,
      });
      const plinthMesh = new THREE.Mesh(plinthGeo, plinthMat);
      plinthMesh.position.y = 0.014;
      beaconGroup.add(plinthMesh);

      const accentColor = new THREE.Color(hub.accentHex);
      const beaconCoreMat = new THREE.MeshStandardMaterial({
        color: accentColor,
        emissive: accentColor,
        emissiveIntensity: hub.id === selectedHubIdRef.current ? 1.35 : 0.48,
        roughness: 0.28,
        metalness: 0.35,
      });
      const columnMesh = new THREE.Mesh(columnGeo, beaconCoreMat);
      columnMesh.position.y = 0.092;
      beaconGroup.add(columnMesh);

      const haloMesh = new THREE.Mesh(haloGeo, beaconCoreMat);
      haloMesh.position.y = 0.16;
      haloMesh.rotation.x = Math.PI / 2;
      beaconGroup.add(haloMesh);

      const hitProxy = new THREE.Mesh(proxyGeo, proxyMat);
      hitProxy.position.y = 0.11;
      hitProxy.layers.set(1);
      hitProxy.userData.hub = hub;
      beaconGroup.add(hitProxy);
      hitProxies.push(hitProxy);

      disposableMaterials.push(plinthMat, beaconCoreMat);
      globeGroup.add(beaconGroup);

      hubBeacons.push({
        hub,
        group: beaconGroup,
        haloMesh,
        coreMat: beaconCoreMat,
        basePos: surfacePos.clone(),
        normalDir,
      });

      if (hub.id !== hqHub.id) {
        _mid.copy(hqPos).add(surfacePos).multiplyScalar(0.5);
        const dist = hqPos.distanceTo(surfacePos);
        _mid.normalize().multiplyScalar(GLOBE_RADIUS + 0.18 + dist * 0.19);
        const curve = new THREE.QuadraticBezierCurve3(
          hqPos.clone(),
          _mid.clone(),
          surfacePos.clone()
        );
        arcCurves.push(curve);

        const tubeGeo = new THREE.TubeGeometry(curve, 32, 0.0075, 8, false);
        const tubeMat = new THREE.MeshStandardMaterial({
          color: hub.id === 'global-cohort' ? 0xf59e0b : 0x60a5fa,
          emissive: hub.id === 'global-cohort' ? 0x78350f : 0x1e3a8a,
          emissiveIntensity: 0.45,
          roughness: 0.35,
          metalness: 0.5,
          transparent: true,
          opacity: 0.62,
        });
        const arcMesh = new THREE.Mesh(tubeGeo, tubeMat);
        globeGroup.add(arcMesh);
        arcMeshes.push(arcMesh);
        disposableGeometries.push(tubeGeo);
        disposableMaterials.push(tubeMat);
      }
    });

    // 4. InstancedMesh Travel Pulses
    const pulseGeo = new THREE.SphereGeometry(0.025, 10, 10);
    const pulseMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.2,
      roughness: 0.2,
    });
    const pulseInstanced = new THREE.InstancedMesh(pulseGeo, pulseMat, arcCurves.length);
    pulseInstanced.frustumCulled = false;
    globeGroup.add(pulseInstanced);
    disposableGeometries.push(pulseGeo);
    disposableMaterials.push(pulseMat);

    // Raycasting setup
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointerNdc = new THREE.Vector2();
    let lastHoverTime = 0;

    const updatePointer = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerMove = (ev: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverTime < 45) return;
      lastHoverTime = now;
      updatePointer(ev);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(hitProxies, false);
      if (hits.length > 0) {
        const hub = hits[0].object.userData.hub as ChapterNode;
        renderer.domElement.style.cursor = 'pointer';
        setHoveredCity(hub.city);
      } else {
        renderer.domElement.style.cursor = 'grab';
        setHoveredCity(null);
      }
    };

    let downX = 0;
    let downY = 0;
    const onPointerDown = (ev: PointerEvent) => {
      downX = ev.clientX;
      downY = ev.clientY;
    };
    const onPointerUp = (ev: PointerEvent) => {
      const moveDist = Math.hypot(ev.clientX - downX, ev.clientY - downY);
      if (moveDist > 6) return;
      updatePointer(ev);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(hitProxies, false);
      if (hits.length > 0) {
        const hub = hits[0].object.userData.hub as ChapterNode;
        onSelectHubRef.current(hub);
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      viewportW = Math.max(280, Math.floor(entry.contentRect.width));
      viewportH = Math.max(320, Math.floor(entry.contentRect.height));
      camera.aspect = viewportW / viewportH;
      camera.updateProjectionMatrix();
      renderer.setSize(viewportW, viewportH);
    });
    resizeObserver.observe(container);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let currentExplode = 0;
    let appliedAtmo: AtmosphereId = atmosphereTargetRef.current;

    const targetBgColor = new THREE.Color();
    const targetRingPColor = new THREE.Color();
    const targetShellColor = new THREE.Color();
    const targetKeyColor = new THREE.Color();
    const targetRimColor = new THREE.Color();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();

      // Smoothly damp Ecosystem Exploded View layers
      currentExplode = THREE.MathUtils.damp(currentExplode, explodeTargetRef.current, 6.5, dt);
      const shellScale = 1 + currentExplode * 0.12;
      shellMesh.scale.set(shellScale, shellScale, shellScale);
      const outerScale = 1 + currentExplode * 0.22;
      outerRing.scale.set(outerScale, outerScale, outerScale);
      const arcScale = 1 + currentExplode * 0.18;
      for (let i = 0; i < arcMeshes.length; i++) {
        arcMeshes[i].scale.set(arcScale, arcScale, arcScale);
      }

      // Smooth Atmosphere Transition
      const nextAtmoKey = atmosphereTargetRef.current;
      const atmo = ATMOSPHERES[nextAtmoKey];
      if (appliedAtmo !== nextAtmoKey) {
        appliedAtmo = nextAtmoKey;
        coreMat.map = globeTextures[nextAtmoKey];
        coreMat.needsUpdate = true;
      }
      targetBgColor.setHex(atmo.bgHex);
      targetRingPColor.setHex(atmo.ringPrimaryHex);
      targetShellColor.setHex(atmo.ringSecondaryHex);
      targetKeyColor.setHex(atmo.keyHex);
      targetRimColor.setHex(atmo.rimHex);

      (scene.background as THREE.Color).lerp(targetBgColor, 1 - Math.exp(-5 * dt));
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(scene.background as THREE.Color);
      }
      ringMatPrimary.color.lerp(targetRingPColor, 1 - Math.exp(-5 * dt));
      shellMat.color.lerp(targetShellColor, 1 - Math.exp(-5 * dt));
      keyLight.color.lerp(targetKeyColor, 1 - Math.exp(-5 * dt));
      rimLight.color.lerp(targetRimColor, 1 - Math.exp(-5 * dt));

      if (!prefersReducedMotion) {
        outerRing.rotation.z = elapsed * 0.06;
      }

      // Update Chapter Beacons + Project Clean Non-Overlapping Labels
      const beaconLift = currentExplode * 0.56;
      for (let i = 0; i < hubBeacons.length; i++) {
        const b = hubBeacons[i];
        const isSelected = b.hub.id === selectedHubIdRef.current;
        const isHovered = b.hub.city === hoveredCityRef.current;

        b.group.position.copy(b.basePos).addScaledVector(b.normalDir, beaconLift);

        const targetScale = isSelected ? 1.4 : isHovered ? 1.2 : 1.0;
        b.group.scale.x = THREE.MathUtils.damp(b.group.scale.x, targetScale, 8, dt);
        b.group.scale.y = THREE.MathUtils.damp(b.group.scale.y, targetScale, 8, dt);
        b.group.scale.z = THREE.MathUtils.damp(b.group.scale.z, targetScale, 8, dt);
        b.coreMat.emissiveIntensity = THREE.MathUtils.damp(
          b.coreMat.emissiveIntensity,
          isSelected ? 1.55 : isHovered ? 1.05 : 0.45,
          8,
          dt
        );
        if (!prefersReducedMotion) {
          b.haloMesh.rotation.z = elapsed * (isSelected ? 1.4 : 0.45);
        }

        const labelEl = labelRefs.current[b.hub.id];
        if (labelEl) {
          const shouldShow = showAllLabelsRef.current || isSelected || isHovered;
          _vProj.copy(b.group.position).addScaledVector(b.normalDir, 0.24);
          _vProj.project(camera);
          const dotFacing = _vA.copy(b.normalDir).dot(_vB.copy(camera.position).normalize());
          const inView =
            shouldShow &&
            _vProj.z < 1 &&
            dotFacing > 0.12 &&
            Math.abs(_vProj.x) < 0.9 &&
            Math.abs(_vProj.y) < 0.84;

          if (inView) {
            const sx = ((_vProj.x + 1) / 2) * viewportW;
            const sy = (-(_vProj.y - 1) / 2) * viewportH;
            labelEl.style.opacity = isSelected || isHovered ? '1' : '0.88';
            labelEl.style.pointerEvents = 'auto';
            labelEl.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
          } else {
            labelEl.style.opacity = '0';
            labelEl.style.pointerEvents = 'none';
          }
        }
      }

      // Traveling pulses along scaled arc curves
      for (let i = 0; i < arcCurves.length; i++) {
        const t = prefersReducedMotion ? 0.5 : (elapsed * 0.24 + i * 0.14) % 1;
        arcCurves[i].getPoint(t, _vB).multiplyScalar(arcScale);
        _scaleVec.set(1, 1, 1);
        _quat.identity();
        _mat4.compose(_vB, _quat, _scaleVec);
        pulseInstanced.setMatrixAt(i, _mat4);
      }
      pulseInstanced.instanceMatrix.needsUpdate = true;

      if (cameraGoalRef.current.active) {
        const goalPos = cameraGoalRef.current.pos;
        const goalTgt = cameraGoalRef.current.target;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, goalPos.x, 5.5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, goalPos.y, 5.5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, goalPos.z, 5.5, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, goalTgt.x, 5.5, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, goalTgt.y, 5.5, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, goalTgt.z, 5.5, dt);
        if (camera.position.distanceTo(goalPos) < 0.03) {
          cameraGoalRef.current.active = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', cancelGoalOnUserStart);
      controls.dispose();
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      Object.values(globeTextures).forEach((t) => t.dispose());
      disposableGeometries.forEach((g) => g.dispose());
      disposableMaterials.forEach((m) => m.dispose());
      envTexture.dispose();
      renderer.dispose();
    };
  }, [prefersReducedMotion]);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-[#0B101B] text-white">
      {/* Top minimal overlay bar (solid rgba backing without backdrop-filter over WebGL) */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-wrap items-center justify-between gap-2 px-4 py-4 sm:px-5">
        <div
          className="pointer-events-auto flex items-center gap-2.5 rounded-lg border border-slate-700/80 px-3.5 py-2 text-xs text-slate-200"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.92)' }}
        >
          <Compass className="h-4 w-4 text-amber-400 shrink-0" />
          <span className="font-medium whitespace-nowrap">
            {hoveredCity ? `Inspect: ${hoveredCity}` : 'Drag to orbit · Click any chapter beacon'}
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAllLabels((s) => !s)}
            aria-label={showAllLabels ? 'Show selected city label only' : 'Show all city labels'}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-700/80 px-3 text-xs font-medium text-slate-200 hover:border-slate-500 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            style={{ backgroundColor: 'rgba(15, 23, 42, 0.92)' }}
          >
            {showAllLabels ? (
              <Eye className="h-3.5 w-3.5 text-amber-400" />
            ) : (
              <EyeOff className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline">{showAllLabels ? 'All Labels' : 'Focus Label'}</span>
          </button>

          <button
            type="button"
            onClick={() => setSoundEnabled((s) => !s)}
            aria-label={soundEnabled ? 'Mute spatial chimes' : 'Enable spatial chimes'}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-700/80 px-3 text-xs font-medium text-slate-200 hover:border-slate-500 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            style={{ backgroundColor: 'rgba(15, 23, 42, 0.92)' }}
          >
            {soundEnabled ? (
              <Volume2 className="h-3.5 w-3.5 text-amber-400" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline">{soundEnabled ? 'Audio On' : 'Audio Off'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setExplodeFactor(0);
              triggerPreset('national');
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-700/80 px-3 text-xs font-medium text-slate-200 hover:border-slate-500 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            style={{ backgroundColor: 'rgba(15, 23, 42, 0.92)' }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset View
          </button>
        </div>
      </div>

      {/* 3D Viewport + Spaced Semantic City Labels */}
      <div className="relative h-[480px] sm:h-[580px] w-full overflow-hidden">
        {!contextLost ? (
          <>
            <div
              ref={mountRef}
              aria-label="Interactive 3D map of InteractUp national campus chapters and global hubs"
              className="h-full w-full select-none"
            />
            <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
              {CHAPTER_HUBS.map((hub) => {
                const isSelected = hub.id === selectedHub.id;
                return (
                  <button
                    key={hub.id}
                    ref={(el) => {
                      labelRefs.current[hub.id] = el;
                    }}
                    type="button"
                    onClick={() => onSelectHub(hub)}
                    style={{
                      opacity: 0,
                      backgroundColor: isSelected
                        ? 'rgba(245, 158, 11, 0.96)'
                        : 'rgba(15, 23, 42, 0.9)',
                    }}
                    className={`absolute left-0 top-0 rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      isSelected
                        ? 'border-amber-300 text-slate-950 shadow-md'
                        : 'border-slate-600/80 text-slate-100 hover:border-amber-400'
                    }`}
                  >
                    {hub.city.split(' ')[0]}
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-[#0B101B] px-6 text-center">
            <p className="font-display text-xl font-semibold text-white">
              InteractUp National Chapter Constellation
            </p>
            <p className="mt-2 max-w-md text-sm text-slate-300">
              Select any regional hub below to inspect active campus chapters, membership counts, and flagship initiatives.
            </p>
          </div>
        )}
      </div>

      {/* Collapsible Unified Bottom Control Dock */}
      <div className="relative z-20 border-t border-slate-800 bg-[#0F172A]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 px-4 py-2.5 sm:px-6">
          <div className="flex flex-wrap items-center gap-1.5">
            {(Object.keys(CAMERA_PRESETS) as CameraPresetId[]).map((presetKey) => (
              <button
                key={presetKey}
                type="button"
                onClick={() => triggerPreset(presetKey)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activePreset === presetKey
                    ? 'bg-[#1D4ED8] text-white'
                    : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700 hover:text-white'
                }`}
              >
                {CAMERA_PRESETS[presetKey].label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 text-xs text-slate-300">
              <Layers className="h-3.5 w-3.5 text-amber-400 shrink-0" />
              <span className="whitespace-nowrap">Layer Orbit</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={explodeFactor}
                onChange={(e) => setExplodeFactor(parseFloat(e.target.value))}
                aria-label="Separate 3D ecosystem layers"
                className="h-1.5 w-20 accent-amber-400 cursor-pointer"
              />
            </label>

            <div className="flex items-center gap-1.5">
              {(Object.keys(ATMOSPHERES) as AtmosphereId[]).map((atmoKey) => (
                <button
                  key={atmoKey}
                  type="button"
                  onClick={() => setAtmosphere(atmoKey)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    atmosphere === atmoKey
                      ? 'bg-slate-700 text-amber-300'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {ATMOSPHERES[atmoKey].label.split(' ')[0]}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setDockCollapsed((v) => !v)}
              className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              {dockCollapsed ? (
                <>
                  <ChevronUp className="h-3.5 w-3.5" />
                  Show Hub Details
                </>
              ) : (
                <>
                  <ChevronDown className="h-3.5 w-3.5" />
                  Hide Controls
                </>
              )}
            </button>
          </div>
        </div>

        {!dockCollapsed && (
          <div className="px-4 py-4 sm:px-6">
            <div className="flex items-center gap-2 overflow-x-auto pb-3">
              {CHAPTER_HUBS.map((hub) => {
                const active = hub.id === selectedHub.id;
                return (
                  <button
                    key={hub.id}
                    type="button"
                    onClick={() => onSelectHub(hub)}
                    className={`rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'border-amber-400 bg-amber-500/15 text-amber-200'
                        : 'border-slate-700/80 bg-slate-900/80 text-slate-300 hover:border-slate-500 hover:text-white'
                    }`}
                  >
                    {hub.city}
                  </button>
                );
              })}
            </div>

            <div className="mt-2 grid grid-cols-1 gap-4 border-t border-slate-800/80 pt-4 md:grid-cols-12 md:items-center">
              <div className="md:col-span-5">
                <p className="text-xs text-slate-400">{selectedHub.region}</p>
                <h3 className="font-display text-lg font-bold text-white">{selectedHub.city}</h3>
                <p className="mt-1 text-xs text-slate-300">{selectedHub.flagshipEvent}</p>
              </div>

              <div className="grid grid-cols-2 gap-4 md:col-span-4">
                <div>
                  <p className="font-mono text-lg font-semibold text-white tabular-nums">
                    {selectedHub.chaptersCount}
                  </p>
                  <p className="text-xs text-slate-400">Active Chapters</p>
                </div>
                <div>
                  <p className="font-mono text-lg font-semibold text-amber-400 tabular-nums">
                    {selectedHub.activeMembers.toLocaleString('en-IN')}+
                  </p>
                  <p className="text-xs text-slate-400">Youth Members</p>
                </div>
              </div>

              <div className="flex md:justify-end md:col-span-3">
                <button
                  type="button"
                  onClick={() => onJoinChapter(selectedHub)}
                  className="inline-flex h-10 items-center justify-center rounded-lg bg-amber-500 px-4 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Connect with {selectedHub.city.split(' ')[0]} Hub
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
