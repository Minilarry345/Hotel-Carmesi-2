import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { createHotelTextures, HotelTextures } from './textures';
import {
  BRIDGE_END_Z,
  BRIDGE_LENGTH,
  BRIDGE_START_Z,
  BRIDGE_X,
  CCTV_CAMERAS,
  CELL_SIZE,
  EXIT_CELL,
  F2_ACCESS_CARD_POS,
  F2_COLOR_PAPERS,
  F2_COLS,
  F2_COMBO_PAPER_POS,
  F2_CORPSES,
  F2_ELEVATOR_CELL,
  F2_LISTENER_WAYPOINTS,
  F2_OFFSET_CZ,
  F2_POWER_BATTERIES,
  F2_POWER_PANEL_POS,
  F2_REQUIRED_ROOMS,
  F2_ROWS,
  F2_SCANNER_DOOR_CELL,
  F2_TOMBS,
  F2_WALL_HEIGHT,
  FOREST_BOUNDS,
  FOREST_LANTERNS,
  FOREST_PLANKS,
  FOREST_PLAYER_SPAWN,
  FOREST_ROPES,
  HOTEL_PROPS,
  LORE_NOTES,
  MAP_COLS,
  MAP_ROWS,
  PORTRAIT_PLACEMENTS,
  SCONCE_PLACEMENTS,
  SECOND_FLOOR_Y,
  SECRET_ROOM_BOUNDS,
  STAIR_BOUNDS,
  WALL_HEIGHT,
  cellToWorld,
  getDynamicLoreNote,
  getGroundHeightAt,
  parseF2Map,
  parseHotelMap,
  worldToCell,
} from './hotelMap';
import {
  ListenerRig,
  MonsterRig,
  createAccessCardPickup,
  createArtDecoElevator,
  createBatteryPickup,
  createBookcase,
  createBrassSafe,
  createBreakerPanel,
  createCabinRuins,
  createCampfire,
  createCardScanner,
  createCctvConsole,
  createChandelier,
  createColorPaperPickup,
  createDiningTable,
  createEyelessListenerMonster,
  createF2PowerPanel,
  createForestLanternPost,
  createGalleryPedestal,
  createGrandfatherClock,
  createLuggageCart,
  createNoteMesh,
  createPineTree,
  createPipePillar,
  createPottedPlant,
  createPowerBatteryCell,
  createReceptionDesk,
  createRopePickup,
  createServerRack,
  createShroudedCorpse,
  createSofa,
  createStandingMirror,
  createStoneTomb,
  createStorageShelf,
  createTomePedestal,
  createValveAltar,
  createVintageBed,
  createWardrobe,
  createWoodPlankPickup,
  createWritingDesk,
} from './models';
import { HorrorAudio } from './audio';
import {
  F2ColorId,
  F2PaperInfo,
  F2_COLOR_META,
  FloorCell,
  GamePhase,
  GameSettings,
  GraphicsQuality,
  HudSnapshot,
  InteractableMeta,
  KeyId,
  LoreNote,
  MASTER_KEYS,
  PuzzleCodes,
  PuzzleId,
  generateRandomPuzzleCodes,
} from './types';

// Custom cinematic UE5-style post-processing shader (vignette, grain, chromatic aberration, crimson fear pulse)
const HorrorPostShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uFear: { value: 0 },
    uDamage: { value: 0 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uFear;
    uniform float uDamage;
    varying vec2 vUv;

    float rand(vec2 co) {
      return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453);
    }

    void main() {
      vec2 center = vUv - 0.5;
      float dist = length(center);

      // Subtle lens chromatic aberration intensifying with fear
      float ca = (0.0014 + uFear * 0.0065 + uDamage * 0.012) * dist * dist;
      float r = texture2D(tDiffuse, vUv + center * ca).r;
      float g = texture2D(tDiffuse, vUv).g;
      float b = texture2D(tDiffuse, vUv - center * ca).b;
      vec3 col = vec3(r, g, b);

      // Organic dark horror vignette
      float vig = smoothstep(0.95, 0.25, dist);
      col *= mix(0.28, 1.0, vig);

      // Dynamic crimson terror edge pulse
      float pulse = 0.65 + 0.35 * sin(uTime * (3.5 + uFear * 6.0));
      float redEdge = smoothstep(0.28, 0.85, dist) * (uFear * 0.42 * pulse + uDamage * 0.72);
      col = mix(col, vec3(0.58, 0.02, 0.06), clamp(redEdge, 0.0, 0.85));

      // Subtle film grain
      float grain = (rand(vUv + fract(uTime * 0.73)) - 0.5) * (0.042 + uFear * 0.035);
      col += vec3(grain);

      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

interface DoorState {
  cx: number;
  cz: number;
  kind: 'door' | 'secret_bookcase' | 'secret_painting' | 'gate';
  id: string;
  pivot: THREE.Object3D;
  isOpen: boolean;
  progress: number; // 0..1
  baseX: number;
  baseZ: number;
  axis: 'x' | 'z';
  lockedByCard?: boolean;
}

interface WardrobeState {
  id: string;
  pos: THREE.Vector3;
  forward: THREE.Vector3;
  leftDoor: THREE.Group;
  rightDoor: THREE.Group;
  openAnim: number;
}

interface MonsterAI {
  rig: MonsterRig;
  name: string;
  baseSpeed: number;
  waypoints: THREE.Vector3[];
  wpIndex: number;
  state: 'sleeping' | 'patrol' | 'suspicious' | 'chase' | 'search' | 'returning';
  homePos: THREE.Vector3;
  awakeTimer: number;
  targetPos: THREE.Vector3;
  searchTimer: number;
  phaseOffset: number;
  stepTimer: number;
  attackCooldown: number;
}

interface PropObstacle {
  x: number;
  z: number;
  radius: number;
}

const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _lookEuler = new THREE.Euler(0, 0, 0, 'YXZ');
const _fogNormal = new THREE.Color(0x0b0506);
const _fogRed = new THREE.Color(0x280408);
const _fogForest = new THREE.Color(0x0b1518);
const _fogCurrent = new THREE.Color(0x0b1518);

export class HotelHorrorEngine {
  private mount: HTMLElement;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private settings: GameSettings;

  private isSoftwareGl: boolean;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private postPass: ShaderPass | null = null;
  private usePostProcessing = true;
  private effectiveQuality: Exclude<GraphicsQuality, 'auto'> = 'high';
  private textures!: HotelTextures;
  private audio = new HorrorAudio();

  private grid: FloorCell[][] = [];
  private f2Grid: FloorCell[][] = [];
  private explored: boolean[] = [];
  private f2Explored: boolean[] = [];
  private f2RoomsVisited = new Set<string>();
  private doors: DoorState[] = [];
  private wardrobes: WardrobeState[] = [];
  private obstacles: PropObstacle[] = [];
  private f2Obstacles: PropObstacle[] = [];
  private forestObstacles: PropObstacle[] = [];
  private interactables: THREE.Object3D[] = [];
  private monsters: MonsterAI[] = [];
  private flickerLights: { light: THREE.PointLight; baseIntensity: number; speed: number; offset: number; mat?: THREE.MeshStandardMaterial }[] = [];
  private pendulums: THREE.Group[] = [];
  private exitLockMats: THREE.MeshStandardMaterial[] = [];
  private exitLeftDoor!: THREE.Group;
  private exitRightDoor!: THREE.Group;
  private exitOpenProgress = 1;
  private exitDoorsOpen = true;
  private escapeActive = false;
  private bridgeCollapsed = true;
  private bridgeBuilt = false;
  private bridgeBuildTimer = 0;
  private planksCollected = 0;
  private ropesCollected = 0;
  private returnedToHotel = false;
  private secretRoomFound = false;
  private activeCameraIndex = 0;
  private playerBaseY = 0;
  private plankPickups: { obj: THREE.Object3D; x: number; z: number; collected: boolean }[] = [];
  private ropePickups: { obj: THREE.Object3D; x: number; z: number; collected: boolean }[] = [];
  private buildSpotMat: THREE.MeshStandardMaterial | null = null;
  private forestFireflies: THREE.Points | null = null;
  // Floor 2 5 Tasks & Eyeless Listening Monster state
  private f2CorpsesCarried = 0;
  private f2CorpsesPlaced = 0;
  private f2BatteriesCollected = 0;
  private f2PowerRestored = false;
  private f2HasAccessCard = false;
  private f2CardScanned = false;
  private f2PapersFound = new Set<string>();
  private f2ActivePaper: F2PaperInfo | null = null;
  private f2ElevatorUnlocked = false;
  private f2ElevatorOpenProgress = 0;
  private f2ElevatorEndingTimer = 0;
  private f2NoiseLevel = 0;
  private f2CorpsePickups: { obj: THREE.Object3D; collected: boolean }[] = [];
  private f2Tombs: { obj: THREE.Object3D; filledShroud: THREE.Group; candleMat: THREE.MeshStandardMaterial; filled: boolean }[] = [];
  private f2PowerBatteryPickups: { obj: THREE.Object3D; collected: boolean }[] = [];
  private f2PowerPanelLeds: THREE.MeshStandardMaterial[] = [];
  private f2PowerPanelStatusMat: THREE.MeshStandardMaterial | null = null;
  private f2AccessCardObj: THREE.Object3D | null = null;
  private f2CardScannerMat: THREE.MeshStandardMaterial | null = null;
  private f2ColorPaperPickups: { id: string; colorId: F2ColorId; obj: THREE.Object3D; collected: boolean }[] = [];
  private f2ComboPaperObj: THREE.Object3D | null = null;
  private f2ElevatorLeftDoor: THREE.Mesh | null = null;
  private f2ElevatorRightDoor: THREE.Mesh | null = null;
  private f2ElevatorLampMat: THREE.MeshStandardMaterial | null = null;
  private f2ElevatorKeypadMat: THREE.MeshStandardMaterial | null = null;
  private f2RoomLights: { light: THREE.PointLight; fullIntensity: number }[] = [];
  private f2ListenerRig: ListenerRig | null = null;
  private f2ListenerPos = new THREE.Vector3();
  private f2ListenerTarget = new THREE.Vector3();
  private f2ListenerWp = 0;
  private f2ListenerState: 'patrol' | 'investigate' | 'chase' = 'patrol';
  private f2ListenerAlertTimer = 0;
  private f2ListenerStepTimer = 0;
  private f2ListenerJumpscareTimer = 0;
  private f2ListenerAttackCooldown = 0;
  private finaleCutsceneTimer = 0;
  private collapseTimer = 0;
  private bridgeX = BRIDGE_X;
  private bridgeStartZ = BRIDGE_START_Z;
  private bridgeEndZ = BRIDGE_END_Z;
  private bridgeSegments: {
    group: THREE.Group;
    baseY: number;
    baseZ: number;
    delay: number;
    rx: number;
    rz: number;
  }[] = [];
  private bridgeChainsGroup: THREE.Group | null = null;
  private bridgeLeverHandle: THREE.Group | null = null;
  private bridgeLeverLampMat: THREE.MeshStandardMaterial | null = null;
  private bridgeExitBarrier: THREE.Group | null = null;
  private monsterFallY = 0;
  private monsterFallVel = 0;
  private valveCoreMesh: THREE.Mesh | null = null;
  private breakerStatusMat: THREE.MeshStandardMaterial | null = null;
  private dustPoints: THREE.Points | null = null;
  private redParticles: THREE.Points | null = null;

  // Player lighting (Flashlight + simulated Lumen bounce fill)
  private flashlight!: THREE.SpotLight;
  private flashlightTarget!: THREE.Object3D;
  private bounceLight!: THREE.PointLight;
  private flashlightYaw = 0;
  private flashlightPitch = 0;

  // Game state
  private phase: GamePhase = 'title';
  private keys = new Set<KeyId>();
  private notesFound = new Set<string>();
  private passagesFound = new Set<string>();
  private puzzlesSolved = new Set<PuzzleId>();
  private activeNote: LoreNote | null = null;
  private activePuzzle: PuzzleId | null = null;
  private gateUnlocked = false;
  private puzzleCodes: PuzzleCodes = generateRandomPuzzleCodes();
  private elapsedSeconds = 0;
  private bestTimeSeconds: number | null = null;

  // Player physics
  private playerPos = new THREE.Vector3();
  private playerVel = new THREE.Vector3();
  private playerYaw = 0;
  private playerPitch = 0;
  private cameraRoll = 0;
  private eyeHeight = 1.66;
  private headBobPhase = 0;
  private stepDist = 0;
  private battery = 100;
  private flashlightOn = true;
  private stamina = 100;
  private health = 100;
  private crouching = false;
  private hidingWardrobe: WardrobeState | null = null;
  private oxygen = 20.0; // seconds remaining inside wardrobe
  private gaspTimer = 0;
  private caughtReason: 'monster' | 'listener' | 'suffocated' | null = null;
  private jumpscareTimer = 0;
  private jumpscareMonster: MonsterAI | null = null;
  private jumpscareLight!: THREE.PointLight;
  private jumpscareRimLight!: THREE.PointLight;
  private preHidePos = new THREE.Vector3();
  private fearLevel = 0;
  private damageFlash = 0;
  private shakeTime = 0;
  private shakeStrength = 0;
  private statusMessage: string | null = null;
  private statusTimer = 0;
  private currentPrompt: { label: string; sublabel?: string; meta: InteractableMeta; obj: THREE.Object3D } | null = null;

  // Input state
  private keysDown = new Set<string>();
  private touchMoveX = 0;
  private touchMoveY = 0;
  private touchSprint = false;
  private pointerLocked = false;
  private pointerLockDisabled = false;
  private isDraggingLook = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Loop management
  private frameId = 0;
  private isTimeoutId = false;
  private lastTime = 0;
  private clockTime = 0;
  private hudEmitTimer = 0;
  private raycastTimer = 0;
  private raycaster = new THREE.Raycaster();
  private disposed = false;

  constructor(mount: HTMLElement, settings: GameSettings, onHudUpdate: (snapshot: HudSnapshot) => void) {
    this.mount = mount;
    this.settings = { ...settings };
    this.onHudUpdate = onHudUpdate;
    this.audio.setMuted(settings.muted);
    this.audio.setVolume(settings.volume);

    try {
      const saved = localStorage.getItem('hotel_carmesi_best_time');
      if (saved) this.bestTimeSeconds = Number(saved) || null;
    } catch {
      // ignore storage errors
    }

    this.isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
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

    this.initScene();
    this.buildHotel();
    this.buildSecretRoomAndStairs();
    this.buildSecondFloor();
    this.buildEscapeBridge();
    this.buildForest();
    this.spawnMonsters();
    this.resetPlayerToSpawn();
    this.bindEvents();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.lastTime = performance.now();
    this.emitHud();
    this.scheduleNextFrame();
  }

  private initScene(): void {
    const width = this.mount.clientWidth || window.innerWidth;
    const height = this.mount.clientHeight || window.innerHeight;

    const isTouchDevice =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(pointer: coarse)').matches || navigator.maxTouchPoints > 0);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && !isTouchDevice,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.25 * this.settings.exposureBoost;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.35));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = false;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.mount.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0b1518);
    this.scene.fog = new THREE.FogExp2(0x0b1518, 0.022);

    // Only generate PMREM cubemap on desktop hardware GPU (saves VRAM & shader cost on phones)
    if (!this.isSoftwareGl && !isTouchDevice) {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      this.scene.environmentIntensity = 0.28;
      pmrem.dispose();
    }

    this.camera = new THREE.PerspectiveCamera(68, width / height, 0.12, 110);
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);

    // Warm/cool ambient foundation so forest moonlight & hotel architecture read clearly on every screen
    const hemi = new THREE.HemisphereLight(0x6e88a3, 0x33221a, 1.18);
    this.scene.add(hemi);

    // Volumetric moonlit rim directional light hinting grand windows above
    const moon = new THREE.DirectionalLight(0x6e7ea8, 0.55);
    moon.position.set(16, 28, 12);
    this.scene.add(moon);

    // Player flashlight with soft tungsten cone + Lumen indirect bounce fill light
    this.flashlight = new THREE.SpotLight(0xffeed4, 34.0, 38, Math.PI / 4.2, 0.58, 1.25);
    this.flashlight.castShadow = !this.isSoftwareGl;
    if (this.flashlight.castShadow) {
      this.flashlight.shadow.mapSize.set(1024, 1024);
      this.flashlight.shadow.camera.near = 0.3;
      this.flashlight.shadow.camera.far = 34;
      this.flashlight.shadow.bias = -0.0005;
    }
    this.flashlightTarget = new THREE.Object3D();
    this.scene.add(this.flashlight, this.flashlightTarget);
    this.flashlight.target = this.flashlightTarget;

    this.bounceLight = new THREE.PointLight(0xffd7ae, 4.6, 14, 1.6);
    this.scene.add(this.bounceLight);

    // Intense close-up dual strobe lights used solely during the real-time 3D jumpscare
    this.jumpscareLight = new THREE.PointLight(0xff1e34, 0, 7.5, 1.4);
    this.jumpscareRimLight = new THREE.PointLight(0xffe8e0, 0, 8.0, 1.6);
    this.scene.add(this.jumpscareLight, this.jumpscareRimLight);

    // Post-processing composer is allocated lazily ONLY if user selects 'Alta'
    this.applyGraphicsQuality(this.settings.graphicsQuality);

    this.textures = createHotelTextures(this.renderer);
  }

  private buildHotel(): void {
    this.grid = parseHotelMap();
    this.explored = new Array(MAP_COLS * MAP_ROWS).fill(false);

    const marbleFloorMat = new THREE.MeshLambertMaterial({
      map: this.textures.marble.map,
    });
    const woodFloorMat = new THREE.MeshLambertMaterial({
      map: this.textures.parquet.map,
    });
    const stoneFloorMat = new THREE.MeshLambertMaterial({
      map: this.textures.stone.map,
    });
    const makeCarpetMat = (set: { map: THREE.CanvasTexture; normalMap: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture }) =>
      new THREE.MeshLambertMaterial({
        map: set.map,
        alphaTest: 0.5,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      });

    const carpetMats = {
      straight: makeCarpetMat(this.textures.carpetStraight),
      corner: makeCarpetMat(this.textures.carpetCorner),
      tee: makeCarpetMat(this.textures.carpetTee),
      cross: makeCarpetMat(this.textures.carpetCross),
      end: makeCarpetMat(this.textures.carpetEnd),
    };

    const isCarpetTile = (cx: number, cz: number): boolean => {
      const c = this.grid[cz]?.[cx];
      if (!c) return false;
      if (c.surface === 'carpet') return true;
      if (c.type === 'door' || c.type === 'exit') return true;
      if (c.roomId === 'lobby' && cx === 10 && cz >= 12 && cz <= 17) return true;
      if (c.roomId === 'lobby' && cz === 16 && cx >= 7 && cx <= 13) return true;
      return false;
    };

    const carpetGeo = new THREE.PlaneGeometry(CELL_SIZE, CELL_SIZE);
    carpetGeo.rotateX(-Math.PI / 2);

    const wallMat = new THREE.MeshLambertMaterial({
      map: this.textures.wallpaper.map,
    });
    const redWallMat = new THREE.MeshLambertMaterial({
      map: this.textures.redWall.map,
    });
    const stoneWallMat = new THREE.MeshLambertMaterial({
      map: this.textures.stone.map,
    });
    const ceilingMat = new THREE.MeshLambertMaterial({
      map: this.textures.ceiling.map,
    });

    const floorGeo = new THREE.PlaneGeometry(CELL_SIZE, CELL_SIZE);
    const wallGeo = new THREE.BoxGeometry(CELL_SIZE, WALL_HEIGHT, CELL_SIZE);

    for (let z = 0; z < MAP_ROWS; z++) {
      for (let x = 0; x < MAP_COLS; x++) {
        const cell = this.grid[z][x];
        const pos = cellToWorld(x, z);

        if (cell.type === 'wall') {
          // Leave opening directly south of Exit Door (10, 17) so players run out onto the exterior bridge!
          if (x === EXIT_CELL.cx && z === EXIT_CELL.cz + 1) {
            continue;
          }
          const isRedAdj = this.isAdjacentToType(x, z, 'red_floor');
          const isSecretAdj = this.isAdjacentToType(x, z, 'secret_floor');
          const mat = isRedAdj ? redWallMat : isSecretAdj ? stoneWallMat : wallMat;
          const wall = new THREE.Mesh(wallGeo, mat);
          wall.position.set(pos.x, WALL_HEIGHT / 2, pos.z);
          wall.receiveShadow = true;
          this.scene.add(wall);
          continue;
        }

        // Floor tile
        const fMat =
          cell.surface === 'marble'
            ? marbleFloorMat
            : cell.surface === 'stone'
              ? stoneFloorMat
              : woodFloorMat;
        const floor = new THREE.Mesh(floorGeo, fMat);
        floor.rotation.x = -Math.PI / 2;
        floor.position.set(pos.x, 0, pos.z);
        floor.receiveShadow = true;
        this.scene.add(floor);

        // Seamless connected velvet crimson runner (straight, corner, tee, cross & end-cap)
        if (isCarpetTile(x, z)) {
          const n = isCarpetTile(x, z - 1);
          const e = isCarpetTile(x + 1, z);
          const s = isCarpetTile(x, z + 1);
          const w = isCarpetTile(x - 1, z);
          const count = Number(n) + Number(e) + Number(s) + Number(w);

          let mat = carpetMats.straight;
          let rotY = 0;

          if (count === 4) {
            mat = carpetMats.cross;
            rotY = 0;
          } else if (count === 3) {
            mat = carpetMats.tee;
            if (!n) rotY = 0;
            else if (!e) rotY = -Math.PI / 2;
            else if (!s) rotY = Math.PI;
            else rotY = Math.PI / 2;
          } else if (count === 2) {
            if (n && s) {
              mat = carpetMats.straight;
              rotY = 0;
            } else if (e && w) {
              mat = carpetMats.straight;
              rotY = Math.PI / 2;
            } else if (n && e) {
              mat = carpetMats.corner;
              rotY = 0;
            } else if (e && s) {
              mat = carpetMats.corner;
              rotY = -Math.PI / 2;
            } else if (s && w) {
              mat = carpetMats.corner;
              rotY = Math.PI;
            } else {
              mat = carpetMats.corner;
              rotY = Math.PI / 2;
            }
          } else if (count === 1) {
            mat = carpetMats.end;
            if (s) rotY = 0;
            else if (w) rotY = -Math.PI / 2;
            else if (n) rotY = Math.PI;
            else rotY = Math.PI / 2;
          } else {
            mat = carpetMats.straight;
            rotY = 0;
          }

          const runner = new THREE.Mesh(carpetGeo, mat);
          runner.position.set(pos.x, 0.014, pos.z);
          runner.rotation.y = rotY;
          runner.receiveShadow = true;
          this.scene.add(runner);
        }

        // Ceiling tile
        const ceil = new THREE.Mesh(floorGeo, cell.type === 'red_floor' ? stoneWallMat : ceilingMat);
        ceil.rotation.x = Math.PI / 2;
        ceil.position.set(pos.x, WALL_HEIGHT, pos.z);
        this.scene.add(ceil);

        // Special doors / secret passages / iron gate / grand exit
        if (cell.type === 'door') {
          this.createDoor(x, z, 'door', `door_${x}_${z}`);
        } else if (cell.type === 'secret_door') {
          const kind = cell.roomId === 'secret_bookcase' ? 'secret_bookcase' : 'secret_painting';
          this.createDoor(x, z, kind, kind);
        } else if (cell.type === 'gate') {
          this.createIronGate(x, z);
        } else if (cell.type === 'exit') {
          this.createExitDoors(x, z);
        }
      }
    }

    // Lobby grand marble columns (4 architectural focal pillars)
    const colGeo = new THREE.CylinderGeometry(0.28, 0.34, WALL_HEIGHT, 14);
    const colMat = new THREE.MeshStandardMaterial({
      map: this.textures.marble.map,
      roughness: 0.35,
      metalness: 0.12,
    });
    const brassTrimMat = new THREE.MeshStandardMaterial({
      map: this.textures.brass.map,
      metalness: 0.9,
      roughness: 0.3,
    });
    [
      [8, 13],
      [12, 13],
      [8, 16],
      [12, 16],
    ].forEach(([cx, cz]) => {
      const p = cellToWorld(cx, cz);
      const col = new THREE.Mesh(colGeo, colMat);
      col.position.set(p.x, WALL_HEIGHT / 2, p.z);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.32, 0.25, 14), brassTrimMat);
      cap.position.set(p.x, WALL_HEIGHT - 0.15, p.z);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.28, 14), brassTrimMat);
      base.position.set(p.x, 0.14, p.z);
      this.scene.add(col, cap, base);
      this.obstacles.push({ x: p.x, z: p.z, radius: 0.46 });
    });

    // Wall sconces with flickering warm amber & eerie crimson dynamic lighting
    this.buildSconces();

    // Hanging oil portraits along hallways & West Gallery
    this.buildPortraits();

    // Furnish rooms, puzzle stations, wardrobes, and batteries
    this.buildProps();

    // Collectible lore notes containing puzzle clues
    this.buildLoreNotes();

    // Floating dust motes + crimson boiler embers
    this.buildParticles();
  }

  private isAdjacentToType(cx: number, cz: number, t: FloorCell['type']): boolean {
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    for (const [dx, dz] of dirs) {
      const nx = cx + dx;
      const nz = cz + dz;
      if (nx >= 0 && nx < MAP_COLS && nz >= 0 && nz < MAP_ROWS && this.grid[nz][nx].type === t) {
        return true;
      }
    }
    return false;
  }

  private getDoorAxis(cx: number, cz: number): 'x' | 'z' {
    // If walls are on left/right (east/west), door spans X
    const wLeft = cx > 0 && this.grid[cz][cx - 1].type === 'wall';
    const wRight = cx < MAP_COLS - 1 && this.grid[cz][cx + 1].type === 'wall';
    return wLeft && wRight ? 'x' : 'z';
  }

  private createDoor(cx: number, cz: number, kind: DoorState['kind'], id: string): void {
    const pos = cellToWorld(cx, cz);
    const axis = this.getDoorAxis(cx, cz);
    const pivot = new THREE.Object3D();
    pivot.position.set(pos.x, 0, pos.z);

    if (kind === 'secret_bookcase') {
      const bc = createBookcase(this.textures);
      bc.scale.set(1.26, 1.31, 0.9);
      bc.position.set(0, 0, 0);
      if (axis === 'z') bc.rotation.y = Math.PI / 2;

      // Glowing protruding crimson trigger tome
      const triggerTome = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.42, 0.36),
        new THREE.MeshStandardMaterial({ color: 0xe6182c, emissive: 0xd91026, emissiveIntensity: 2.2 })
      );
      triggerTome.position.set(0.32, 1.48, 0.12);
      bc.add(triggerTome);

      pivot.add(bc);
      this.tagInteractable(bc, {
        kind: 'secret_bookcase',
        id,
        label: 'Empujar el tomo escarlata',
        sublabel: 'Estantería sospechosa',
      });
    } else if (kind === 'secret_painting') {
      const wall = new THREE.Mesh(
        new THREE.BoxGeometry(axis === 'x' ? CELL_SIZE : 0.42, WALL_HEIGHT, axis === 'z' ? CELL_SIZE : 0.42),
        new THREE.MeshStandardMaterial({ map: this.textures.wallpaper.map, normalMap: this.textures.wallpaper.normalMap, roughness: 0.85 })
      );
      wall.position.y = WALL_HEIGHT / 2;
      pivot.add(wall);

      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 2.35, 1.65),
        new THREE.MeshStandardMaterial({ map: this.textures.brass.map, metalness: 0.85, roughness: 0.32 })
      );
      frame.position.set(-0.24, 1.95, 0);
      const canvasMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(1.42, 2.1),
        new THREE.MeshStandardMaterial({ map: this.textures.portraits[0], emissive: 0x3a060b, emissiveIntensity: 0.35 })
      );
      canvasMesh.rotation.y = -Math.PI / 2;
      canvasMesh.position.set(-0.33, 1.95, 0);
      pivot.add(frame, canvasMesh);

      this.tagInteractable(pivot, {
        kind: 'secret_painting',
        id,
        label: 'Desplazar el retrato antiguo',
        sublabel: 'Parece haber aire detrás del lienzo',
      });
    } else {
      const woodMat = new THREE.MeshStandardMaterial({
        map: this.textures.wood.map,
        normalMap: this.textures.wood.normalMap,
        roughness: 0.62,
      });
      const brassMat = new THREE.MeshStandardMaterial({ map: this.textures.brass.map, metalness: 0.9, roughness: 0.25 });
      const hingeOffset = -CELL_SIZE / 2 + 0.1;
      const doorLeaf = new THREE.Group();
      if (axis === 'x') {
        pivot.position.x += hingeOffset;
        const leaf = new THREE.Mesh(new THREE.BoxGeometry(CELL_SIZE - 0.15, WALL_HEIGHT - 0.2, 0.22), woodMat);
        leaf.position.set((CELL_SIZE - 0.15) / 2, (WALL_HEIGHT - 0.2) / 2, 0);
        const knob1 = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), brassMat);
        knob1.position.set(CELL_SIZE - 0.55, 1.05, 0.16);
        const knob2 = knob1.clone();
        knob2.position.z = -0.16;
        doorLeaf.add(leaf, knob1, knob2);
      } else {
        pivot.position.z += hingeOffset;
        const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.22, WALL_HEIGHT - 0.2, CELL_SIZE - 0.15), woodMat);
        leaf.position.set(0, (WALL_HEIGHT - 0.2) / 2, (CELL_SIZE - 0.15) / 2);
        const knob1 = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), brassMat);
        knob1.position.set(0.16, 1.05, CELL_SIZE - 0.55);
        const knob2 = knob1.clone();
        knob2.position.x = -0.16;
        doorLeaf.add(leaf, knob1, knob2);
      }
      pivot.add(doorLeaf);
      this.tagInteractable(doorLeaf, { kind: 'door', id, label: 'Abrir / cerrar puerta' });
    }

    this.scene.add(pivot);
    this.doors.push({ cx, cz, kind, id, pivot, isOpen: false, progress: 0, baseX: pivot.position.x, baseZ: pivot.position.z, axis });
  }

  private createIronGate(cx: number, cz: number): void {
    const pos = cellToWorld(cx, cz);
    const pivot = new THREE.Object3D();
    pivot.position.set(pos.x, 0, pos.z);

    const ironMat = new THREE.MeshStandardMaterial({ color: 0x261e1e, metalness: 0.85, roughness: 0.48 });
    for (let i = -3; i <= 3; i++) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, WALL_HEIGHT, 8), ironMat);
      bar.position.set(i * 0.48, WALL_HEIGHT / 2, 0);
      pivot.add(bar);
    }
    const cross1 = new THREE.Mesh(new THREE.BoxGeometry(CELL_SIZE, 0.14, 0.12), ironMat);
    cross1.position.y = 1.2;
    const cross2 = cross1.clone();
    cross2.position.y = 2.8;
    pivot.add(cross1, cross2);

    this.tagInteractable(pivot, {
      kind: 'gate_panel',
      id: 'boiler_gate',
      label: 'Reja sellada de Calderas',
      sublabel: 'Activa el tablero eléctrico contiguo',
    });

    this.scene.add(pivot);
    this.doors.push({ cx, cz, kind: 'gate', id: 'boiler_gate', pivot, isOpen: false, progress: 0, baseX: pos.x, baseZ: pos.z, axis: 'x' });
  }

  private createExitDoors(cx: number, cz: number): void {
    const pos = cellToWorld(cx, cz);
    const woodMat = new THREE.MeshStandardMaterial({ map: this.textures.wood.map, roughness: 0.55 });
    const brassMat = new THREE.MeshStandardMaterial({ map: this.textures.brass.map, metalness: 0.92, roughness: 0.25 });

    const group = new THREE.Group();
    group.position.set(pos.x, 0, pos.z + 0.9);

    this.exitLeftDoor = new THREE.Group();
    this.exitLeftDoor.position.set(-CELL_SIZE / 2, 0, 0);
    const leftMesh = new THREE.Mesh(new THREE.BoxGeometry(CELL_SIZE / 2 - 0.04, WALL_HEIGHT, 0.28), woodMat);
    leftMesh.position.set(CELL_SIZE / 4, WALL_HEIGHT / 2, 0);
    this.exitLeftDoor.add(leftMesh);

    this.exitRightDoor = new THREE.Group();
    this.exitRightDoor.position.set(CELL_SIZE / 2, 0, 0);
    const rightMesh = new THREE.Mesh(new THREE.BoxGeometry(CELL_SIZE / 2 - 0.04, WALL_HEIGHT, 0.28), woodMat);
    rightMesh.position.set(-CELL_SIZE / 4, WALL_HEIGHT / 2, 0);
    this.exitRightDoor.add(rightMesh);

    // Three glowing padlock seal indicators for Bronze, Silver, and Crimson keys
    const keyColors = [0xd49a45, 0xd2d8e0, 0xe52437];
    keyColors.forEach((hex, idx) => {
      const mat = new THREE.MeshStandardMaterial({
        color: 0x3b2c2a,
        emissive: hex,
        emissiveIntensity: 0.25,
        metalness: 0.85,
        roughness: 0.3,
      });
      this.exitLockMats.push(mat);
      const lock = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), mat);
      lock.position.set((idx - 1) * 0.68, 1.85, -0.35);
      group.add(lock);
    });

    const crossbar = new THREE.Mesh(new THREE.BoxGeometry(CELL_SIZE * 0.88, 0.14, 0.14), brassMat);
    crossbar.position.set(0, 1.45, -0.24);
    group.add(crossbar);

    // Soft moonlit beacon above exit
    const exitLight = new THREE.PointLight(0x88a4cc, 4.0, 9, 1.8);
    exitLight.position.set(0, 3.1, -1.0);
    group.add(exitLight);

    group.add(this.exitLeftDoor, this.exitRightDoor);
    this.tagInteractable(group, {
      kind: 'exit',
      id: 'main_exit',
      label: 'Puerta Principal del Hotel',
      sublabel: 'Requiere las 3 llaves maestras',
    });
    this.scene.add(group);
  }

  /** Exterior abyss suspension bridge, gas lanterns, safe cliff & destructible lever for the finale. */
  private buildEscapeBridge(): void {
    const exitPos = cellToWorld(EXIT_CELL.cx, EXIT_CELL.cz);
    this.bridgeX = exitPos.x;
    const bridgeLength = 28.8;
    const segCount = 12;
    const segLen = bridgeLength / segCount; // 2.4m each
    this.bridgeStartZ = exitPos.z + CELL_SIZE * 1.5; // 34.2
    this.bridgeEndZ = this.bridgeStartZ + bridgeLength; // 63.0

    const stoneMat = new THREE.MeshStandardMaterial({
      map: this.textures.stone.map,
      normalMap: this.textures.stone.normalMap,
      roughnessMap: this.textures.stone.roughnessMap,
      roughness: 0.9,
      metalness: 0.06,
    });
    const woodMat = new THREE.MeshStandardMaterial({
      map: this.textures.wood.map,
      normalMap: this.textures.wood.normalMap,
      roughnessMap: this.textures.wood.roughnessMap,
      roughness: 0.78,
      metalness: 0.08,
    });
    const ironMat = new THREE.MeshStandardMaterial({
      color: 0x201c1c,
      metalness: 0.85,
      roughness: 0.48,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      map: this.textures.brass.map,
      metalness: 0.92,
      roughness: 0.25,
    });

    // Porch stone slab covering cell (10, 18) directly outside the double exit doors
    const porch = new THREE.Mesh(new THREE.BoxGeometry(CELL_SIZE + 0.8, 0.3, CELL_SIZE + 0.4), stoneMat);
    porch.position.set(this.bridgeX, -0.14, exitPos.z + CELL_SIZE);
    porch.receiveShadow = true;
    this.scene.add(porch);

    // Exterior stone archway pillars flanking the open hotel exit
    [-2.0, 2.0].forEach((ox) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.7, WALL_HEIGHT + 1.2, 0.85), stoneMat);
      pillar.position.set(this.bridgeX + ox, (WALL_HEIGHT + 1.2) / 2, this.bridgeStartZ - 0.1);
      this.scene.add(pillar);
    });
    const archHeader = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.0, 0.9), stoneMat);
    archHeader.position.set(this.bridgeX, WALL_HEIGHT + 0.7, this.bridgeStartZ - 0.1);
    this.scene.add(archHeader);

    // Chasm crimson fog abyss below + dark canyon cliff walls on left & right
    const abyssFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(56, 56),
      new THREE.MeshBasicMaterial({ color: 0x2a0308 })
    );
    abyssFloor.rotation.x = -Math.PI / 2;
    abyssFloor.position.set(this.bridgeX, -15, this.bridgeStartZ + bridgeLength / 2);
    this.scene.add(abyssFloor);

    const glowMist = new THREE.Mesh(
      new THREE.PlaneGeometry(46, bridgeLength + 12),
      new THREE.MeshBasicMaterial({
        color: 0x9c0d1f,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      })
    );
    glowMist.rotation.x = -Math.PI / 2;
    glowMist.position.set(this.bridgeX, -11.5, this.bridgeStartZ + bridgeLength / 2);
    this.scene.add(glowMist);

    [-14.5, 14.5].forEach((ox) => {
      const cliff = new THREE.Mesh(new THREE.BoxGeometry(10, 32, bridgeLength + 20), stoneMat);
      cliff.position.set(this.bridgeX + ox, -4, this.bridgeStartZ + bridgeLength / 2);
      this.scene.add(cliff);
    });

    // Visual red glow mist replaces 3 expensive under-bridge PointLights

    // 12 Collapsible timber bridge segments (snap & fall sequentially when lever pulled)
    this.bridgeSegments = [];
    const lanternMat = new THREE.MeshStandardMaterial({
      color: 0xffd28a,
      emissive: 0xff8c32,
      emissiveIntensity: 2.8,
    });

    for (let i = 0; i < segCount; i++) {
      const segZ = this.bridgeStartZ + (i + 0.5) * segLen;
      const g = new THREE.Group();
      g.position.set(this.bridgeX, 0, segZ);

      // Two sturdy plank rows per segment with tiny seam gap so collapse reads vividly
      for (let p = -1; p <= 1; p += 2) {
        const plank = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.24, segLen * 0.45), woodMat);
        plank.position.set(0, -0.12, p * segLen * 0.24);
        plank.receiveShadow = true;
        g.add(plank);
      }

      // Twin iron side joists & rope-railing posts
      [-1.72, 1.72].forEach((sx) => {
        const curb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.32, segLen * 0.96), ironMat);
        curb.position.set(sx, -0.02, 0);
        g.add(curb);

        const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.28, 0.14), woodMat);
        post.position.set(sx, 0.62, 0);
        g.add(post);

        // Glowing iron gas lanterns every 3rd segment (emissive bulbs only for high FPS)
        if (i === 1 || i === 4 || i === 7 || i === 10) {
          const lampHead = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), lanternMat);
          lampHead.position.set(sx, 1.4, 0);
          g.add(lampHead);
        }
      });

      this.scene.add(g);
      // Center segments drop first for dramatic visual impact!
      const distFromMid = Math.abs(i - (segCount - 1) / 2);
      const delay = 0.08 + distFromMid * 0.12;
      this.bridgeSegments.push({
        group: g,
        baseY: 0,
        baseZ: segZ,
        delay,
        rx: (i % 2 === 0 ? 1 : -1) * (0.8 + (i % 3) * 0.35),
        rz: (i % 2 === 0 ? -1 : 1) * (0.45 + (i % 4) * 0.18),
      });
    }

    // Twin taut suspension chains spanning the full bridge
    this.bridgeChainsGroup = new THREE.Group();
    [-1.72, 1.72].forEach((sx) => {
      const chainCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(this.bridgeX + sx, 3.0, this.bridgeStartZ),
        new THREE.Vector3(this.bridgeX + sx, 1.22, this.bridgeStartZ + bridgeLength * 0.25),
        new THREE.Vector3(this.bridgeX + sx, 1.05, this.bridgeStartZ + bridgeLength * 0.5),
        new THREE.Vector3(this.bridgeX + sx, 1.22, this.bridgeStartZ + bridgeLength * 0.75),
        new THREE.Vector3(this.bridgeX + sx, 3.0, this.bridgeEndZ),
      ]);
      const chain = new THREE.Mesh(new THREE.TubeGeometry(chainCurve, 24, 0.055, 6, false), ironMat);
      this.bridgeChainsGroup!.add(chain);
    });
    this.scene.add(this.bridgeChainsGroup);

    // Far Cliff Safe Stone Platform (escaped side)
    const farPlatform = new THREE.Mesh(new THREE.BoxGeometry(12, 16, 10), stoneMat);
    farPlatform.position.set(this.bridgeX, -8, this.bridgeEndZ + 5);
    farPlatform.receiveShadow = true;
    this.scene.add(farPlatform);

    // Far Stone Archway pillars leading OPEN straight into the exterior forest!
    [-2.4, 2.4].forEach((ox) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.8, 5.2, 0.8), stoneMat);
      p.position.set(this.bridgeX + ox, 2.6, this.bridgeEndZ + 6.4);
      this.scene.add(p);
    });
    const farBeam = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.8, 0.8), stoneMat);
    farBeam.position.set(this.bridgeX, 5.2, this.bridgeEndZ + 6.4);
    this.scene.add(farBeam);

    const dawnLight = new THREE.PointLight(0x88b8ee, 11.0, 22, 1.5);
    dawnLight.position.set(this.bridgeX, 3.6, this.bridgeEndZ + 5.2);
    this.scene.add(dawnLight);

    // Start the bridge collapsed (parts hidden until player brings 12 planks + 2 ropes!)
    this.bridgeSegments.forEach((seg) => {
      seg.group.visible = false;
      seg.group.position.set(this.bridgeX, seg.baseY - 12, seg.baseZ);
    });
    if (this.bridgeChainsGroup) {
      this.bridgeChainsGroup.visible = false;
    }

    // Main double exit doors start WIDE OPEN so players can re-enter after rebuilding the bridge
    if (this.exitLeftDoor && this.exitRightDoor) {
      this.exitLeftDoor.rotation.y = 1.48;
      this.exitRightDoor.rotation.y = -1.48;
    }

    // Glowing timber workbench/build anchor right beside the chasm edge
    const buildGroup = new THREE.Group();
    buildGroup.position.set(this.bridgeX - 1.1, 0, this.bridgeEndZ + 0.9);
    const crateBase = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.72, 0.65), woodMat);
    crateBase.position.y = 0.36;
    const blueprint = new THREE.Mesh(
      new THREE.PlaneGeometry(0.66, 0.44),
      new THREE.MeshBasicMaterial({ color: 0xe6d5b4, side: THREE.DoubleSide })
    );
    blueprint.rotation.x = -Math.PI / 2;
    blueprint.position.y = 0.74;
    this.buildSpotMat = new THREE.MeshStandardMaterial({
      color: 0xf4b85e,
      emissive: 0xe69535,
      emissiveIntensity: 2.6,
    });
    const marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), this.buildSpotMat);
    marker.position.y = 1.38;
    buildGroup.add(crateBase, blueprint, marker);
    this.tagInteractable(buildGroup, {
      kind: 'bridge_build',
      id: 'bridge_build',
      label: 'Construir el puente',
      sublabel: 'Requiere 12 tablas y 2 sogas del bosque',
    });
    this.scene.add(buildGroup);

    // Interactive Brass & Iron Lever ("PALANCA") right beside where the player spawns!
    const leverGroup = new THREE.Group();
    leverGroup.position.set(this.bridgeX + 1.15, 0, this.bridgeEndZ + 1.85);

    const pedestal = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.05, 0.65), stoneMat);
    pedestal.position.y = 0.525;
    leverGroup.add(pedestal);

    const slotBox = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.48), ironMat);
    slotBox.position.y = 1.1;
    leverGroup.add(slotBox);

    this.bridgeLeverHandle = new THREE.Group();
    this.bridgeLeverHandle.position.set(0, 1.12, 0);
    this.bridgeLeverHandle.rotation.x = 0.92; // Already pulled from part 1!
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.85, 8), ironMat);
    rod.position.y = 0.42;
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), brassMat);
    knob.position.y = 0.86;
    this.bridgeLeverHandle.add(rod, knob);
    leverGroup.add(this.bridgeLeverHandle);

    // Bright unmistakable indicator beacon lamp on the lever
    this.bridgeLeverLampMat = new THREE.MeshStandardMaterial({
      color: 0xffd07a,
      emissive: 0xe89c3a,
      emissiveIntensity: 3.2,
    });
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), this.bridgeLeverLampMat);
    beacon.position.set(0, 2.28, 0);
    leverGroup.add(beacon);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.2, 6), ironMat);
    pole.position.set(0, 1.65, -0.2);
    leverGroup.add(pole);

    const leverLight = new THREE.PointLight(0xffa44c, 9.5, 16, 1.5);
    leverLight.position.set(0, 2.25, 0.35);
    leverGroup.add(leverLight);

    this.tagInteractable(leverGroup, {
      kind: 'bridge_lever',
      id: 'bridge_lever',
      label: 'Palanca del puente (Construir)',
      sublabel: 'Reúne 12 tablas y 2 sogas en el bosque',
    });
    this.scene.add(leverGroup);
  }

  /** Build the exterior moonlit pine forest with 12 planks, 2 ropes, cabin ruins, campfire & zero monsters. */
  private buildForest(): void {
    const cx = this.bridgeX;
    const forestCenterZ = (FOREST_BOUNDS.minZ + FOREST_BOUNDS.maxZ) * 0.5;

    // Vast natural ground extending far beyond playable bounds so no box edge floats in void
    const groundGeo = new THREE.PlaneGeometry(240, 200);
    const groundMat = new THREE.MeshLambertMaterial({
      map: this.textures.forestGround.map,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(cx, 0, this.bridgeEndZ + 92);
    this.scene.add(ground);

    // Subtle dirt path leading from the stone archway to the campfire, cabin & east camp
    const pathMat = new THREE.MeshLambertMaterial({
      color: 0x3b2c1e,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const makePathStrip = (x: number, z: number, w: number, l: number, ry = 0) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), pathMat);
      m.rotation.x = -Math.PI / 2;
      m.rotation.z = ry;
      m.position.set(x, 0.015, z);
      m.receiveShadow = true;
      this.scene.add(m);
    };
    makePathStrip(cx, 84, 3.6, 32); // main entrance trail
    makePathStrip(cx - 10, 96, 2.8, 22, 1.3); // west trail to cabin
    makePathStrip(cx + 10, 100, 2.8, 22, -1.35); // east trail to camp
    makePathStrip(cx + 2, 114, 2.8, 28, 0.15); // south loop

    // Stone floor connecting far cliff seamlessly through archway to forest path
    const apron = new THREE.Mesh(
      new THREE.BoxGeometry(12, 0.3, 4.2),
      new THREE.MeshStandardMaterial({ map: this.textures.stone.map, roughness: 0.9 })
    );
    apron.position.set(cx, -0.14, this.bridgeEndZ + 7.2);
    this.scene.add(apron);

    // Warm forest trail lanterns (keep real PointLights on alternating posts for smooth GPU performance)
    FOREST_LANTERNS.forEach((l, i) => {
      const post = createForestLanternPost(this.textures, l.color, l.intensity);
      post.group.position.set(l.x, 0, l.z);
      post.group.rotation.y = Math.atan2(cx - l.x, 96 - l.z);
      this.scene.add(post.group);
      if (i === 0 || i === 4) {
        this.flickerLights.push({
          light: post.light,
          baseIntensity: l.intensity * 1.4,
          speed: 1.4 + (i % 4) * 0.5,
          offset: i * 1.1,
        });
      } else {
        post.light.removeFromParent();
      }
      this.forestObstacles.push({ x: l.x, z: l.z, radius: 0.35 });
    });

    // Landmark 1: Abandoned Ranger Cabin (West clearing — houses rope #1!)
    const cabin = createCabinRuins(this.textures);
    cabin.position.set(cx - 21.5, 0, 94.5);
    cabin.rotation.y = 0.72;
    this.scene.add(cabin);
    this.forestObstacles.push({ x: cx - 23.0, z: 93.2, radius: 1.6 });

    // Landmark 2: Glowing Central Campfire
    const fire = createCampfire(this.textures);
    fire.group.position.set(cx + 1.5, 0, 99.5);
    this.scene.add(fire.group);
    this.flickerLights.push({
      light: fire.light,
      baseIntensity: 18,
      speed: 5.5,
      offset: 0.3,
    });
    this.forestObstacles.push({ x: cx + 1.5, z: 99.5, radius: 0.95 });

    // Landmark 3: Woodcutter shelter (East clearing — houses rope #2!)
    const eastCabin = createCabinRuins(this.textures);
    eastCabin.position.set(cx + 21.5, 0, 104.0);
    eastCabin.rotation.y = -0.85;
    eastCabin.scale.setScalar(0.88);
    this.scene.add(eastCabin);
    this.forestObstacles.push({ x: cx + 23.0, z: 103.5, radius: 1.4 });

    // Natural perimeter boulders framing the outer canyon edges
    const rockMat = new THREE.MeshLambertMaterial({
      map: this.textures.stone.map,
      color: 0x454a46,
    });
    const rockGeo = new THREE.DodecahedronGeometry(1.8, 0);
    for (let i = 0; i < 20; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const rx = cx + side * (36 + (i % 3) * 3.5);
      const rz = FOREST_BOUNDS.minZ + (i / 20) * 72;
      const rock = new THREE.Mesh(rockGeo, rockMat);
      rock.scale.set(1.2 + (i % 3) * 0.4, 0.9 + (i % 4) * 0.45, 1.3);
      rock.position.set(rx, 0.7, rz);
      rock.rotation.set(i * 0.3, i * 0.9, 0);
      this.scene.add(rock);
    }

    // Playable interior composite pine trees (avoiding trails, pickups & cabins!)
    const blockedPts: { x: number; z: number; r: number }[] = [
      { x: cx, z: 78, r: 5.5 },
      { x: cx, z: 88, r: 4.5 },
      { x: cx + 1.5, z: 99.5, r: 5.5 },
      { x: cx - 21.5, z: 94.5, r: 6.5 },
      { x: cx + 21.5, z: 104.0, r: 6.2 },
      ...FOREST_PLANKS.map((p) => ({ x: p.x, z: p.z, r: 2.8 })),
      ...FOREST_ROPES.map((r) => ({ x: r.x, z: r.z, r: 2.8 })),
      ...FOREST_LANTERNS.map((l) => ({ x: l.x, z: l.z, r: 2.5 })),
    ];

    let seed = 4219;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const treeCount = 38;
    let placed = 0;
    for (let attempt = 0; attempt < 320 && placed < treeCount; attempt++) {
      const tx = FOREST_BOUNDS.minX + 2 + rand() * (FOREST_BOUNDS.maxX - FOREST_BOUNDS.minX - 4);
      const tz = FOREST_BOUNDS.minZ + 3 + rand() * (FOREST_BOUNDS.maxZ - FOREST_BOUNDS.minZ - 6);
      const tooClose = blockedPts.some((b) => Math.hypot(b.x - tx, b.z - tz) < b.r);
      if (tooClose) continue;
      const scale = 0.85 + rand() * 0.6;
      const tree = createPineTree(this.textures, scale);
      tree.position.set(tx, 0, tz);
      tree.rotation.y = rand() * Math.PI * 2;
      this.scene.add(tree);
      this.forestObstacles.push({ x: tx, z: tz, radius: 0.45 * scale });
      blockedPts.push({ x: tx, z: tz, r: 3.6 });
      placed++;
    }

    // Dense outer horizon grove ringing the entire forest perimeter using InstancedMesh
    const outerCount = 64;
    const trunkInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.2, 0.42, 6.0, 5),
      new THREE.MeshLambertMaterial({ map: this.textures.bark.map }),
      outerCount
    );
    const crownInst = new THREE.InstancedMesh(
      new THREE.ConeGeometry(2.8, 8.8, 6),
      new THREE.MeshLambertMaterial({ color: 0x16261a }),
      outerCount
    );
    const dummy = new THREE.Object3D();
    for (let i = 0; i < outerCount; i++) {
      const angle = (i / outerCount) * Math.PI * 1.32 - Math.PI * 0.16; // wrap W, S, E around forest
      const dist = 42 + rand() * 24;
      const ox = cx + Math.cos(angle) * dist;
      const oz = forestCenterZ + Math.sin(angle) * (dist * 0.98) + 8;
      const sc = 0.95 + rand() * 0.7;
      dummy.position.set(ox, 3.0 * sc, oz);
      dummy.scale.setScalar(sc);
      dummy.rotation.y = rand() * Math.PI * 2;
      dummy.updateMatrix();
      trunkInst.setMatrixAt(i, dummy.matrix);
      dummy.position.set(ox, 7.6 * sc, oz);
      dummy.updateMatrix();
      crownInst.setMatrixAt(i, dummy.matrix);
    }
    trunkInst.computeBoundingSphere();
    crownInst.computeBoundingSphere();
    this.scene.add(trunkInst, crownInst);

    // 12 Wooden Planks pickups
    this.plankPickups = [];
    FOREST_PLANKS.forEach((p, idx) => {
      const obj = createWoodPlankPickup(this.textures);
      obj.position.set(p.x, 0, p.z);
      obj.rotation.y = p.rotY;
      this.tagInteractable(obj, {
        kind: 'wood_plank',
        id: p.id,
        label: `Recoger tabla de madera (${idx + 1}/12)`,
        sublabel: p.landmark,
      });
      this.scene.add(obj);
      this.plankPickups.push({ obj, x: p.x, z: p.z, collected: false });
    });

    // 2 Coiled Rope pickups
    this.ropePickups = [];
    FOREST_ROPES.forEach((r, idx) => {
      const obj = createRopePickup(this.textures);
      obj.position.set(r.x, 0, r.z);
      obj.rotation.y = r.rotY;
      this.tagInteractable(obj, {
        kind: 'rope',
        id: r.id,
        label: `Recoger soga resistente (${idx + 1}/2)`,
        sublabel: r.landmark,
      });
      this.scene.add(obj);
      this.ropePickups.push({ obj, x: r.x, z: r.z, collected: false });
    });

    // Gentle glowing moonlit forest fireflies
    const ffCount = this.isSoftwareGl ? 70 : 180;
    const ffPos = new Float32Array(ffCount * 3);
    for (let i = 0; i < ffCount; i++) {
      ffPos[i * 3] = FOREST_BOUNDS.minX + rand() * (FOREST_BOUNDS.maxX - FOREST_BOUNDS.minX);
      ffPos[i * 3 + 1] = 0.6 + rand() * 5.0;
      ffPos[i * 3 + 2] = FOREST_BOUNDS.minZ + rand() * (FOREST_BOUNDS.maxZ - FOREST_BOUNDS.minZ);
    }
    const ffGeo = new THREE.BufferGeometry();
    ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
    this.forestFireflies = new THREE.Points(
      ffGeo,
      new THREE.PointsMaterial({
        map: this.textures.dustSprite,
        color: 0xdff29b,
        size: 0.24,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    this.scene.add(this.forestFireflies);
  }

  /** Build the Secret Room behind the North Passage and the grand walkable staircase leading up to Floor 2. */
  private buildSecretRoomAndStairs(): void {
    const stoneFloorMat = new THREE.MeshLambertMaterial({
      map: this.textures.stone.map,
    });
    const wallMat = new THREE.MeshLambertMaterial({
      map: this.textures.redWall.map,
    });
    const woodMat = new THREE.MeshLambertMaterial({
      map: this.textures.wood.map,
    });
    const carpetMat = new THREE.MeshLambertMaterial({
      map: this.textures.carpet.map,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      map: this.textures.brass.map,
      metalness: 0.9,
      roughness: 0.28,
    });

    const w = SECRET_ROOM_BOUNDS.maxX - SECRET_ROOM_BOUNDS.minX; // 18m
    const d = SECRET_ROOM_BOUNDS.maxZ - SECRET_ROOM_BOUNDS.minZ; // 7.2m
    const cz = (SECRET_ROOM_BOUNDS.minZ + SECRET_ROOM_BOUNDS.maxZ) * 0.5; // -37.8

    // Floor & vaulted ceiling of Sala Secreta
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), stoneFloorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, cz);
    floor.receiveShadow = true;
    this.scene.add(floor);

    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(w, d), stoneFloorMat);
    ceil.rotation.x = Math.PI / 2;
    ceil.position.set(0, WALL_HEIGHT + 0.2, cz);
    this.scene.add(ceil);

    // Side & front/back walls (leaving centered 3.6m doorways at South z=-34.2 and North z=-41.4)
    const wallH = WALL_HEIGHT + 0.2;
    const westWall = new THREE.Mesh(new THREE.BoxGeometry(0.5, wallH, d), wallMat);
    westWall.position.set(SECRET_ROOM_BOUNDS.minX, wallH / 2, cz);
    const eastWall = westWall.clone();
    eastWall.position.x = SECRET_ROOM_BOUNDS.maxX;
    this.scene.add(westWall, eastWall);

    const sideSegW = (w - CELL_SIZE) / 2;
    [-1, 1].forEach((side) => {
      const segX = side * (CELL_SIZE / 2 + sideSegW / 2);
      const southSeg = new THREE.Mesh(new THREE.BoxGeometry(sideSegW, wallH, 0.5), wallMat);
      southSeg.position.set(segX, wallH / 2, SECRET_ROOM_BOUNDS.maxZ);
      const northSeg = new THREE.Mesh(new THREE.BoxGeometry(sideSegW, wallH, 0.5), wallMat);
      northSeg.position.set(segX, wallH / 2, SECRET_ROOM_BOUNDS.minZ);
      this.scene.add(southSeg, northSeg);
    });

    // Dramatic red carpet path leading from North Passage doorway straight up to the staircase
    const runner = new THREE.Mesh(new THREE.PlaneGeometry(2.4, d), carpetMat);
    runner.rotation.x = -Math.PI / 2;
    runner.position.set(0, 0.02, cz);
    this.scene.add(runner);

    // Brass oil sconces & warm chandelier inside Sala Secreta
    const ch = createChandelier(this.textures);
    ch.group.position.set(0, wallH, cz);
    this.scene.add(ch.group);
    this.flickerLights.push({ light: ch.light, baseIntensity: 14.0, speed: 1.5, offset: 2.1, mat: ch.bulbs });

    // Props inside Sala Secreta (writing desk, wardrobe, antique sofa)
    const desk = createWritingDesk(this.textures);
    desk.position.set(-5.8, 0, cz - 1.2);
    desk.rotation.y = Math.PI * 0.25;
    this.scene.add(desk);

    const wd = createWardrobe(this.textures);
    wd.group.position.set(6.8, 0, cz);
    wd.group.rotation.y = -Math.PI / 2;
    this.wardrobes.push({
      id: 'wardrobe_secret_room',
      pos: new THREE.Vector3(6.8, 0, cz),
      forward: new THREE.Vector3(-1, 0, 0),
      leftDoor: wd.leftDoor,
      rightDoor: wd.rightDoor,
      openAnim: 0,
    });
    this.tagInteractable(wd.group, {
      kind: 'wardrobe',
      id: 'wardrobe_secret_room',
      label: 'Esconderse en el armario',
      sublabel: 'Armario de la Sala Secreta',
    });
    this.scene.add(wd.group);

    // --- GRAND WALKABLE STAIRCASE TO SECOND FLOOR ---
    const steps = 22;
    const totalRun = STAIR_BOUNDS.bottomZ - STAIR_BOUNDS.topZ; // 10.8m
    const stepD = totalRun / steps;
    const stepH = SECOND_FLOOR_Y / steps;

    for (let i = 0; i < steps; i++) {
      const sy = (i + 0.5) * stepH;
      const sz = STAIR_BOUNDS.bottomZ - (i + 0.5) * stepD;
      const tread = new THREE.Mesh(new THREE.BoxGeometry(CELL_SIZE, stepH, stepD + 0.04), woodMat);
      tread.position.set(0, sy, sz);
      tread.receiveShadow = true;
      this.scene.add(tread);

      const stairCarpet = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.03, stepD + 0.04), carpetMat);
      stairCarpet.position.set(0, (i + 1) * stepH + 0.015, sz);
      this.scene.add(stairCarpet);
    }

    // Stairwell enclosure walls, ceiling & brass handrails
    const midZ = (STAIR_BOUNDS.bottomZ + STAIR_BOUNDS.topZ) * 0.5;
    const slopeLen = Math.hypot(totalRun, SECOND_FLOOR_Y);
    const slopeAngle = Math.atan2(SECOND_FLOOR_Y, totalRun);
    [-1, 1].forEach((side) => {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.4, SECOND_FLOOR_Y + F2_WALL_HEIGHT + 0.5, totalRun + 0.6), wallMat);
      wall.position.set(side * (CELL_SIZE / 2 + 0.2), (SECOND_FLOOR_Y + F2_WALL_HEIGHT) / 2, midZ);
      this.scene.add(wall);

      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, slopeLen, 8), brassMat);
      rail.position.set(side * 1.55, SECOND_FLOOR_Y / 2 + 1.0, midZ);
      rail.rotation.x = Math.PI / 2 - slopeAngle;
      this.scene.add(rail);
    });

    const stairRoof = new THREE.Mesh(new THREE.PlaneGeometry(CELL_SIZE + 0.8, totalRun + 1.0), stoneFloorMat);
    stairRoof.rotation.x = Math.PI / 2;
    stairRoof.position.set(0, SECOND_FLOOR_Y + F2_WALL_HEIGHT, midZ);
    this.scene.add(stairRoof);

    // Warm stair lantern glow at mid-climb so the ascent feels grand and inviting
    const stairLight = new THREE.PointLight(0xffb45c, 11.5, 16, 1.5);
    stairLight.position.set(0, SECOND_FLOOR_Y * 0.5 + 2.8, midZ);
    this.scene.add(stairLight);
  }

  /** Build the entire Second Floor (y = SECOND_FLOOR_Y): Cámaras, Galería, Almacén, Pasillo, Residencias & Armarios. */
  private buildSecondFloor(): void {
    this.f2Grid = parseF2Map();
    this.f2Explored = new Array(F2_COLS * F2_ROWS).fill(false);

    const floorY = SECOND_FLOOR_Y;
    const marbleMat = new THREE.MeshLambertMaterial({
      map: this.textures.marble.map,
    });
    const woodFloorMat = new THREE.MeshLambertMaterial({
      map: this.textures.parquet.map,
    });
    const stoneFloorMat = new THREE.MeshLambertMaterial({
      map: this.textures.stone.map,
    });
    const wallMat = new THREE.MeshLambertMaterial({
      map: this.textures.wallpaper.map,
    });
    const ceilMat = new THREE.MeshLambertMaterial({
      map: this.textures.ceiling.map,
    });
    const carpetMat = new THREE.MeshLambertMaterial({
      map: this.textures.carpet.map,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });

    const floorGeo = new THREE.PlaneGeometry(CELL_SIZE, CELL_SIZE);
    const wallGeo = new THREE.BoxGeometry(CELL_SIZE, F2_WALL_HEIGHT, CELL_SIZE);

    for (let f2z = 0; f2z < F2_ROWS; f2z++) {
      const worldCz = F2_OFFSET_CZ + f2z;
      for (let cx = 0; cx < F2_COLS; cx++) {
        const cell = this.f2Grid[f2z][cx];
        const pos = cellToWorld(cx, worldCz);

        if (cell.type === 'wall') {
          const wall = new THREE.Mesh(wallGeo, wallMat);
          wall.position.set(pos.x, floorY + F2_WALL_HEIGHT / 2, pos.z);
          this.scene.add(wall);
          continue;
        }

        const fMat =
          cell.surface === 'marble'
            ? marbleMat
            : cell.surface === 'stone'
              ? stoneFloorMat
              : woodFloorMat;
        const floor = new THREE.Mesh(floorGeo, fMat);
        floor.rotation.x = -Math.PI / 2;
        floor.position.set(pos.x, floorY, pos.z);
        floor.receiveShadow = true;
        this.scene.add(floor);

        if (cell.surface === 'carpet') {
          const rug = new THREE.Mesh(new THREE.PlaneGeometry(CELL_SIZE * 0.72, CELL_SIZE * 0.98), carpetMat);
          rug.rotation.x = -Math.PI / 2;
          rug.position.set(pos.x, floorY + 0.016, pos.z);
          this.scene.add(rug);
        }

        const ceil = new THREE.Mesh(floorGeo, ceilMat);
        ceil.rotation.x = Math.PI / 2;
        ceil.position.set(pos.x, floorY + F2_WALL_HEIGHT, pos.z);
        this.scene.add(ceil);

        if (cell.type === 'door') {
          this.createF2Door(cx, worldCz, f2z, `f2_door_${cx}_${f2z}`);
        }
      }
    }

    const addF2Wardrobe = (cx: number, worldCz: number, ox: number, oz: number, rotY: number, id: string, label: string) => {
      const p = cellToWorld(cx, worldCz);
      const wd = createWardrobe(this.textures);
      wd.group.position.set(p.x + ox, floorY, p.z + oz);
      wd.group.rotation.y = rotY;
      const forward = new THREE.Vector3(0, 0, 1).applyAxisAngle(_up, rotY);
      this.wardrobes.push({
        id,
        pos: new THREE.Vector3(p.x + ox, floorY, p.z + oz),
        forward,
        leftDoor: wd.leftDoor,
        rightDoor: wd.rightDoor,
        openAnim: 0,
      });
      this.tagInteractable(wd.group, {
        kind: 'wardrobe',
        id,
        label: 'Esconderse en el armario',
        sublabel: label,
      });
      this.scene.add(wd.group);
      this.f2Obstacles.push({ x: p.x + ox, z: p.z + oz, radius: 0.55 });
    };

    // --- 1. SALA DE CÁMARAS (cx=1..5, cz=-17..-15) ---
    {
      const cPos = cellToWorld(3, -16);
      const consoleBuilt = createCctvConsole(this.textures);
      consoleBuilt.group.position.set(cPos.x, floorY, cPos.z - 2.6);
      this.tagInteractable(consoleBuilt.group, {
        kind: 'cctv_console',
        id: 'cctv_console',
        label: 'Revisar cámaras de seguridad',
        sublabel: '6 monitores activos del hotel y bosque',
      });
      this.scene.add(consoleBuilt.group);
      this.f2Obstacles.push({ x: cPos.x, z: cPos.z - 2.6, radius: 1.3 });

      const r1 = createServerRack();
      r1.position.set(cPos.x - 6.8, floorY, cPos.z - 2.2);
      r1.rotation.y = Math.PI / 2;
      const r2 = createServerRack();
      r2.position.set(cPos.x - 6.8, floorY, cPos.z + 0.6);
      r2.rotation.y = Math.PI / 2;
      this.scene.add(r1, r2);
      this.f2Obstacles.push({ x: cPos.x - 6.8, z: cPos.z - 2.2, radius: 0.7 }, { x: cPos.x - 6.8, z: cPos.z + 0.6, radius: 0.7 });
    }

    // --- 2. GALERÍA SUPERIOR (cx=7..11, cz=-17..-15) ---
    {
      const gPos = cellToWorld(9, -16);
      const ch = createChandelier(this.textures);
      ch.group.position.set(gPos.x, floorY + F2_WALL_HEIGHT, gPos.z);
      ch.light.removeFromParent();
      this.scene.add(ch.group);

      const ped1 = createGalleryPedestal(this.textures, 0);
      ped1.position.set(gPos.x - 3.6, floorY, gPos.z);
      const ped2 = createGalleryPedestal(this.textures, 1);
      ped2.position.set(gPos.x + 3.6, floorY, gPos.z);
      this.scene.add(ped1, ped2);
      this.f2Obstacles.push({ x: gPos.x - 3.6, z: gPos.z, radius: 0.7 }, { x: gPos.x + 3.6, z: gPos.z, radius: 0.7 });

      const bench = createSofa(this.textures);
      bench.position.set(gPos.x, floorY, gPos.z + 1.2);
      this.scene.add(bench);
      this.f2Obstacles.push({ x: gPos.x, z: gPos.z + 1.2, radius: 0.9 });

      // Framed paintings lining the North wall of the Gallery
      const frameMat = new THREE.MeshStandardMaterial({ map: this.textures.brass.map, metalness: 0.88, roughness: 0.28 });
      [-5.2, -1.7, 1.7, 5.2].forEach((ox, idx) => {
        const backing = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.2, 0.1), frameMat);
        backing.position.set(gPos.x + ox, floorY + 2.1, gPos.z - 5.25);
        const canvas = new THREE.Mesh(
          new THREE.PlaneGeometry(1.5, 1.95),
          new THREE.MeshStandardMaterial({ map: this.textures.portraits[idx % this.textures.portraits.length], roughness: 0.45 })
        );
        canvas.position.set(gPos.x + ox, floorY + 2.1, gPos.z - 5.19);
        this.scene.add(backing, canvas);
      });
    }

    // --- 3. ALMACÉN (cx=13..17, cz=-17..-15) ---
    {
      const aPos = cellToWorld(15, -16);

      const s1 = createStorageShelf(this.textures);
      s1.position.set(aPos.x - 4.8, floorY, aPos.z - 3.6);
      const s2 = createStorageShelf(this.textures);
      s2.position.set(aPos.x + 0.5, floorY, aPos.z - 3.6);
      const s3 = createStorageShelf(this.textures);
      s3.position.set(aPos.x + 5.8, floorY, aPos.z - 1.2);
      s3.rotation.y = -Math.PI / 2;
      const s4 = createStorageShelf(this.textures);
      s4.position.set(aPos.x - 5.6, floorY, aPos.z + 1.8);
      s4.rotation.y = Math.PI / 2;
      this.scene.add(s1, s2, s3, s4);
      this.f2Obstacles.push(
        { x: aPos.x - 4.8, z: aPos.z - 3.6, radius: 1.0 },
        { x: aPos.x + 0.5, z: aPos.z - 3.6, radius: 1.0 },
        { x: aPos.x + 5.8, z: aPos.z - 1.2, radius: 1.0 },
        { x: aPos.x - 5.6, z: aPos.z + 1.8, radius: 1.0 }
      );

      const cart = createLuggageCart(this.textures);
      cart.position.set(aPos.x + 2.4, floorY, aPos.z + 1.8);
      this.scene.add(cart);
      this.f2Obstacles.push({ x: aPos.x + 2.4, z: aPos.z + 1.8, radius: 0.7 });

      const bat = createBatteryPickup();
      bat.position.set(aPos.x - 1.2, floorY, aPos.z + 1.2);
      this.tagInteractable(bat, {
        kind: 'battery',
        id: 'bat_f2_storage',
        label: 'Recoger pila de linterna',
        sublabel: 'Almacén (Piso 2)',
      });
      this.scene.add(bat);
    }

    // --- 4. PASILLO SUPERIOR (wardrobes along hallway; lit by f2RoomLights) ---
    {
      addF2Wardrobe(5, -13, 0, 1.15, Math.PI, 'wardrobe_f2_hall_w', 'Armario del Pasillo Oeste');
      addF2Wardrobe(13, -13, 0, 1.15, Math.PI, 'wardrobe_f2_hall_e', 'Armario del Pasillo Este');
    }

    // --- 5. RESIDENCIAS (cx=1..5, cz=-11..-8) ---
    {
      const uPos = cellToWorld(3, -9.5);
      const ch = createChandelier(this.textures);
      ch.group.position.set(uPos.x, floorY + F2_WALL_HEIGHT, uPos.z);
      ch.light.removeFromParent();
      this.scene.add(ch.group);

      const bed1 = createVintageBed(this.textures);
      bed1.position.set(uPos.x - 5.2, floorY, uPos.z - 2.6);
      const bed2 = createVintageBed(this.textures);
      bed2.position.set(uPos.x + 5.0, floorY, uPos.z + 2.4);
      bed2.rotation.y = Math.PI;
      this.scene.add(bed1, bed2);
      this.f2Obstacles.push(
        { x: uPos.x - 5.2, z: uPos.z - 2.6, radius: 1.3 },
        { x: uPos.x + 5.0, z: uPos.z + 2.4, radius: 1.3 }
      );

      const desk = createWritingDesk(this.textures);
      desk.position.set(uPos.x + 4.8, floorY, uPos.z - 3.6);
      this.scene.add(desk);
      this.f2Obstacles.push({ x: uPos.x + 4.8, z: uPos.z - 3.6, radius: 0.8 });

      const sofa = createSofa(this.textures);
      sofa.position.set(uPos.x - 4.8, floorY, uPos.z + 3.2);
      sofa.rotation.y = Math.PI * 0.5;
      this.scene.add(sofa);
      this.f2Obstacles.push({ x: uPos.x - 4.8, z: uPos.z + 3.2, radius: 0.9 });

      const clk = createGrandfatherClock(this.textures);
      clk.group.position.set(uPos.x - 7.8, floorY, uPos.z + 0.2);
      clk.group.rotation.y = Math.PI / 2;
      this.scene.add(clk.group);
      this.pendulums.push(clk.pendulum);

      addF2Wardrobe(1, -11, -0.9, 0.2, Math.PI / 2, 'wardrobe_f2_res_1', 'Armario de Residencia 201');
      addF2Wardrobe(5, -9, 1.0, 0.2, -Math.PI / 2, 'wardrobe_f2_res_2', 'Armario de Residencia 204');
    }

    // --- 6. CUARTO DE ARMARIOS / VESTIDOR (cx=13..17, cz=-11..-8) ---
    {
      const kPos = cellToWorld(15, -9.5);
      const ch = createChandelier(this.textures);
      ch.group.position.set(kPos.x, floorY + F2_WALL_HEIGHT, kPos.z);
      ch.light.removeFromParent();
      this.scene.add(ch.group);

      addF2Wardrobe(13, -10, -0.9, 0, Math.PI / 2, 'wardrobe_f2_closet_1', 'Armario Imperial I');
      addF2Wardrobe(13, -8, -0.9, 0, Math.PI / 2, 'wardrobe_f2_closet_2', 'Armario Imperial II');
      addF2Wardrobe(17, -10, 0.9, 0, -Math.PI / 2, 'wardrobe_f2_closet_3', 'Armario Imperial III');
      addF2Wardrobe(17, -8, 0.9, 0, -Math.PI / 2, 'wardrobe_f2_closet_4', 'Armario Imperial IV');
      addF2Wardrobe(15, -8, 0, 1.0, Math.PI, 'wardrobe_f2_closet_5', 'Armario Central');

      const mirror = createStandingMirror(this.textures);
      mirror.position.set(kPos.x, floorY, kPos.z);
      this.scene.add(mirror);
      this.f2Obstacles.push({ x: kPos.x, z: kPos.z, radius: 0.45 });

      const plant = createPottedPlant(this.textures);
      plant.position.set(kPos.x - 3.6, floorY, kPos.z - 4.0);
      this.scene.add(plant);
    }

    // --- FLOOR 2 TASK 1: 7 SHROUDED HUMAN CORPSES + 7 MARBLE TOMBS IN GALERÍA SUPERIOR ---
    this.f2CorpsePickups = [];
    F2_CORPSES.forEach((c, idx) => {
      const p = cellToWorld(c.cx, c.cz);
      const obj = createShroudedCorpse(this.textures);
      obj.position.set(p.x + (c.offsetX ?? 0), floorY, p.z + (c.offsetZ ?? 0));
      obj.rotation.y = c.rotY ?? 0;
      this.tagInteractable(obj, {
        kind: 'f2_corpse',
        id: c.id,
        label: `Recoger cadáver (${idx + 1}/7)`,
        sublabel: `${c.landmark} · Llévalo a las tumbas de la Galería`,
      });
      this.scene.add(obj);
      this.f2CorpsePickups.push({ obj, collected: false });
    });

    this.f2Tombs = [];
    F2_TOMBS.forEach((t, idx) => {
      const tomb = createStoneTomb(this.textures);
      tomb.group.position.set(t.x, floorY, t.z);
      tomb.group.rotation.y = t.rotY;
      this.tagInteractable(tomb.group, {
        kind: 'f2_tomb',
        id: t.id,
        label: `Tumba ${idx + 1} (Galería)`,
        sublabel: 'Coloca aquí un cadáver humano',
      });
      this.scene.add(tomb.group);
      this.f2Obstacles.push({ x: t.x, z: t.z, radius: 0.72 });
      this.f2Tombs.push({ obj: tomb.group, filledShroud: tomb.filledShroud, candleMat: tomb.candleMat, filled: false });
    });

    // --- FLOOR 2 TASK 2: 12 POWER BATTERIES + MAIN ELECTRICAL PANEL ---
    this.f2PowerBatteryPickups = [];
    F2_POWER_BATTERIES.forEach((b, idx) => {
      const p = cellToWorld(b.cx, b.cz);
      const obj = createPowerBatteryCell();
      obj.position.set(p.x + (b.offsetX ?? 0), floorY, p.z + (b.offsetZ ?? 0));
      this.tagInteractable(obj, {
        kind: 'f2_power_battery',
        id: b.id,
        label: `Recoger batería eléctrica (${idx + 1}/12)`,
        sublabel: `${b.landmark} · Restaura la luz del Piso 2`,
      });
      this.scene.add(obj);
      this.f2PowerBatteryPickups.push({ obj, collected: false });
    });

    {
      const pp = cellToWorld(F2_POWER_PANEL_POS.cx, F2_POWER_PANEL_POS.cz);
      const panel = createF2PowerPanel(this.textures);
      panel.group.position.set(pp.x + F2_POWER_PANEL_POS.offsetX, floorY, pp.z + F2_POWER_PANEL_POS.offsetZ);
      this.f2PowerPanelLeds = panel.leds;
      this.f2PowerPanelStatusMat = panel.statusMat;
      this.tagInteractable(panel.group, {
        kind: 'f2_power_panel',
        id: 'f2_power_panel',
        label: 'Restaurar electricidad (Piso 2)',
        sublabel: 'Requiere 12 baterías eléctricas',
      });
      this.scene.add(panel.group);
    }

    // --- FLOOR 2 TASK 3: ACCESS CARD (Almacén) + SCANNER beside Residencias door (3, -12) ---
    {
      const ac = cellToWorld(F2_ACCESS_CARD_POS.cx, F2_ACCESS_CARD_POS.cz);
      const card = createAccessCardPickup();
      card.position.set(ac.x + F2_ACCESS_CARD_POS.offsetX, floorY + 0.02, ac.z + F2_ACCESS_CARD_POS.offsetZ);
      this.f2AccessCardObj = card;
      this.tagInteractable(card, {
        kind: 'f2_access_card',
        id: 'f2_access_card',
        label: 'Recoger tarjeta de acceso',
        sublabel: 'Desbloquea el escáner de Residencias',
      });
      this.scene.add(card);

      const sd = cellToWorld(F2_SCANNER_DOOR_CELL.cx, F2_SCANNER_DOOR_CELL.cz);
      const scanner = createCardScanner();
      scanner.group.position.set(sd.x - 1.35, floorY + 1.38, sd.z - 0.55);
      this.f2CardScannerMat = scanner.statusMat;
      this.tagInteractable(scanner.group, {
        kind: 'f2_card_scanner',
        id: 'f2_card_scanner',
        label: 'Escanear tarjeta de acceso',
        sublabel: 'Abre la habitación de Residencias',
      });
      this.scene.add(scanner.group);
    }

    // --- FLOOR 2 TASKS 4 & 5: 4 COLOR PAPERS + COMBO ORDER PAPER ---
    this.f2ColorPaperPickups = [];
    F2_COLOR_PAPERS.forEach((cp) => {
      const p = cellToWorld(cp.cx, cp.cz);
      const meta = F2_COLOR_META[cp.colorId];
      const obj = createColorPaperPickup(meta.hex);
      obj.position.set(p.x + cp.offsetX, floorY + 0.02, p.z + cp.offsetZ);
      this.tagInteractable(obj, {
        kind: 'f2_color_paper',
        id: cp.id,
        label: `Papel de color ${meta.name}`,
        sublabel: `${cp.location} · Dígito del ascensor`,
      });
      this.scene.add(obj);
      this.f2ColorPaperPickups.push({ id: cp.id, colorId: cp.colorId, obj, collected: false });
    });

    {
      const cm = cellToWorld(F2_COMBO_PAPER_POS.cx, F2_COMBO_PAPER_POS.cz);
      const comboPaper = createColorPaperPickup('#f6cf78');
      comboPaper.position.set(cm.x + F2_COMBO_PAPER_POS.offsetX, floorY + 0.02, cm.z + F2_COMBO_PAPER_POS.offsetZ);
      this.f2ComboPaperObj = comboPaper;
      this.tagInteractable(comboPaper, {
        kind: 'f2_combo_paper',
        id: 'paper_combo',
        label: 'Combinación de colores',
        sublabel: 'Galería Superior · Orden del código del ascensor',
      });
      this.scene.add(comboPaper);
    }

    // --- FLOOR 2 ELEVATOR (West wall of Pasillo Superior facing East) ---
    {
      const ep = cellToWorld(F2_ELEVATOR_CELL.cx, F2_ELEVATOR_CELL.cz);
      const elev = createArtDecoElevator(this.textures);
      elev.group.position.set(ep.x - 1.55, floorY, ep.z);
      elev.group.rotation.y = Math.PI / 2;
      this.f2ElevatorLeftDoor = elev.leftDoor;
      this.f2ElevatorRightDoor = elev.rightDoor;
      this.f2ElevatorLampMat = elev.lampMat;
      this.f2ElevatorKeypadMat = elev.keypadMat;
      this.scene.add(elev.group);

      // Dedicated interactable trigger zones for doors & keypad
      const keypadHit = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.65, 0.35),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      keypadHit.position.set(ep.x - 1.25, floorY + 1.38, ep.z - 1.5);
      this.tagInteractable(keypadHit, {
        kind: 'f2_elevator_keypad',
        id: 'f2_elevator_keypad',
        label: 'Teclado del Ascensor',
        sublabel: 'Introduce el código de 4 dígitos',
      });
      this.scene.add(keypadHit);

      const doorHit = new THREE.Mesh(
        new THREE.BoxGeometry(0.6, 2.8, 2.1),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      doorHit.position.set(ep.x - 1.15, floorY + 1.4, ep.z);
      this.tagInteractable(doorHit, {
        kind: 'f2_elevator_door',
        id: 'f2_elevator_door',
        label: 'Subir al ascensor (Siguiente capítulo)',
        sublabel: 'Completa las tareas e introduce el código',
      });
      this.scene.add(doorHit);
    }

    // Track Floor 2 room ceiling lights so restoring electricity visibly lights up the whole floor!
    this.f2RoomLights = [];
    [
      { cx: 3, cz: -16, full: 13.5 },
      { cx: 9, cz: -16, full: 16.5 },
      { cx: 15, cz: -16, full: 14.5 },
      { cx: 9, cz: -13, full: 12.0 },
      { cx: 3, cz: -10, full: 13.0 },
      { cx: 15, cz: -10, full: 13.0 },
    ].forEach((rl) => {
      const rp = cellToWorld(rl.cx, rl.cz);
      const light = new THREE.PointLight(0xffe0ad, rl.full * 0.25, 22, 1.4);
      light.position.set(rp.x, floorY + 3.45, rp.z);
      this.scene.add(light);
      this.f2RoomLights.push({ light, fullIntensity: rl.full });
    });

    // --- EYELESS LISTENING MONSTER (Floor 2 ONLY — never sleeps, hunts strictly by sound!) ---
    {
      const rig = createEyelessListenerMonster(this.textures);
      const startWp = cellToWorld(F2_LISTENER_WAYPOINTS[0][0], F2_LISTENER_WAYPOINTS[0][1]);
      rig.group.position.set(startWp.x, floorY, startWp.z);
      this.scene.add(rig.group);
      this.f2ListenerRig = rig;
      this.f2ListenerPos.set(startWp.x, floorY, startWp.z);
      const nextWp = cellToWorld(F2_LISTENER_WAYPOINTS[1][0], F2_LISTENER_WAYPOINTS[1][1]);
      this.f2ListenerTarget.set(nextWp.x, floorY, nextWp.z);
      this.f2ListenerWp = 1;
      this.f2ListenerState = 'patrol';
    }
  }

  private createF2Door(cx: number, worldCz: number, f2z: number, id: string): void {
    const pos = cellToWorld(cx, worldCz);
    const pivot = new THREE.Object3D();
    pivot.position.set(pos.x - CELL_SIZE / 2 + 0.1, SECOND_FLOOR_Y, pos.z);

    const woodMat = new THREE.MeshStandardMaterial({
      map: this.textures.wood.map,
      normalMap: this.textures.wood.normalMap,
      roughness: 0.62,
    });
    const brassMat = new THREE.MeshStandardMaterial({ map: this.textures.brass.map, metalness: 0.9, roughness: 0.25 });
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(CELL_SIZE - 0.15, F2_WALL_HEIGHT - 0.2, 0.22), woodMat);
    leaf.position.set((CELL_SIZE - 0.15) / 2, (F2_WALL_HEIGHT - 0.2) / 2, 0);
    const knob1 = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), brassMat);
    knob1.position.set(CELL_SIZE - 0.55, 1.05, 0.16);
    const knob2 = knob1.clone();
    knob2.position.z = -0.16;
    const doorLeaf = new THREE.Group();
    doorLeaf.add(leaf, knob1, knob2);
    pivot.add(doorLeaf);
    this.tagInteractable(doorLeaf, { kind: 'door', id, label: 'Abrir / cerrar puerta' });

    this.scene.add(pivot);
    this.doors.push({
      cx,
      cz: worldCz,
      kind: 'door',
      id,
      pivot,
      isOpen: false,
      progress: 0,
      baseX: pivot.position.x,
      baseZ: pivot.position.z,
      axis: 'x',
      lockedByCard: cx === F2_SCANNER_DOOR_CELL.cx && worldCz === F2_SCANNER_DOOR_CELL.cz,
    });
    void f2z;
  }

  private buildSconces(): void {
    const brassMat = new THREE.MeshStandardMaterial({ map: this.textures.brass.map, metalness: 0.9, roughness: 0.3 });
    SCONCE_PLACEMENTS.forEach((sp, i) => {
      const pos = cellToWorld(sp.cx, sp.cz);
      let ox = 0;
      let oz = 0;
      const off = CELL_SIZE / 2 - 0.18;
      if (sp.side === 'N') oz = -off;
      if (sp.side === 'S') oz = off;
      if (sp.side === 'W') ox = -off;
      if (sp.side === 'E') ox = off;

      const sGroup = new THREE.Group();
      sGroup.position.set(pos.x + ox, 2.38, pos.z + oz);

      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.32, 0.12), brassMat);
      sGroup.add(plate);

      const bulbMat = new THREE.MeshStandardMaterial({
        color: sp.color,
        emissive: sp.color,
        emissiveIntensity: 2.3,
        roughness: 0.18,
      });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), bulbMat);
      bulb.position.y = 0.08;
      sGroup.add(bulb);

      // Keep real PointLights on every 4th sconce for crisp atmosphere with minimal GPU shader cost
      if (i % 4 === 0) {
        const light = new THREE.PointLight(sp.color, sp.intensity * 3.8, 16.0, 1.65);
        light.position.y = 0.1;
        sGroup.add(light);

        this.flickerLights.push({
          light,
          baseIntensity: sp.intensity * 3.8,
          speed: 1.8 + (i % 5) * 0.9,
          offset: i * 1.7,
          mat: bulbMat,
        });
      }

      this.scene.add(sGroup);
    });
  }

  private buildPortraits(): void {
    const frameMat = new THREE.MeshStandardMaterial({ map: this.textures.brass.map, metalness: 0.85, roughness: 0.35 });
    PORTRAIT_PLACEMENTS.forEach((pp) => {
      const pos = cellToWorld(pp.cx, pp.cz);
      const group = new THREE.Group();
      const off = CELL_SIZE / 2 - 0.08;
      let ox = 0;
      let oz = 0;
      let ry = 0;
      if (pp.wallSide === 'N') {
        oz = -off;
        ry = 0;
      } else if (pp.wallSide === 'S') {
        oz = off;
        ry = Math.PI;
      } else if (pp.wallSide === 'W') {
        ox = -off;
        ry = Math.PI / 2;
      } else {
        ox = off;
        ry = -Math.PI / 2;
      }
      group.position.set(pos.x + ox, 2.0, pos.z + oz);
      group.rotation.y = ry;

      const backing = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.98, 0.08), frameMat);
      const painting = new THREE.Mesh(
        new THREE.PlaneGeometry(1.18, 1.78),
        new THREE.MeshStandardMaterial({ map: this.textures.portraits[pp.index % this.textures.portraits.length], roughness: 0.48 })
      );
      painting.position.z = 0.05;
      group.add(backing, painting);
      this.scene.add(group);
    });
  }

  private buildProps(): void {
    HOTEL_PROPS.forEach((prop) => {
      const p = cellToWorld(prop.cx, prop.cz);
      const px = p.x + (prop.offsetX ?? 0);
      const pz = p.z + (prop.offsetZ ?? 0);

      if (prop.kind === 'chandelier') {
        const ch = createChandelier(this.textures);
        ch.group.position.set(px, WALL_HEIGHT, pz);
        ch.light.removeFromParent();
        this.scene.add(ch.group);
      } else if (prop.kind === 'reception') {
        const desk = createReceptionDesk(this.textures);
        desk.position.set(px, 0, pz);
        desk.rotation.y = prop.rotY ?? 0;
        this.scene.add(desk);
        this.obstacles.push({ x: px, z: pz, radius: 1.2 });
      } else if (prop.kind === 'safe') {
        const safe = createBrassSafe(this.textures);
        safe.position.set(px, 0, pz);
        safe.rotation.y = prop.rotY ?? 0;
        this.tagInteractable(safe, {
          kind: 'puzzle',
          id: prop.puzzleId!,
          label: prop.label ?? 'Caja fuerte',
          sublabel: 'Requiere combinación de 4 cifras',
        });
        this.scene.add(safe);
        this.obstacles.push({ x: px, z: pz, radius: 0.55 });
      } else if (prop.kind === 'clock') {
        const clk = createGrandfatherClock(this.textures);
        clk.group.position.set(px, 0, pz);
        clk.group.rotation.y = prop.rotY ?? 0;
        this.scene.add(clk.group);
        this.pendulums.push(clk.pendulum);
        this.obstacles.push({ x: px, z: pz, radius: 0.45 });
      } else if (prop.kind === 'table') {
        const tbl = createDiningTable(this.textures);
        tbl.position.set(px, 0, pz);
        this.scene.add(tbl);
        this.obstacles.push({ x: px, z: pz, radius: 1.15 });
      } else if (prop.kind === 'bookcase') {
        const bc = createBookcase(this.textures);
        bc.position.set(px, 0, pz);
        bc.rotation.y = prop.rotY ?? 0;
        this.scene.add(bc);
        this.obstacles.push({ x: px, z: pz, radius: 0.7 });
      } else if (prop.kind === 'tome_pedestal') {
        const ped = createTomePedestal(this.textures);
        ped.position.set(px, 0, pz);
        this.tagInteractable(ped, {
          kind: 'puzzle',
          id: prop.puzzleId!,
          label: prop.label ?? 'Vitrina sellada',
          sublabel: 'Ordena los cuatro sellos del Arquitecto',
        });
        this.scene.add(ped);
        this.obstacles.push({ x: px, z: pz, radius: 0.6 });
      } else if (prop.kind === 'breaker_panel') {
        const bp = createBreakerPanel(this.textures);
        bp.group.position.set(px, 0, pz);
        bp.group.rotation.y = prop.rotY ?? 0;
        this.breakerStatusMat = bp.statusMat;
        this.tagInteractable(bp.group, {
          kind: 'puzzle',
          id: prop.puzzleId!,
          label: prop.label ?? 'Tablero eléctrico',
          sublabel: 'Ajusta el circuito para abrir la reja',
        });
        this.scene.add(bp.group);
      } else if (prop.kind === 'valve_altar') {
        const va = createValveAltar(this.textures);
        va.group.position.set(px, 0, pz);
        this.valveCoreMesh = va.core;
        this.flickerLights.push({ light: va.light, baseIntensity: 8.5, speed: 3.1, offset: 0.7 });
        this.tagInteractable(va.group, {
          kind: 'puzzle',
          id: prop.puzzleId!,
          label: prop.label ?? 'Relicario de Vapor',
          sublabel: 'Equilibra las tres válvulas de presión',
        });
        this.scene.add(va.group);
        this.obstacles.push({ x: px, z: pz, radius: 0.92 });
      } else if (prop.kind === 'wardrobe') {
        const wd = createWardrobe(this.textures);
        wd.group.position.set(px, 0, pz);
        wd.group.rotation.y = prop.rotY ?? 0;
        const forward = new THREE.Vector3(0, 0, 1).applyAxisAngle(_up, prop.rotY ?? 0);
        this.wardrobes.push({
          id: prop.id ?? `wd_${px}`,
          pos: new THREE.Vector3(px, 0, pz),
          forward,
          leftDoor: wd.leftDoor,
          rightDoor: wd.rightDoor,
          openAnim: 0,
        });
        this.tagInteractable(wd.group, {
          kind: 'wardrobe',
          id: prop.id ?? `wd_${px}`,
          label: 'Esconderse en el armario',
          sublabel: prop.label,
        });
        this.scene.add(wd.group);
        this.obstacles.push({ x: px, z: pz, radius: 0.55 });
      } else if (prop.kind === 'battery') {
        const bat = createBatteryPickup();
        bat.position.set(px, 0, pz);
        this.tagInteractable(bat, {
          kind: 'battery',
          id: prop.id ?? `bat_${px}`,
          label: 'Recoger pila de linterna',
          sublabel: '+45% de carga',
        });
        this.scene.add(bat);
      } else if (prop.kind === 'sofa') {
        const s = createSofa(this.textures);
        s.position.set(px, 0, pz);
        s.rotation.y = prop.rotY ?? 0;
        this.scene.add(s);
        this.obstacles.push({ x: px, z: pz, radius: 0.85 });
      } else if (prop.kind === 'luggage') {
        const l = createLuggageCart(this.textures);
        l.position.set(px, 0, pz);
        l.rotation.y = prop.rotY ?? 0;
        this.scene.add(l);
        this.obstacles.push({ x: px, z: pz, radius: 0.65 });
      } else if (prop.kind === 'plant') {
        const pl = createPottedPlant(this.textures);
        pl.position.set(px, 0, pz);
        this.scene.add(pl);
        this.obstacles.push({ x: px, z: pz, radius: 0.42 });
      } else if (prop.kind === 'pipe_pillar') {
        const pp = createPipePillar();
        pp.position.set(px, 0, pz);
        this.scene.add(pp);
        this.obstacles.push({ x: px, z: pz, radius: 0.42 });
      }
    });
  }

  private buildLoreNotes(): void {
    LORE_NOTES.forEach((note) => {
      const p = cellToWorld(note.cellX, note.cellZ);
      const mesh = createNoteMesh();
      mesh.position.set(p.x + (note.offsetX ?? 0), (note.y ?? 0) + 0.02, p.z + (note.offsetZ ?? 0));
      mesh.rotation.y = (note.cellX * 1.1 + note.cellZ) % Math.PI;
      this.tagInteractable(mesh, {
        kind: 'note',
        id: note.id,
        label: `Leer: ${note.title}`,
        sublabel: note.location,
      });
      this.scene.add(mesh);
    });
  }

  private buildParticles(): void {
    // Floating hotel dust motes catching flashlight & chandelier beams
    const dustCount = this.isSoftwareGl ? 180 : 480;
    const dustPos = new Float32Array(dustCount * 3);
    const span = MAP_COLS * CELL_SIZE * 0.85;
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * span;
      dustPos[i * 3 + 1] = 0.25 + Math.random() * (WALL_HEIGHT - 0.5);
      dustPos[i * 3 + 2] = (Math.random() - 0.5) * span;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    this.dustPoints = new THREE.Points(
      dustGeo,
      new THREE.PointsMaterial({
        map: this.textures.dustSprite,
        color: 0xffd7b0,
        size: 0.14,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    this.scene.add(this.dustPoints);

    // Rising crimson embers inside the Boiler / Red Wing
    const emberCount = this.isSoftwareGl ? 60 : 160;
    const emberPos = new Float32Array(emberCount * 3);
    const boilerCenter = cellToWorld(3, 2);
    for (let i = 0; i < emberCount; i++) {
      emberPos[i * 3] = boilerCenter.x + (Math.random() - 0.5) * 16;
      emberPos[i * 3 + 1] = Math.random() * WALL_HEIGHT;
      emberPos[i * 3 + 2] = boilerCenter.z + (Math.random() - 0.5) * 11;
    }
    const emberGeo = new THREE.BufferGeometry();
    emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
    this.redParticles = new THREE.Points(
      emberGeo,
      new THREE.PointsMaterial({
        map: this.textures.dustSprite,
        color: 0xff1c32,
        size: 0.22,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    this.scene.add(this.redParticles);
  }

  private spawnMonsters(): void {
    // Hotel Carmesí 2: return alone without any monsters roaming the forest or hotel!
    this.monsters = [];
  }

  private tagInteractable(obj: THREE.Object3D, meta: InteractableMeta): void {
    obj.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.userData.interactable = meta;
        child.userData.rootObj = obj;
      }
    });
    obj.userData.interactable = meta;
    obj.userData.rootObj = obj;
    this.interactables.push(obj);
  }

  private resetPlayerToSpawn(): void {
    // Spawn directly next to the bridge lever overlooking the collapsed chasm & moonlit forest!
    this.playerBaseY = 0;
    this.playerPos.set(FOREST_PLAYER_SPAWN.x, this.eyeHeight, FOREST_PLAYER_SPAWN.z);
    this.playerVel.set(0, 0, 0);
    this.playerYaw = FOREST_PLAYER_SPAWN.yaw;
    this.playerPitch = 0.04;
    this.cameraRoll = 0;
    this.flashlightYaw = FOREST_PLAYER_SPAWN.yaw;
    this.flashlightPitch = 0.04;
    this.markExplored();
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('pointerdown', this.handleFirstGesture);
    window.addEventListener('keydown', this.handleFirstGesture);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
    document.addEventListener('pointerlockerror', this.handlePointerLockError);
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
  }

  private handleFirstGesture = (): void => {
    this.audio.unlock();
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
  };

  private handleResize = (): void => {
    if (this.disposed) return;
    const width = this.mount.clientWidth || window.innerWidth;
    const height = this.mount.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.composer?.setSize(width, height);
    if (this.bloomPass) {
      this.bloomPass.setSize(width, height);
    }
  };

  private handlePointerLockChange = (): void => {
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    this.emitHud();
  };

  private handlePointerLockError = (): void => {
    this.pointerLockDisabled = true;
    this.pointerLocked = false;
  };

  private safeRequestPointerLock(): void {
    if (this.pointerLockDisabled || this.disposed) return;
    const el = this.renderer?.domElement;
    if (!el || typeof el.requestPointerLock !== 'function') {
      this.pointerLockDisabled = true;
      return;
    }
    if (document.pointerLockElement === el) return;
    try {
      const result = el.requestPointerLock() as unknown as Promise<void> | undefined;
      if (result && typeof result.catch === 'function') {
        result.catch(() => {
          this.pointerLockDisabled = true;
        });
      }
    } catch {
      this.pointerLockDisabled = true;
    }
  }

  private safeExitPointerLock(): void {
    try {
      if (document.pointerLockElement) {
        document.exitPointerLock?.();
      }
    } catch {
      // Ignore exit errors inside restricted iframes
    }
  }

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.phase !== 'playing') return;
    this.audio.unlock();
    if (e.pointerType === 'touch') return;
    if (!this.pointerLocked) {
      this.isDraggingLook = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.safeRequestPointerLock();
    } else if (e.button === 0 && this.currentPrompt) {
      this.triggerInteraction();
    }
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (this.phase !== 'playing' || this.hidingWardrobe || e.pointerType === 'touch') return;
    const sens = 0.0022 * this.settings.sensitivity;
    if (this.pointerLocked) {
      // Guard against browser pointer-lock focus spikes when locking inside an iframe
      const mx = THREE.MathUtils.clamp(e.movementX, -140, 140);
      const my = THREE.MathUtils.clamp(e.movementY, -140, 140);
      this.playerYaw -= mx * sens;
      this.playerPitch = THREE.MathUtils.clamp(this.playerPitch - my * sens, -1.25, 1.25);
    } else if (this.isDraggingLook) {
      const dx = THREE.MathUtils.clamp(e.clientX - this.lastPointerX, -140, 140);
      const dy = THREE.MathUtils.clamp(e.clientY - this.lastPointerY, -140, 140);
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.playerYaw -= dx * sens * 1.45;
      this.playerPitch = THREE.MathUtils.clamp(this.playerPitch - dy * sens * 1.45, -1.25, 1.25);
    }
  };

  private handlePointerUp = (): void => {
    this.isDraggingLook = false;
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    this.keysDown.add(e.code);

    if (e.code === 'Escape') {
      if (this.phase === 'note' || this.phase === 'puzzle' || this.phase === 'cctv' || this.phase === 'elevator_keypad') {
        this.closeOverlay();
      } else if (this.phase === 'playing') {
        this.pauseGame();
      } else if (this.phase === 'paused') {
        this.resumeGame();
      }
      return;
    }

    if (this.phase !== 'playing') return;

    if (e.code === 'KeyF') {
      if (this.battery > 0) {
        this.flashlightOn = !this.flashlightOn;
        this.audio.playClick(this.flashlightOn ? 920 : 620);
        this.emitHud();
      }
    } else if (e.code === 'KeyC' || e.code === 'ControlLeft') {
      this.crouching = !this.crouching;
      this.emitHud();
    } else if (e.code === 'KeyE') {
      if (this.hidingWardrobe) {
        this.exitWardrobe();
      } else if (this.currentPrompt) {
        this.triggerInteraction();
      }
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keysDown.delete(e.code);
  };

  // --- Public UI Controls ---

  public startGame(): void {
    this.audio.unlock();
    this.phase = 'playing';
    this.setStatus('Recoge 12 tablas y 2 sogas en el bosque para construir el puente y regresar al hotel.');
    this.safeRequestPointerLock();
    this.emitHud();
  }

  public restartGame(enterPlay = true): void {
    this.keys.clear();
    this.notesFound.clear();
    this.passagesFound.clear();
    this.puzzlesSolved.clear();
    this.f2RoomsVisited.clear();
    this.activeNote = null;
    this.activePuzzle = null;
    this.activeCameraIndex = 0;
    this.gateUnlocked = false;
    this.puzzleCodes = generateRandomPuzzleCodes();
    this.exitOpenProgress = 1;
    this.exitDoorsOpen = true;
    this.escapeActive = false;
    this.bridgeCollapsed = true;
    this.bridgeBuilt = false;
    this.bridgeBuildTimer = 0;
    this.planksCollected = 0;
    this.ropesCollected = 0;
    this.returnedToHotel = false;
    this.secretRoomFound = false;
    this.finaleCutsceneTimer = 0;
    this.collapseTimer = 0;
    this.monsterFallY = 0;
    this.monsterFallVel = 0;
    this.elapsedSeconds = 0;
    this.battery = 100;
    this.flashlightOn = true;
    this.stamina = 100;
    this.health = 100;
    this.crouching = false;
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    this.touchSprint = false;
    this.hidingWardrobe = null;
    this.oxygen = 20.0;
    this.gaspTimer = 0;
    this.caughtReason = null;
    this.jumpscareTimer = 0;
    this.jumpscareMonster = null;
    this.jumpscareLight.intensity = 0;
    this.jumpscareRimLight.intensity = 0;
    this.camera.fov = 68;
    this.camera.updateProjectionMatrix();
    this.fearLevel = 0;
    this.damageFlash = 0;
    this.explored.fill(false);
    this.f2Explored.fill(false);

    // Reset doors & secret passages
    this.doors.forEach((d) => {
      d.isOpen = false;
      d.progress = 0;
      const baseY = d.pivot.userData.baseY ?? 0;
      d.pivot.position.set(d.baseX, baseY, d.baseZ);
      d.pivot.rotation.set(0, 0, 0);
    });

    // Keep main exit double doors wide open so players can enter once bridge is rebuilt
    this.exitLockMats.forEach((m) => (m.emissiveIntensity = 0.25));
    if (this.exitLeftDoor && this.exitRightDoor) {
      this.exitLeftDoor.rotation.y = 1.48;
      this.exitRightDoor.rotation.y = -1.48;
    }

    // Reset exterior bridge to collapsed state awaiting 12 planks + 2 ropes
    this.bridgeSegments.forEach((seg) => {
      seg.group.position.set(this.bridgeX, seg.baseY - 12, seg.baseZ);
      seg.group.rotation.set(0, 0, 0);
      seg.group.visible = false;
    });
    if (this.bridgeChainsGroup) {
      this.bridgeChainsGroup.position.set(0, 0, 0);
      this.bridgeChainsGroup.rotation.set(0, 0, 0);
      this.bridgeChainsGroup.visible = false;
    }
    if (this.bridgeLeverHandle) {
      this.bridgeLeverHandle.rotation.x = 0.92;
    }
    if (this.bridgeLeverLampMat) {
      this.bridgeLeverLampMat.emissive.setHex(0xff3b2f);
    }
    if (this.buildSpotMat) {
      this.buildSpotMat.color.setHex(0xf4b85e);
      this.buildSpotMat.emissive.setHex(0xe69535);
      this.buildSpotMat.emissiveIntensity = 2.6;
    }
    if (this.bridgeExitBarrier) {
      this.bridgeExitBarrier.visible = false;
    }
    if (this.breakerStatusMat) {
      this.breakerStatusMat.color.setHex(0xff2222);
      this.breakerStatusMat.emissive.setHex(0xff1624);
    }

    // Restore all forest planks & ropes and keep them interactable
    this.plankPickups.forEach((p) => {
      p.collected = false;
      p.obj.visible = true;
      if (!this.interactables.includes(p.obj)) {
        this.interactables.push(p.obj);
      }
    });
    this.ropePickups.forEach((r) => {
      r.collected = false;
      r.obj.visible = true;
      if (!this.interactables.includes(r.obj)) {
        this.interactables.push(r.obj);
      }
    });

    // Reset all Floor 2 tasks & eyeless listener monster
    this.f2CorpsesCarried = 0;
    this.f2CorpsesPlaced = 0;
    this.f2BatteriesCollected = 0;
    this.f2PowerRestored = false;
    this.f2HasAccessCard = false;
    this.f2CardScanned = false;
    this.f2PapersFound.clear();
    this.f2ActivePaper = null;
    this.f2ElevatorUnlocked = false;
    this.f2ElevatorOpenProgress = 0;
    this.f2ElevatorEndingTimer = 0;
    this.f2NoiseLevel = 0;
    this.f2CorpsePickups.forEach((c) => {
      c.collected = false;
      c.obj.visible = true;
      if (!this.interactables.includes(c.obj)) this.interactables.push(c.obj);
    });
    this.f2Tombs.forEach((t) => {
      t.filled = false;
      t.filledShroud.visible = false;
      t.candleMat.emissiveIntensity = 0.35;
    });
    this.f2PowerBatteryPickups.forEach((b) => {
      b.collected = false;
      b.obj.visible = true;
      if (!this.interactables.includes(b.obj)) this.interactables.push(b.obj);
    });
    this.f2PowerPanelLeds.forEach((m) => {
      m.emissiveIntensity = 0;
      m.color.setHex(0x263238);
    });
    if (this.f2PowerPanelStatusMat) {
      this.f2PowerPanelStatusMat.color.setHex(0xff3b30);
      this.f2PowerPanelStatusMat.emissive.setHex(0xff2a20);
    }
    if (this.f2AccessCardObj) {
      this.f2AccessCardObj.visible = true;
      if (!this.interactables.includes(this.f2AccessCardObj)) this.interactables.push(this.f2AccessCardObj);
    }
    if (this.f2CardScannerMat) {
      this.f2CardScannerMat.color.setHex(0xff3b30);
      this.f2CardScannerMat.emissive.setHex(0xff2222);
    }
    this.f2ColorPaperPickups.forEach((cp) => {
      cp.collected = false;
      cp.obj.visible = true;
      if (!this.interactables.includes(cp.obj)) this.interactables.push(cp.obj);
    });
    if (this.f2ComboPaperObj) {
      this.f2ComboPaperObj.visible = true;
      if (!this.interactables.includes(this.f2ComboPaperObj)) this.interactables.push(this.f2ComboPaperObj);
    }
    if (this.f2ElevatorLeftDoor && this.f2ElevatorRightDoor) {
      this.f2ElevatorLeftDoor.position.x = -0.52;
      this.f2ElevatorRightDoor.position.x = 0.52;
    }
    if (this.f2ElevatorLampMat) {
      this.f2ElevatorLampMat.color.setHex(0xff5a52);
      this.f2ElevatorLampMat.emissive.setHex(0xff3b30);
    }
    if (this.f2ElevatorKeypadMat) {
      this.f2ElevatorKeypadMat.emissive.setHex(0xff3b30);
    }
    this.f2RoomLights.forEach((rl) => {
      rl.light.intensity = rl.fullIntensity * 0.25;
    });
    if (this.f2ListenerRig) {
      const startWp = cellToWorld(F2_LISTENER_WAYPOINTS[0][0], F2_LISTENER_WAYPOINTS[0][1]);
      const nextWp = cellToWorld(F2_LISTENER_WAYPOINTS[1][0], F2_LISTENER_WAYPOINTS[1][1]);
      this.f2ListenerPos.set(startWp.x, SECOND_FLOOR_Y, startWp.z);
      this.f2ListenerTarget.set(nextWp.x, SECOND_FLOOR_Y, nextWp.z);
      this.f2ListenerRig.group.position.copy(this.f2ListenerPos);
      this.f2ListenerRig.group.rotation.set(0, 0, 0);
      this.f2ListenerRig.pelvis.position.y = 1.06;
      this.f2ListenerRig.pelvis.rotation.set(0, 0, 0);
      this.f2ListenerRig.torso.rotation.set(0, 0, 0);
      this.f2ListenerRig.neck.rotation.set(0, 0, 0);
      this.f2ListenerRig.head.rotation.set(0, 0, 0);
      this.f2ListenerRig.jaw.position.y = -0.01;
      this.f2ListenerRig.jaw.rotation.set(0, 0, 0);
      this.f2ListenerRig.leftEar.scale.setScalar(1);
      this.f2ListenerRig.rightEar.scale.setScalar(1);
      this.f2ListenerRig.earRings.forEach((er) => {
        er.mat.opacity = 0;
        er.mesh.scale.setScalar(1);
      });
      this.f2ListenerWp = 1;
      this.f2ListenerState = 'patrol';
      this.f2ListenerAlertTimer = 0;
      this.f2ListenerAttackCooldown = 0;
      this.f2ListenerJumpscareTimer = 0;
    }

    // Show hidden batteries/notes again
    this.interactables.forEach((obj) => {
      obj.visible = true;
    });

    this.resetPlayerToSpawn();
    if (enterPlay) {
      this.phase = 'playing';
      this.setStatus('Recoge 12 tablas y 2 sogas en el bosque para construir el puente y regresar al hotel.');
      this.safeRequestPointerLock();
    } else {
      this.phase = 'title';
      this.safeExitPointerLock();
      this.setStatus('');
    }
    this.emitHud();
  }

  public returnToMainMenu(): void {
    this.restartGame(false);
  }

  public pauseGame(): void {
    if (this.phase !== 'playing') return;
    this.phase = 'paused';
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    this.touchSprint = false;
    this.safeExitPointerLock();
    this.emitHud();
  }

  public resumeGame(): void {
    this.phase = 'playing';
    this.safeRequestPointerLock();
    this.emitHud();
  }

  // --- Mobile / Tablet Touch Controls ---

  public setTouchMove(x: number, y: number): void {
    this.touchMoveX = THREE.MathUtils.clamp(x, -1, 1);
    this.touchMoveY = THREE.MathUtils.clamp(y, -1, 1);
  }

  public setTouchSprint(active: boolean): void {
    this.touchSprint = active;
  }

  public addTouchLook(dx: number, dy: number): void {
    if (this.phase !== 'playing' || this.hidingWardrobe) return;
    const sens = 0.0046 * this.settings.sensitivity;
    const mx = THREE.MathUtils.clamp(dx, -120, 120);
    const my = THREE.MathUtils.clamp(dy, -120, 120);
    this.playerYaw -= mx * sens;
    this.playerPitch = THREE.MathUtils.clamp(this.playerPitch - my * sens, -1.25, 1.25);
  }

  public triggerPrimaryAction(): void {
    if (this.phase !== 'playing') return;
    this.audio.unlock();
    if (this.hidingWardrobe) {
      this.exitWardrobe();
    } else if (this.currentPrompt) {
      this.triggerInteraction();
    }
  }

  public toggleFlashlight(): void {
    if (this.phase !== 'playing') return;
    this.audio.unlock();
    if (this.battery > 0) {
      this.flashlightOn = !this.flashlightOn;
      this.audio.playClick(this.flashlightOn ? 920 : 620);
      this.emitHud();
    }
  }

  public toggleCrouch(): void {
    if (this.phase !== 'playing') return;
    this.audio.unlock();
    this.crouching = !this.crouching;
    this.emitHud();
  }

  public setActiveCamera(index: number): void {
    const count = CCTV_CAMERAS.length;
    if (count === 0) return;
    this.activeCameraIndex = ((index % count) + count) % count;
    this.audio.playClick(760);
    this.emitHud();
  }

  public closeOverlay(): void {
    this.activeNote = null;
    this.f2ActivePaper = null;
    this.activePuzzle = null;
    if (this.phase === 'note' || this.phase === 'puzzle' || this.phase === 'cctv' || this.phase === 'elevator_keypad') {
      this.phase = 'playing';
      this.safeRequestPointerLock();
      this.emitHud();
    }
  }

  public submitElevatorCode(digits: number[]): boolean {
    if (digits.length !== 4) return false;
    const expected = this.puzzleCodes.f2ColorCombo.map((c) => this.puzzleCodes.f2ColorDigits[c]);
    const match = digits.every((d, i) => d === expected[i]);
    if (!this.f2PowerRestored) {
      this.audio.playErrorClank();
      this.setStatus('No hay electricidad. Instala las 12 baterías en el cuadro del Pasillo Superior.');
      this.notifyF2Sound(this.playerPos, 1.0);
      return false;
    }
    if (this.f2CorpsesPlaced < F2_TOMBS.length) {
      this.audio.playErrorClank();
      this.setStatus(`Faltan ${F2_TOMBS.length - this.f2CorpsesPlaced} cadáveres por colocar en las tumbas.`);
      return false;
    }
    if (!match) {
      this.audio.playErrorClank();
      this.notifyF2Sound(this.playerPos, 1.0);
      this.setStatus('Código incorrecto. El ruido alertó al monstruo sin ojos.');
      return false;
    }
    this.f2ElevatorUnlocked = true;
    if (this.f2ElevatorLampMat) {
      this.f2ElevatorLampMat.color.setHex(0x4ade80);
      this.f2ElevatorLampMat.emissive.setHex(0x22c55e);
    }
    if (this.f2ElevatorKeypadMat) {
      this.f2ElevatorKeypadMat.emissive.setHex(0x22c55e);
    }
    this.audio.playKeyChime();
    this.audio.playDoorCreak(true);
    this.setStatus('¡Ascensor desbloqueado! Entra en la cabina para avanzar al siguiente capítulo.');
    this.closeOverlay();
    this.emitHud();
    return true;
  }

  public setMusicSuppressed(suppressed: boolean): void {
    this.audio.setMusicSuppressed(suppressed);
  }

  public getEffectiveQuality(): Exclude<GraphicsQuality, 'auto'> {
    return this.effectiveQuality;
  }

  private resolveGraphicsQuality(q: GraphicsQuality): Exclude<GraphicsQuality, 'auto'> {
    if (q !== 'auto') return q;
    if (this.isSoftwareGl) return 'very_low';
    const isMobileLike =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(pointer: coarse)').matches || navigator.maxTouchPoints > 0);
    const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4;
    if (isMobileLike) return cores <= 4 ? 'very_low' : 'low';
    return 'medium';
  }

  private applyGraphicsQuality(q: GraphicsQuality): void {
    const resolved = this.resolveGraphicsQuality(q);
    this.effectiveQuality = resolved;
    const width = this.mount.clientWidth || window.innerWidth;
    const height = this.mount.clientHeight || window.innerHeight;
    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;

    if (resolved === 'high') {
      if (!this.composer && !this.isSoftwareGl) {
        this.composer = new EffectComposer(this.renderer);
        this.composer.addPass(new RenderPass(this.scene, this.camera));
        this.bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.24, 0.45, 0.88);
        this.composer.addPass(this.bloomPass);
        this.postPass = new ShaderPass(HorrorPostShader);
        this.composer.addPass(this.postPass);
      }
      this.renderer.setPixelRatio(Math.min(dpr, 1.25));
      this.renderer.shadowMap.enabled = !this.isSoftwareGl;
      if (this.flashlight) {
        this.flashlight.castShadow = !this.isSoftwareGl;
        this.flashlight.shadow.mapSize.set(512, 512);
        this.flashlight.shadow.map?.dispose();
        this.flashlight.shadow.map = null;
      }
      this.usePostProcessing = Boolean(this.composer && !this.isSoftwareGl);
      if (this.bloomPass) this.bloomPass.strength = 0.22;
      this.scene.environmentIntensity = 0.3;
      this.camera.far = 120;
    } else if (resolved === 'medium') {
      this.renderer.setPixelRatio(Math.min(dpr, 0.95));
      this.renderer.shadowMap.enabled = false;
      if (this.flashlight) this.flashlight.castShadow = false;
      this.usePostProcessing = false;
      this.scene.environmentIntensity = 0.2;
      this.camera.far = 96;
    } else if (resolved === 'low') {
      this.renderer.setPixelRatio(0.78);
      this.renderer.shadowMap.enabled = false;
      if (this.flashlight) this.flashlight.castShadow = false;
      this.usePostProcessing = false;
      this.scene.environmentIntensity = 0.1;
      this.camera.far = 80;
    } else {
      // very_low
      this.renderer.setPixelRatio(0.6);
      this.renderer.shadowMap.enabled = false;
      if (this.flashlight) this.flashlight.castShadow = false;
      this.usePostProcessing = false;
      this.scene.environmentIntensity = 0.0;
      this.camera.far = 65;
    }

    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    if (this.usePostProcessing) {
      this.composer?.setSize(width, height);
      this.bloomPass?.setSize(width, height);
    }
    this.renderer.shadowMap.needsUpdate = true;
  }

  public updateSettings(next: GameSettings): void {
    const prevQuality = this.settings.graphicsQuality;
    this.settings = { ...next };
    if (!next.muted && next.volume > 0) {
      this.audio.unlock();
    }
    this.audio.setMuted(next.muted);
    this.audio.setVolume(next.volume);
    this.renderer.toneMappingExposure = 1.25 * next.exposureBoost;
    if (next.graphicsQuality !== prevQuality) {
      this.applyGraphicsQuality(next.graphicsQuality);
    }
  }

  public notifyPuzzleFeedback(success: boolean): void {
    if (success) {
      this.audio.playKeyChime();
    } else {
      this.audio.playErrorClank();
      this.alertNearestMonster(this.playerPos, 18);
    }
  }

  public completePuzzle(puzzleId: PuzzleId): void {
    if (this.puzzlesSolved.has(puzzleId)) {
      this.closeOverlay();
      return;
    }
    this.puzzlesSolved.add(puzzleId);

    if (puzzleId === 'safe_bronze') {
      this.awardKey('bronze');
    } else if (puzzleId === 'tomos_silver') {
      this.awardKey('silver');
    } else if (puzzleId === 'breaker_gate') {
      this.gateUnlocked = true;
      const gate = this.doors.find((d) => d.kind === 'gate');
      if (gate) gate.isOpen = true;
      if (this.breakerStatusMat) {
        this.breakerStatusMat.color.setHex(0x3ad16c);
        this.breakerStatusMat.emissive.setHex(0x23b856);
      }
      this.audio.playSteamHiss();
      this.audio.playDoorCreak(true);
      this.triggerShake(0.6, 0.08);
      this.setStatus('Reja del Ala de Calderas desbloqueada. Algo te ha oído...');
      this.alertNearestMonster(this.playerPos, 32);
    } else if (puzzleId === 'valves_crimson') {
      this.audio.playSteamHiss();
      this.audio.playWakeScreech();
      this.awardKey('crimson');
      this.triggerShake(0.9, 0.11);
      // Terrifying 25s awakening surge when grabbing the final Crimson Key!
      this.monsters.forEach((m) => {
        m.state = 'chase';
        m.awakeTimer = 25.0;
        m.searchTimer = 6.0;
        m.targetPos.copy(this.playerPos);
      });
    }

    this.closeOverlay();
    this.emitHud();
  }

  private awardKey(keyId: KeyId): void {
    this.keys.add(keyId);
    this.audio.playKeyChime();
    const idx = keyId === 'bronze' ? 0 : keyId === 'silver' ? 1 : 2;
    if (this.exitLockMats[idx]) {
      this.exitLockMats[idx].emissiveIntensity = 3.2;
      this.exitLockMats[idx].color.set(MASTER_KEYS[keyId].color);
    }
    const left = 3 - this.keys.size;
    this.setStatus(
      left > 0
        ? `¡${MASTER_KEYS[keyId].name} conseguida! Faltan ${left} llave${left === 1 ? '' : 's'}.`
        : '¡Tienes las 3 llaves! Corre hacia la Puerta Principal en el Vestíbulo.'
    );
  }

  private alertNearestMonster(pos: THREE.Vector3, radius: number): void {
    this.monsters.forEach((m) => {
      if (m.state === 'sleeping' || m.state === 'returning') return;
      const d = Math.hypot(m.rig.group.position.x - pos.x, m.rig.group.position.z - pos.z);
      if (d < radius && !this.hidingWardrobe) {
        m.state = 'suspicious';
        m.targetPos.copy(pos);
        m.searchTimer = 4.5;
      }
    });
  }

  private setStatus(msg: string): void {
    this.statusMessage = msg;
    this.statusTimer = 4.2;
  }

  private triggerShake(duration: number, strength: number): void {
    this.shakeTime = Math.max(this.shakeTime, duration);
    this.shakeStrength = Math.max(this.shakeStrength, strength);
  }

  private exitWardrobe(): void {
    if (!this.hidingWardrobe) return;
    const wd = this.hidingWardrobe;
    this.playerPos.copy(this.preHidePos);
    this.playerBaseY = getGroundHeightAt(this.preHidePos.x, this.preHidePos.z);
    this.playerPos.y = this.playerBaseY + this.eyeHeight;
    this.hidingWardrobe = null;
    wd.openAnim = 0.0;
    this.audio.playDoorCreak(false);
    this.emitHud();
  }

  private triggerInteraction(): void {
    if (!this.currentPrompt) return;
    const { meta, obj } = this.currentPrompt;
    this.audio.unlock();

    if (meta.kind === 'note') {
      const note = LORE_NOTES.find((n) => n.id === meta.id);
      if (note) {
        this.notesFound.add(note.id);
        this.activeNote = getDynamicLoreNote(note, this.puzzleCodes);
        this.phase = 'note';
        this.safeExitPointerLock();
        this.audio.playNoteSting();
        this.emitHud();
      }
    } else if (meta.kind === 'puzzle') {
      const pId = meta.id as PuzzleId;
      if (this.puzzlesSolved.has(pId)) {
        this.setStatus('Ya has resuelto este mecanismo.');
        return;
      }
      this.activePuzzle = pId;
      this.phase = 'puzzle';
      this.safeExitPointerLock();
      this.audio.playClick(640);
      this.emitHud();
    } else if (meta.kind === 'battery') {
      obj.visible = false;
      this.interactables = this.interactables.filter((i) => i !== obj);
      this.battery = Math.min(100, this.battery + 45);
      this.flashlightOn = true;
      this.audio.playClick(1040);
      this.setStatus('Batería recargada (+45%).');
      this.emitHud();
    } else if (meta.kind === 'door') {
      const door = this.doors.find((d) => d.id === meta.id);
      if (door) {
        if (door.lockedByCard && !this.f2CardScanned) {
          this.audio.playErrorClank();
          this.setStatus('Puerta cerrada con escáner. Usa la tarjeta de acceso en el lector lateral.');
          this.notifyF2Sound(this.playerPos, 0.75);
          return;
        }
        door.isOpen = !door.isOpen;
        this.audio.playDoorCreak(false);
        if (this.playerPos.z <= STAIR_BOUNDS.topZ && !this.crouching) {
          this.notifyF2Sound(this.playerPos, 0.65);
        }
      }
    } else if (meta.kind === 'secret_bookcase') {
      const door = this.doors.find((d) => d.kind === 'secret_bookcase');
      if (door && !door.isOpen) {
        door.isOpen = true;
        this.passagesFound.add('Pasadizo Secreto Norte');
        this.audio.playDoorCreak(true);
        this.triggerShake(0.85, 0.06);
        this.setStatus('¡Has descubierto el Pasadizo Secreto Norte!');
        this.emitHud();
      }
    } else if (meta.kind === 'secret_painting') {
      const door = this.doors.find((d) => d.kind === 'secret_painting');
      if (door && !door.isOpen) {
        door.isOpen = true;
        this.passagesFound.add('Cámara del Retrato');
        this.audio.playDoorCreak(true);
        this.triggerShake(0.65, 0.04);
        this.setStatus('¡Has abierto la Cámara del Retrato oculta!');
        this.emitHud();
      }
    } else if (meta.kind === 'gate_panel') {
      if (this.gateUnlocked) {
        this.setStatus('La reja hidráulica ya está abierta.');
      } else {
        this.setStatus('Cerrada. Resuelve el tablero eléctrico junto a la reja.');
        this.audio.playErrorClank();
      }
    } else if (meta.kind === 'wood_plank') {
      const entry = this.plankPickups.find((p) => p.obj === obj);
      if (entry && !entry.collected) {
        entry.collected = true;
        obj.visible = false;
        this.interactables = this.interactables.filter((i) => i !== obj);
        this.planksCollected += 1;
        this.audio.playClick(980);
        if (this.planksCollected >= FOREST_PLANKS.length && this.ropesCollected >= FOREST_ROPES.length) {
          this.setStatus('¡Tienes las 12 tablas y 2 sogas! Regresa junto a la palanca para construir el puente.');
        } else {
          this.setStatus(
            `Tabla recogida (${this.planksCollected}/${FOREST_PLANKS.length}) · Sogas (${this.ropesCollected}/${FOREST_ROPES.length}).`
          );
        }
        this.emitHud();
      }
    } else if (meta.kind === 'rope') {
      const entry = this.ropePickups.find((r) => r.obj === obj);
      if (entry && !entry.collected) {
        entry.collected = true;
        obj.visible = false;
        this.interactables = this.interactables.filter((i) => i !== obj);
        this.ropesCollected += 1;
        this.audio.playKeyChime();
        if (this.planksCollected >= FOREST_PLANKS.length && this.ropesCollected >= FOREST_ROPES.length) {
          this.setStatus('¡Tienes todos los materiales! Regresa junto a la palanca para reconstruir el puente.');
        } else {
          this.setStatus(
            `Soga recogida (${this.ropesCollected}/${FOREST_ROPES.length}) · Tablas (${this.planksCollected}/${FOREST_PLANKS.length}).`
          );
        }
        this.emitHud();
      }
    } else if (meta.kind === 'bridge_build' || meta.kind === 'bridge_lever') {
      if (this.bridgeBuilt) {
        this.setStatus('El puente ya está reconstruido. Cruza hacia el Hotel Carmesí.');
        return;
      }
      const needPlanks = Math.max(0, FOREST_PLANKS.length - this.planksCollected);
      const needRopes = Math.max(0, FOREST_ROPES.length - this.ropesCollected);
      if (needPlanks === 0 && needRopes === 0) {
        this.bridgeBuilt = true;
        this.bridgeCollapsed = false;
        this.bridgeBuildTimer = 0;
        this.phase = 'building_bridge';
        this.bridgeSegments.forEach((seg) => {
          seg.group.visible = true;
          seg.group.position.set(this.bridgeX, seg.baseY - 6.5, seg.baseZ);
          seg.group.rotation.set(0.22, 0, seg.rz * 0.4);
        });
        if (this.bridgeChainsGroup) {
          this.bridgeChainsGroup.visible = true;
          this.bridgeChainsGroup.position.set(0, 4.5, 0);
        }
        if (this.bridgeLeverHandle) this.bridgeLeverHandle.rotation.x = -0.55;
        if (this.bridgeLeverLampMat) this.bridgeLeverLampMat.emissive.setHex(0x28d66e);
        if (this.buildSpotMat) {
          this.buildSpotMat.color.setHex(0x3ad16c);
          this.buildSpotMat.emissive.setHex(0x23b856);
          this.buildSpotMat.emissiveIntensity = 1.4;
        }
        this.audio.playDoorCreak(true);
        this.audio.playKeyChime();
        this.triggerShake(1.6, 0.08);
        this.safeExitPointerLock();
        this.emitHud();
      } else {
        this.audio.playErrorClank();
        this.setStatus(
          `Faltan ${needPlanks} tabla${needPlanks === 1 ? '' : 's'} y ${needRopes} soga${needRopes === 1 ? '' : 's'}. Búscalas en el bosque.`
        );
      }
    } else if (meta.kind === 'cctv_console') {
      this.activeCameraIndex = 0;
      this.phase = 'cctv';
      this.safeExitPointerLock();
      this.audio.playClick(760);
      this.emitHud();
    } else if (meta.kind === 'f2_corpse') {
      const entry = this.f2CorpsePickups.find((c) => c.obj === obj);
      if (entry && !entry.collected) {
        entry.collected = true;
        obj.visible = false;
        this.interactables = this.interactables.filter((i) => i !== obj);
        this.f2CorpsesCarried += 1;
        this.audio.playClick(720);
        this.setStatus(`Cadáver recogido (${this.f2CorpsesPlaced + this.f2CorpsesCarried}/${F2_CORPSES.length}). Llévalo a una tumba en la Galería Superior.`);
        this.emitHud();
      }
    } else if (meta.kind === 'f2_tomb') {
      const tomb = this.f2Tombs.find((t) => t.obj === obj);
      if (!tomb) return;
      if (tomb.filled) {
        this.setStatus('Esta tumba ya tiene un cadáver.');
        return;
      }
      if (this.f2CorpsesCarried <= 0) {
        this.audio.playErrorClank();
        this.setStatus('No llevas ningún cadáver. Busca cadáveres envueltos en el Segundo Piso.');
        return;
      }
      tomb.filled = true;
      tomb.filledShroud.visible = true;
      tomb.candleMat.emissiveIntensity = 2.6;
      this.f2CorpsesCarried -= 1;
      this.f2CorpsesPlaced += 1;
      this.audio.playKeyChime();
      this.setStatus(
        this.f2CorpsesPlaced >= F2_TOMBS.length
          ? '¡Los 7 cadáveres descansan en las 7 tumbas!'
          : `Cadáver depositado en la tumba (${this.f2CorpsesPlaced}/${F2_TOMBS.length}).`
      );
      this.emitHud();
    } else if (meta.kind === 'f2_power_battery') {
      const entry = this.f2PowerBatteryPickups.find((b) => b.obj === obj);
      if (entry && !entry.collected) {
        entry.collected = true;
        obj.visible = false;
        this.interactables = this.interactables.filter((i) => i !== obj);
        this.f2BatteriesCollected += 1;
        this.audio.playClick(1080);
        // Update LEDs on power board incrementally as batteries are collected
        const led = this.f2PowerPanelLeds[this.f2BatteriesCollected - 1];
        if (led) {
          led.color.setHex(0x38bdf8);
          led.emissiveIntensity = 1.6;
        }
        this.setStatus(
          this.f2BatteriesCollected >= F2_POWER_BATTERIES.length
            ? '¡Tienes las 12 baterías! Ve al cuadro eléctrico del Pasillo Superior.'
            : `Batería recogida (${this.f2BatteriesCollected}/${F2_POWER_BATTERIES.length}).`
        );
        this.emitHud();
      }
    } else if (meta.kind === 'f2_power_panel') {
      if (this.f2PowerRestored) {
        this.setStatus('La electricidad del Segundo Piso ya está restaurada.');
        return;
      }
      if (this.f2BatteriesCollected < F2_POWER_BATTERIES.length) {
        this.audio.playErrorClank();
        this.setStatus(`Faltan ${F2_POWER_BATTERIES.length - this.f2BatteriesCollected} baterías para restaurar la electricidad.`);
        return;
      }
      this.f2PowerRestored = true;
      this.f2PowerPanelLeds.forEach((m) => {
        m.color.setHex(0x4ade80);
        m.emissive.setHex(0x22c55e);
        m.emissiveIntensity = 2.2;
      });
      if (this.f2PowerPanelStatusMat) {
        this.f2PowerPanelStatusMat.color.setHex(0x4ade80);
        this.f2PowerPanelStatusMat.emissive.setHex(0x22c55e);
      }
      if (this.f2CardScannerMat && !this.f2CardScanned) {
        this.f2CardScannerMat.color.setHex(0xfacc15);
        this.f2CardScannerMat.emissive.setHex(0xeab308);
      }
      this.f2RoomLights.forEach((rl) => {
        rl.light.intensity = rl.fullIntensity;
      });
      this.audio.playSteamHiss();
      this.audio.playKeyChime();
      this.triggerShake(0.6, 0.05);
      this.setStatus('¡Electricidad restaurada! Escáner y ascensor activados.');
      this.emitHud();
    } else if (meta.kind === 'f2_access_card') {
      if (!this.f2HasAccessCard) {
        this.f2HasAccessCard = true;
        obj.visible = false;
        this.interactables = this.interactables.filter((i) => i !== obj);
        this.audio.playKeyChime();
        this.setStatus('Tarjeta de acceso conseguida. Escanéala junto a la puerta de Residencias.');
        this.emitHud();
      }
    } else if (meta.kind === 'f2_card_scanner') {
      if (this.f2CardScanned) {
        this.setStatus('La habitación de Residencias ya está desbloqueada.');
        return;
      }
      if (!this.f2PowerRestored) {
        this.audio.playErrorClank();
        this.setStatus('Escáner sin energía. Restaura primero la electricidad (12 baterías).');
        return;
      }
      if (!this.f2HasAccessCard) {
        this.audio.playErrorClank();
        this.setStatus('Necesitas la tarjeta de acceso. Búscala en el Almacén.');
        return;
      }
      this.f2CardScanned = true;
      const lockedDoor = this.doors.find((d) => d.lockedByCard);
      if (lockedDoor) {
        lockedDoor.isOpen = true;
      }
      if (this.f2CardScannerMat) {
        this.f2CardScannerMat.color.setHex(0x4ade80);
        this.f2CardScannerMat.emissive.setHex(0x22c55e);
      }
      this.audio.playKeyChime();
      this.audio.playDoorCreak(false);
      this.setStatus('¡Tarjeta escaneada! Residencias abierta: busca el papel de color Rojo adentro.');
      this.emitHud();
    } else if (meta.kind === 'f2_color_paper') {
      const entry = this.f2ColorPaperPickups.find((p) => p.obj === obj);
      if (entry && !entry.collected) {
        entry.collected = true;
        obj.visible = false;
        this.interactables = this.interactables.filter((i) => i !== obj);
        this.f2PapersFound.add(entry.id);
        const cMeta = F2_COLOR_META[entry.colorId];
        const digit = this.puzzleCodes.f2ColorDigits[entry.colorId];
        this.f2ActivePaper = {
          id: entry.id,
          title: `Papel ${cMeta.name}`,
          location: meta.sublabel ?? 'Segundo Piso',
          colorId: entry.colorId,
          digit,
          body: `En el papel ${cMeta.name.toLowerCase()} hay un único número escrito con tinta espesa: ${digit}. Combínalo con el orden de colores de la Galería Superior para abrir el ascensor.`,
        };
        this.activeNote = null;
        this.phase = 'note';
        this.safeExitPointerLock();
        this.audio.playNoteSting();
        this.emitHud();
      }
    } else if (meta.kind === 'f2_combo_paper') {
      this.f2PapersFound.add('paper_combo');
      obj.visible = false;
      this.interactables = this.interactables.filter((i) => i !== obj);
      const combo = this.puzzleCodes.f2ColorCombo;
      this.f2ActivePaper = {
        id: 'paper_combo',
        title: 'Combinación de colores',
        location: 'Galería Superior',
        combo,
        body: `Para activar el ascensor hacia el siguiente capítulo, introduce los dígitos en este orden exacto: ${combo.map((c) => F2_COLOR_META[c].name.toUpperCase()).join(' → ')}.`,
      };
      this.activeNote = null;
      this.phase = 'note';
      this.safeExitPointerLock();
      this.audio.playNoteSting();
      this.emitHud();
    } else if (meta.kind === 'f2_elevator_keypad') {
      if (this.f2ElevatorUnlocked) {
        this.setStatus('El ascensor ya está abierto. Entra en la cabina.');
        return;
      }
      this.phase = 'elevator_keypad';
      this.safeExitPointerLock();
      this.audio.playClick(640);
      this.emitHud();
    } else if (meta.kind === 'f2_elevator_door') {
      if (!this.f2ElevatorUnlocked) {
        this.phase = 'elevator_keypad';
        this.safeExitPointerLock();
        this.audio.playClick(640);
        this.emitHud();
        return;
      }
      this.phase = 'elevator_ending';
      this.f2ElevatorEndingTimer = 0;
      this.audio.playDoorCreak(true);
      this.audio.playKeyChime();
      this.safeExitPointerLock();
      this.emitHud();
    } else if (meta.kind === 'wardrobe') {
      const wd = this.wardrobes.find((w) => w.id === meta.id);
      if (wd) {
        this.preHidePos.copy(this.playerPos);
        this.hidingWardrobe = wd;
        this.playerBaseY = wd.pos.y;
        this.playerPos.set(wd.pos.x + wd.forward.x * 0.08, wd.pos.y + 1.48, wd.pos.z + wd.forward.z * 0.08);
        this.playerYaw = Math.atan2(wd.forward.x, wd.forward.z) + Math.PI;
        this.playerPitch = 0;
        this.flashlightOn = false;
        this.audio.playDoorCreak(false);
        this.setStatus('Oculto en el armario. Pulsa E para salir.');
        this.emitHud();
      }
    } else if (meta.kind === 'exit') {
      this.setStatus('Las puertas del Hotel Carmesí ya están abiertas.');
    }
  }

  // --- Collision & Spatial Queries ---

  private isSolidAt(wx: number, wz: number, radius: number): boolean {
    // 1. Exterior Forest beyond the far stone archway (completely open, no invisible wall!)
    if (wz > this.bridgeEndZ + 5.75) {
      if (
        wz <= FOREST_BOUNDS.maxZ - radius &&
        wx >= FOREST_BOUNDS.minX + radius &&
        wx <= FOREST_BOUNDS.maxX - radius
      ) {
        // Keep archway passage neat between the stone pillars near z = bridgeEndZ + 6.4
        if (wz < this.bridgeEndZ + 7.25 && Math.abs(wx - this.bridgeX) > 2.05) {
          return true;
        }
        for (const ob of this.forestObstacles) {
          const dx = wx - ob.x;
          const dz = wz - ob.z;
          const minD = ob.radius + radius * 0.65;
          if (dx * dx + dz * dz < minD * minD) return true;
        }
        return false;
      }
      return true;
    }

    // 2. Far Cliff Platform (spawn beside the lever)
    if (wz >= this.bridgeEndZ - 0.2 && wz <= this.bridgeEndZ + 5.75) {
      if (Math.abs(wx - this.bridgeX) < 4.85) return false;
      return true;
    }

    // 3. Suspension Bridge (walkable only once rebuilt with 12 planks + 2 ropes!)
    if (wz >= this.bridgeStartZ - 0.5 && wz < this.bridgeEndZ - 0.2) {
      if (this.bridgeBuilt && Math.abs(wx - this.bridgeX) < 1.48) return false;
      return true;
    }

    // 4. Open Hotel Front Door Porch connecting Lobby to Bridge
    if (this.exitDoorsOpen && wz >= 27.3 && wz < this.bridgeStartZ - 0.5) {
      if (Math.abs(wx - this.bridgeX) < 1.55) return false;
    }

    // 5. Staircase ascending North from Sala Secreta (y=0) to Second Floor (y=5.2)
    if (wz < STAIR_BOUNDS.bottomZ && wz > STAIR_BOUNDS.topZ) {
      return Math.abs(wx - STAIR_BOUNDS.centerX) > STAIR_BOUNDS.halfWidth - radius * 0.55;
    }

    // 6. Second Floor (y = 5.2, cz -18..-6 -> wz <= -52.2)
    if (wz <= STAIR_BOUNDS.topZ) {
      // Allow smooth entry straight onto landing cell (9, -6)
      if (wz > STAIR_BOUNDS.topZ - 1.1 && Math.abs(wx - STAIR_BOUNDS.centerX) < 1.45) {
        return false;
      }
      const offsets = [
        [radius, 0],
        [-radius, 0],
        [0, radius],
        [0, -radius],
        [radius * 0.72, radius * 0.72],
        [-radius * 0.72, radius * 0.72],
        [radius * 0.72, -radius * 0.72],
        [-radius * 0.72, -radius * 0.72],
      ];
      for (const [ox, oz] of offsets) {
        const { cx, cz } = worldToCell(wx + ox, wz + oz);
        const f2z = cz - F2_OFFSET_CZ;
        if (cx < 0 || cx >= F2_COLS || f2z < 0 || f2z >= F2_ROWS) return true;
        const cell = this.f2Grid[f2z][cx];
        if (cell.type === 'wall') return true;
        if (cell.type === 'door') {
          const d = this.doors.find((item) => item.cx === cx && item.cz === cz);
          if (d && d.progress < 0.72) return true;
        }
      }
      for (const ob of this.f2Obstacles) {
        const dx = wx - ob.x;
        const dz = wz - ob.z;
        const minD = ob.radius + radius * 0.7;
        if (dx * dx + dz * dz < minD * minD) return true;
      }
      return false;
    }

    // 7. Sala Secreta behind North Passage (z = -41.4 .. -34.2)
    if (wz <= SECRET_ROOM_BOUNDS.maxZ && wz >= SECRET_ROOM_BOUNDS.minZ) {
      if (wz > SECRET_ROOM_BOUNDS.maxZ - 0.65 && Math.abs(wx) < 1.45) return false;
      if (wz < SECRET_ROOM_BOUNDS.minZ + 0.65 && Math.abs(wx) < 1.45) return false;
      if (
        wx < SECRET_ROOM_BOUNDS.minX + radius ||
        wx > SECRET_ROOM_BOUNDS.maxX - radius ||
        wz < SECRET_ROOM_BOUNDS.minZ + radius ||
        wz > SECRET_ROOM_BOUNDS.maxZ - radius
      ) {
        return true;
      }
      return false;
    }

    // 8. Floor 1 Hotel Carmesí interior
    const offsets = [
      [radius, 0],
      [-radius, 0],
      [0, radius],
      [0, -radius],
      [radius * 0.72, radius * 0.72],
      [-radius * 0.72, radius * 0.72],
      [radius * 0.72, -radius * 0.72],
      [-radius * 0.72, -radius * 0.72],
    ];
    for (const [ox, oz] of offsets) {
      const { cx, cz } = worldToCell(wx + ox, wz + oz);
      // Allow smooth step north from cell (9,0) into Sala Secreta
      if (cz === -1 && cx === 9) continue;
      if (cx < 0 || cx >= MAP_COLS || cz < 0 || cz >= MAP_ROWS) return true;
      const cell = this.grid[cz][cx];
      if (cell.type === 'wall') return true;
      if (cell.type === 'exit' && !this.exitDoorsOpen) return true;
      if (cell.type === 'door' || cell.type === 'secret_door' || cell.type === 'gate') {
        const d = this.doors.find((item) => item.cx === cx && item.cz === cz);
        if (d && d.progress < 0.72) return true;
      }
    }
    for (const ob of this.obstacles) {
      const dx = wx - ob.x;
      const dz = wz - ob.z;
      const minD = ob.radius + radius * 0.7;
      if (dx * dx + dz * dz < minD * minD) return true;
    }
    return false;
  }

  private hasLineOfSight(ax: number, az: number, bx: number, bz: number): boolean {
    const dx = bx - ax;
    const dz = bz - az;
    const dist = Math.hypot(dx, dz);
    const steps = Math.ceil(dist / 0.85);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const { cx, cz } = worldToCell(ax + dx * t, az + dz * t);
      if (cx < 0 || cx >= MAP_COLS || cz < 0 || cz >= MAP_ROWS) return false;
      const cell = this.grid[cz][cx];
      if (cell.type === 'wall') return false;
      if (cell.type === 'door' || cell.type === 'secret_door') {
        const d = this.doors.find((item) => item.cx === cx && item.cz === cz);
        if (d && d.progress < 0.5) return false;
      }
    }
    return true;
  }

  private markExplored(): void {
    const { cx, cz } = worldToCell(this.playerPos.x, this.playerPos.z);
    if (this.playerPos.z <= STAIR_BOUNDS.topZ) {
      const f2z = cz - F2_OFFSET_CZ;
      for (let dz = -1; dz <= 1; dz++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = cx + dx;
          const nz = f2z + dz;
          if (nx >= 0 && nx < F2_COLS && nz >= 0 && nz < F2_ROWS) {
            this.f2Explored[nz * F2_COLS + nx] = true;
          }
        }
      }
      return;
    }
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = cx + dx;
        const nz = cz + dz;
        if (nx >= 0 && nx < MAP_COLS && nz >= 0 && nz < MAP_ROWS) {
          this.explored[nz * MAP_COLS + nx] = true;
        }
      }
    }
  }

  // --- Frame Loop ---

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.isTimeoutId = true;
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const status = sync && gl.getSyncParameter ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (sync && status === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync && gl.deleteSync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(() => this.tick(), 40);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.isTimeoutId = false;
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private tick(): void {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min(0.06, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.clockTime += dt;

    if (this.statusTimer > 0) {
      this.statusTimer -= dt;
      if (this.statusTimer <= 0) this.statusMessage = null;
    }

    this.updateEnvironmentFX(dt);
    this.updateDoors(dt);

    if (this.phase === 'title') {
      this.updateTitleCamera();
    } else if (this.phase === 'playing') {
      this.elapsedSeconds += dt;
      this.updatePlayer(dt);
      this.updateF2Listener(dt);
      this.raycastTimer += dt;
      if (this.raycastTimer >= 0.09) {
        this.raycastTimer = 0;
        this.updateRaycastPrompt();
      }
    } else if (this.phase === 'building_bridge') {
      this.elapsedSeconds += dt;
      this.updateBridgeBuild(dt);
    } else if (this.phase === 'elevator_ending') {
      this.elapsedSeconds += dt;
      this.updateElevatorEnding(dt);
    } else if (this.phase === 'cctv') {
      const feed = CCTV_CAMERAS[this.activeCameraIndex] ?? CCTV_CAMERAS[0];
      if (feed) {
        this.camera.position.set(feed.pos[0], feed.pos[1], feed.pos[2]);
        this.camera.lookAt(feed.lookAt[0], feed.lookAt[1], feed.lookAt[2]);
        if (Math.abs(this.camera.fov - 66) > 0.1) {
          this.camera.fov = 66;
          this.camera.updateProjectionMatrix();
        }
        this.flashlight.intensity = 0;
        this.bounceLight.intensity = 0.2;
      }
    } else if (this.phase === 'finale_cutscene') {
      this.updateFinaleCutscene(dt);
    } else if (this.phase === 'bridge_collapse') {
      this.updateBridgeCollapse(dt);
    } else if (this.phase === 'jumpscare') {
      if (this.caughtReason === 'listener') {
        this.updateListenerJumpscare(dt);
      } else {
        this.updateJumpscare(dt);
      }
    } else if (this.phase === 'victory') {
      this.exitOpenProgress = Math.min(1, this.exitOpenProgress + dt * 0.55);
      this.exitLeftDoor.rotation.y = this.exitOpenProgress * 1.45;
      this.exitRightDoor.rotation.y = -this.exitOpenProgress * 1.45;
    }

    // Smoothly slide open Floor 2 elevator doors when unlocked
    if (this.f2ElevatorUnlocked && this.f2ElevatorLeftDoor && this.f2ElevatorRightDoor && this.phase !== 'elevator_ending') {
      this.f2ElevatorOpenProgress = Math.min(1, this.f2ElevatorOpenProgress + dt * 0.9);
      this.f2ElevatorLeftDoor.position.x = -0.52 - this.f2ElevatorOpenProgress * 0.85;
      this.f2ElevatorRightDoor.position.x = 0.52 + this.f2ElevatorOpenProgress * 0.85;
    }

    if (this.exitDoorsOpen && this.exitOpenProgress < 1 && this.phase !== 'victory') {
      this.exitOpenProgress = Math.min(1, this.exitOpenProgress + dt * 0.85);
      this.exitLeftDoor.rotation.y = this.exitOpenProgress * 1.48;
      this.exitRightDoor.rotation.y = -this.exitOpenProgress * 1.48;
    }

    // Dynamic fog color: cool moonlit forest fog outside, warm atmospheric fog inside the Hotel Carmesí
    const activeCamZ = this.phase === 'cctv' ? (CCTV_CAMERAS[this.activeCameraIndex]?.pos[2] ?? this.playerPos.z) : this.playerPos.z;
    const isOutsideForest = this.phase === 'title' || activeCamZ > this.bridgeStartZ + 1.0;
    const { cx, cz } = worldToCell(this.playerPos.x, activeCamZ);
    const inRedWing =
      !isOutsideForest &&
      cx >= 0 &&
      cx < MAP_COLS &&
      cz >= 0 &&
      cz < MAP_ROWS &&
      this.grid[cz][cx].type === 'red_floor';
    if (isOutsideForest) {
      _fogCurrent.lerp(_fogForest, Math.min(1, dt * 4.5));
    } else {
      const targetFog = inRedWing ? _fogRed : _fogNormal;
      _fogCurrent.lerp(targetFog, Math.min(1, dt * 4.5));
    }
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.copy(_fogCurrent);
      const baseDensity = isOutsideForest ? 0.019 : inRedWing ? 0.052 : 0.032;
      const qualityFogBoost = this.effectiveQuality === 'very_low' ? 0.012 : this.effectiveQuality === 'low' ? 0.005 : 0;
      this.scene.fog.density = baseDensity + qualityFogBoost;
    }
    this.scene.background = _fogCurrent;

    // Update post-processing uniforms
    if (this.usePostProcessing && this.postPass) {
      this.postPass.uniforms.uTime.value = this.clockTime;
      this.postPass.uniforms.uFear.value = this.fearLevel;
      this.postPass.uniforms.uDamage.value = this.damageFlash;
    }
    this.damageFlash = Math.max(0, this.damageFlash - dt * 1.6);

    // Update procedural audio ambience & new Hotel Carmesí 2 music tracks
    const listenerChasing = this.phase === 'playing' && this.f2ListenerState === 'chase';
    const musicMode: 'title' | 'chase' | 'none' =
      this.phase === 'title' ? 'title' : listenerChasing ? 'chase' : 'none';
    const listenerDist = this.f2ListenerRig ? this.playerPos.distanceTo(this.f2ListenerPos) : 99;
    const chaseIntensity = listenerChasing
      ? Math.max(0.45, Math.min(1, 1 - listenerDist / 26))
      : 0;
    this.audio.updateAmbience(dt, listenerChasing ? Math.max(this.fearLevel, chaseIntensity * 0.85) : this.fearLevel, this.phase === 'playing');
    this.audio.updateMusic(dt, musicMode, chaseIntensity, 1);

    // Render frame
    if (this.usePostProcessing && this.composer && !this.isSoftwareGl) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    // Emit HUD snapshot smoothly (~6.5Hz only during active play/cutscenes to avoid idle React churn)
    if (this.phase === 'playing' || this.phase === 'building_bridge' || this.phase === 'elevator_ending') {
      this.hudEmitTimer += dt;
      if (this.hudEmitTimer >= 0.15) {
        this.hudEmitTimer = 0;
        this.emitHud();
      }
    }

    this.scheduleNextFrame();
  }

  private updateTitleCamera(): void {
    const driftX = Math.sin(this.clockTime * 0.22) * 1.8;
    const driftZ = Math.cos(this.clockTime * 0.16) * 1.1;
    this.camera.position.set(this.bridgeX - 3.6 + driftX, 3.2 + Math.sin(this.clockTime * 0.35) * 0.12, this.bridgeEndZ + 9.2 + driftZ);
    this.camera.lookAt(this.bridgeX + 0.4, 1.4, this.bridgeEndZ - 8.5);
    this.flashlight.position.copy(this.camera.position);
    this.flashlightTarget.position.set(this.bridgeX + 0.8, 1.1, this.bridgeEndZ + 1.8);
    this.bounceLight.position.set(this.bridgeX, 2.2, this.bridgeEndZ + 2.4);
    this.bounceLight.intensity = 2.8;
  }

  private updateBridgeBuild(dt: number): void {
    this.bridgeBuildTimer += dt;
    const t = this.bridgeBuildTimer;
    const totalSegs = this.bridgeSegments.length || 1;

    this.camera.position.set(this.bridgeX - 2.6, 2.95 + Math.sin(t * 1.4) * 0.08, this.bridgeEndZ + 5.2);
    this.camera.lookAt(this.bridgeX, 0.4, this.bridgeStartZ + (this.bridgeEndZ - this.bridgeStartZ) * 0.55);
    this.flashlight.intensity = 0;

    // Snap each wooden bridge plank cleanly into place from far cliff toward the hotel
    this.bridgeSegments.forEach((seg, idx) => {
      const order = totalSegs - 1 - idx;
      const startT = order * 0.08;
      const localP = THREE.MathUtils.clamp((t - startT) / 0.48, 0, 1);
      const ease = 1 - Math.pow(1 - localP, 3);
      seg.group.position.set(this.bridgeX, THREE.MathUtils.lerp(seg.baseY - 6.5, seg.baseY, ease), seg.baseZ);
      seg.group.rotation.set(THREE.MathUtils.lerp(0.24, 0, ease), 0, THREE.MathUtils.lerp(seg.rz * 0.4, 0, ease));
    });

    if (this.bridgeChainsGroup) {
      const chainP = THREE.MathUtils.clamp((t - 0.55) / 0.95, 0, 1);
      const ease = 1 - Math.pow(1 - chainP, 3);
      this.bridgeChainsGroup.position.set(0, THREE.MathUtils.lerp(4.5, 0, ease), 0);
    }

    if (t >= 2.35) {
      this.bridgeSegments.forEach((seg) => {
        seg.group.position.set(this.bridgeX, seg.baseY, seg.baseZ);
        seg.group.rotation.set(0, 0, 0);
        seg.group.visible = true;
      });
      if (this.bridgeChainsGroup) {
        this.bridgeChainsGroup.position.set(0, 0, 0);
        this.bridgeChainsGroup.visible = true;
      }
      this.phase = 'playing';
      this.setStatus('¡Puente reconstruido! Cruza hacia el Hotel Carmesí y busca la Sala Secreta al norte.');
      this.safeRequestPointerLock();
      this.emitHud();
    }
  }

  private updatePlayer(dt: number): void {
    // Keyboard fallback turn (ArrowLeft / ArrowRight)
    if (!this.hidingWardrobe) {
      if (this.keysDown.has('ArrowLeft')) this.playerYaw += dt * 1.75;
      if (this.keysDown.has('ArrowRight')) this.playerYaw -= dt * 1.75;
    }

    const kbForward = (this.keysDown.has('KeyW') || this.keysDown.has('ArrowUp') ? 1 : 0) - (this.keysDown.has('KeyS') || this.keysDown.has('ArrowDown') ? 1 : 0);
    const kbStrafe = (this.keysDown.has('KeyD') ? 1 : 0) - (this.keysDown.has('KeyA') ? 1 : 0);
    const forwardIn = THREE.MathUtils.clamp(kbForward + this.touchMoveY, -1, 1);
    const strafeIn = THREE.MathUtils.clamp(kbStrafe + this.touchMoveX, -1, 1);
    const inputMag = Math.min(1, Math.hypot(forwardIn, strafeIn));
    const moving = !this.hidingWardrobe && inputMag > 0.04;
    const wantsSprint = (this.keysDown.has('ShiftLeft') || this.keysDown.has('ShiftRight') || this.touchSprint) && moving && !this.crouching;
    const sprinting = wantsSprint && this.stamina > 8;

    if (sprinting) {
      this.stamina = Math.max(0, this.stamina - dt * (this.escapeActive ? 10 : 22));
    } else {
      this.stamina = Math.min(100, this.stamina + dt * (this.crouching ? 22 : 14));
    }

    const targetSpeed = (this.crouching ? 2.05 : sprinting ? 5.65 : 3.5) * (moving ? Math.max(0.35, inputMag) : 1);

    _fwd.set(-Math.sin(this.playerYaw), 0, -Math.cos(this.playerYaw));
    _right.set(Math.cos(this.playerYaw), 0, -Math.sin(this.playerYaw));
    _dir.set(0, 0, 0);
    if (moving) {
      _dir.addScaledVector(_fwd, forwardIn).addScaledVector(_right, strafeIn).normalize();
    }

    // Smooth inertia & friction
    const accel = moving ? 12.0 : 14.0;
    this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, _dir.x * targetSpeed, accel, dt);
    this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, _dir.z * targetSpeed, accel, dt);

    if (!this.hidingWardrobe) {
      const nextX = this.playerPos.x + this.playerVel.x * dt;
      const nextZ = this.playerPos.z + this.playerVel.z * dt;
      if (!this.isSolidAt(nextX, this.playerPos.z, 0.42)) {
        this.playerPos.x = nextX;
      } else {
        this.playerVel.x = 0;
      }
      if (!this.isSolidAt(this.playerPos.x, nextZ, 0.42)) {
        this.playerPos.z = nextZ;
      } else {
        this.playerVel.z = 0;
      }
    }

    // Head bob & footsteps matched to surface across Forest, F1, Secret Room & F2
    const speedMag = Math.hypot(this.playerVel.x, this.playerVel.z);
    if (moving && speedMag > 0.4) {
      this.headBobPhase += dt * (sprinting ? 13.5 : this.crouching ? 6.2 : 9.2);
      this.stepDist += speedMag * dt;
      if (this.stepDist >= (sprinting ? 2.15 : 1.72)) {
        this.stepDist = 0;
        const { cx, cz } = worldToCell(this.playerPos.x, this.playerPos.z);
        let surface: FloorCell['surface'] = 'marble';
        if (this.playerPos.z > this.bridgeEndZ + 5.6) {
          surface = 'stone';
        } else if (this.playerPos.z >= this.bridgeStartZ - 0.5 && this.playerPos.z <= this.bridgeEndZ + 0.5) {
          surface = 'wood';
        } else if (this.playerPos.z <= STAIR_BOUNDS.topZ) {
          surface = this.f2Grid[cz - F2_OFFSET_CZ]?.[cx]?.surface ?? 'wood';
        } else if (this.playerPos.z <= SECRET_ROOM_BOUNDS.maxZ) {
          surface = 'stone';
        } else {
          surface = this.grid[cz]?.[cx]?.surface ?? 'marble';
        }
        this.audio.playFootstep(surface, sprinting, this.crouching);
        if (this.playerPos.z <= STAIR_BOUNDS.topZ) {
          if (!this.crouching) {
            this.notifyF2Sound(this.playerPos, sprinting ? 1.0 : 0.62);
          } else {
            this.f2NoiseLevel = Math.max(this.f2NoiseLevel, 0.05);
          }
        }
      }
    }
    this.f2NoiseLevel = Math.max(0, this.f2NoiseLevel - dt * 0.9);

    // Track floor elevation smoothly (y=0 -> staircase ramp -> y=5.2 on Floor 2)
    if (!this.hidingWardrobe) {
      const targetBaseY = getGroundHeightAt(this.playerPos.x, this.playerPos.z);
      this.playerBaseY = THREE.MathUtils.damp(this.playerBaseY, targetBaseY, 16, dt);
      // Track story exploration milestones
      if (this.bridgeBuilt && !this.returnedToHotel && this.playerPos.z < 29.0 && this.playerPos.z > -34.2 && Math.abs(this.playerPos.x) < 34) {
        this.returnedToHotel = true;
        this.audio.playKeyChime();
        this.setStatus('Regresaste al Hotel Carmesí en silencio. Explora el Pasadizo Secreto Norte.');
      }
      if (!this.secretRoomFound && this.playerPos.z < SECRET_ROOM_BOUNDS.maxZ && this.playerPos.z > SECRET_ROOM_BOUNDS.minZ) {
        this.secretRoomFound = true;
        this.passagesFound.add('Sala Secreta');
        this.audio.playNoteSting();
        this.setStatus('¡Descubriste la Sala Secreta! Sube la escalera hacia el Segundo Piso.');
      }
      if (this.playerPos.z <= STAIR_BOUNDS.topZ) {
        const { cx, cz } = worldToCell(this.playerPos.x, this.playerPos.z);
        const f2Cell = this.f2Grid[cz - F2_OFFSET_CZ]?.[cx];
        if (f2Cell && f2Cell.roomId && F2_REQUIRED_ROOMS.some((r) => r.id === f2Cell.roomId)) {
          if (!this.f2RoomsVisited.has(f2Cell.roomId)) {
            this.f2RoomsVisited.add(f2Cell.roomId);
            if (this.f2RoomsVisited.size === F2_REQUIRED_ROOMS.length) {
              this.audio.playKeyChime();
              this.setStatus('¡Exploraste todas las salas del Segundo Piso!');
            }
          }
        }
      }
    }

    // Wardrobe 20-second oxygen & suffocation tension mechanic
    if (this.hidingWardrobe) {
      this.oxygen = Math.max(0, this.oxygen - dt);
      if (this.oxygen < 9.0) {
        this.fearLevel = Math.max(this.fearLevel, (9.0 - this.oxygen) / 9.0);
        this.gaspTimer += dt;
        const interval = Math.max(0.55, 1.45 - (9.0 - this.oxygen) * 0.1);
        if (this.gaspTimer >= interval) {
          this.gaspTimer = 0;
          this.audio.playSuffocationGasp(Math.min(1, (9.0 - this.oxygen) / 6.0));
          this.triggerShake(0.22, 0.025 + (9.0 - this.oxygen) * 0.004);
        }
      }
      if (this.oxygen <= 0) {
        this.hidingWardrobe = null;
        this.caughtReason = 'suffocated';
        this.damageFlash = 1.0;
        this.audio.playSuffocationGasp(1.0);
        this.audio.playErrorClank();
        this.phase = 'caught';
        this.safeExitPointerLock();
        this.emitHud();
        return;
      }
    } else {
      // Smoothly recover breath once outside the wardrobe
      this.oxygen = Math.min(20.0, this.oxygen + dt * 3.8);
      this.gaspTimer = 0;
    }

    // Smooth crouch height & FOV sprint kick
    const targetEye = this.hidingWardrobe ? 1.48 : this.crouching ? 1.06 : 1.66;
    this.eyeHeight = THREE.MathUtils.damp(this.eyeHeight, targetEye, 9, dt);
    const targetFov = sprinting ? 74 : this.crouching ? 64 : 68;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 7, dt);
      this.camera.updateProjectionMatrix();
    }

    // Screen shake decay
    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTime > 0) {
      this.shakeTime -= dt;
      shakeX = (Math.random() - 0.5) * 2 * this.shakeStrength;
      shakeY = (Math.random() - 0.5) * 2 * this.shakeStrength;
    }

    const bobY = moving ? Math.sin(this.headBobPhase) * (sprinting ? 0.07 : 0.042) : Math.sin(this.clockTime * 1.4) * 0.01;
    this.camera.position.set(this.playerPos.x + shakeX, this.playerBaseY + this.eyeHeight + bobY + shakeY, this.playerPos.z);

    // Subtle strafe camera roll tracked independently so yaw past ±90° never flips the horizon
    this.cameraRoll = THREE.MathUtils.damp(this.cameraRoll, -strafeIn * 0.022, 8, dt);
    _lookEuler.set(this.playerPitch, this.playerYaw, this.cameraRoll, 'YXZ');
    this.camera.quaternion.setFromEuler(_lookEuler);

    // Flashlight physical lag, battery drain when on, and passive recharge when off
    if (this.flashlightOn && this.battery > 0) {
      this.battery = Math.max(0, this.battery - dt * 0.65);
      if (this.battery <= 0) {
        this.flashlightOn = false;
        this.audio.playClick(500);
      }
    } else if (!this.flashlightOn && this.battery < 100) {
      this.battery = Math.min(100, this.battery + dt * 5.2);
    }
    this.flashlightYaw = THREE.MathUtils.damp(this.flashlightYaw, this.playerYaw, 14, dt);
    this.flashlightPitch = THREE.MathUtils.damp(this.flashlightPitch, this.playerPitch, 14, dt);
    _fwd.set(
      -Math.sin(this.flashlightYaw) * Math.cos(this.flashlightPitch),
      Math.sin(this.flashlightPitch),
      -Math.cos(this.flashlightYaw) * Math.cos(this.flashlightPitch)
    );
    this.flashlight.position.copy(this.camera.position).addScaledVector(_fwd, 0.2);
    this.flashlightTarget.position.copy(this.camera.position).addScaledVector(_fwd, 8.0);
    const lowFlicker =
      this.battery < 18 && this.flashlightOn ? (Math.sin(this.clockTime * 38) > 0.25 ? 1 : 0.15) : 1;
    this.flashlight.intensity = this.flashlightOn ? 34.0 * lowFlicker * this.settings.exposureBoost : 0;

    // Simulated Lumen flashlight bounce fill ~3.4m ahead
    this.bounceLight.position.copy(this.camera.position).addScaledVector(_fwd, 3.4);
    this.bounceLight.intensity = this.flashlightOn ? 4.6 * lowFlicker * this.settings.exposureBoost : 0.25;

    this.markExplored();
  }

  private updateDoors(dt: number): void {
    this.doors.forEach((d) => {
      const target = d.isOpen ? 1 : 0;
      d.progress = THREE.MathUtils.damp(d.progress, target, d.kind === 'door' ? 6.5 : 2.6, dt);
      if (d.kind === 'door') {
        d.pivot.rotation.y = (d.axis === 'x' ? 1 : -1) * d.progress * 1.48;
      } else if (d.kind === 'secret_bookcase') {
        // Slide heavy bookcase sideways into hidden recess
        if (d.axis === 'z') {
          d.pivot.position.z = d.baseZ - d.progress * (CELL_SIZE * 0.92);
        } else {
          d.pivot.position.x = d.baseX - d.progress * (CELL_SIZE * 0.92);
        }
      } else if (d.kind === 'secret_painting') {
        d.pivot.position.z = d.baseZ - d.progress * (CELL_SIZE * 0.94);
      } else if (d.kind === 'gate') {
        d.pivot.position.y = d.progress * (WALL_HEIGHT - 0.1);
      }
    });

    // Smoothly close/open hiding wardrobe slats
    this.wardrobes.forEach((wd) => {
      const targetOpen = this.hidingWardrobe === wd ? 0.12 : 0.0;
      wd.openAnim = THREE.MathUtils.damp(wd.openAnim, targetOpen, 8, dt);
      wd.leftDoor.rotation.y = -wd.openAnim;
      wd.rightDoor.rotation.y = wd.openAnim;
    });
  }

  private updateMonsters(dt: number): void {
    let minDist = 999;

    this.monsters.forEach((m) => {
      if (m.attackCooldown > 0) m.attackCooldown -= dt;
      const mPos = m.rig.group.position;
      // Use horizontal XZ distance (mPos.y is 0 while playerPos.y is eyeHeight ~1.66!)
      const dist = Math.hypot(mPos.x - this.playerPos.x, mPos.z - this.playerPos.z);
      minDist = Math.min(minDist, dist);

      // 1. SLEEPING: stays slumped & curled in the Biblioteca until the player passes within 2.0 meters!
      if (m.state === 'sleeping') {
        const breath = Math.sin(this.clockTime * 1.45 + m.phaseOffset);
        const twitch = Math.sin(this.clockTime * 17.5 + m.phaseOffset) > 0.94 ? Math.sin(this.clockTime * 55) * 0.14 : 0;
        m.rig.torso.position.y = 0.64 + breath * 0.045;
        m.rig.torso.rotation.set(1.06 + breath * 0.03, 0, Math.sin(this.clockTime * 0.7) * 0.04);
        m.rig.head.rotation.set(0.38 + breath * 0.06, 0.12 + twitch * 0.4, 0.18 + twitch);
        m.rig.leftArm.rotation.set(-0.22, 0.18, 0.22);
        m.rig.rightArm.rotation.set(-0.26, -0.18, -0.22);
        m.rig.leftForearm.rotation.set(-0.65, 0, 0.14);
        m.rig.rightForearm.rotation.set(-0.72, 0, -0.14);
        m.rig.leftLeg.rotation.x = -0.68;
        m.rig.rightLeg.rotation.x = -0.64;
        m.rig.leftShin.rotation.x = 1.05;
        m.rig.rightShin.rotation.x = 1.0;
        m.rig.jaw.position.y = -0.015;
        m.rig.jaw.rotation.x = 0.04 + Math.max(0, breath) * 0.05;
        const hPulse = 0.92 + Math.max(0, breath) * 0.14;
        m.rig.heart.scale.set(0.95 * hPulse, 1.48 * hPulse, 0.72 * hPulse);
        m.rig.halo.rotation.z += dt * 0.22;
        m.rig.dorsalSpines.forEach((s, idx) => {
          s.scale.y = 0.85 + Math.sin(this.clockTime * 1.45 + idx * 0.4) * 0.08;
        });
        m.rig.eyeLight.intensity = 1.85 + (breath * 0.5 + 0.5) * 1.05;
        m.rig.veinMat.emissiveIntensity = 0.6 + (breath * 0.5 + 0.5) * 0.45;
        m.rig.eyeMat.emissiveIntensity = 1.2 + (breath * 0.5 + 0.5) * 0.7;
        m.rig.throatMat.emissiveIntensity = 0.4;
        m.rig.cloakParts.forEach((p, idx) => {
          p.rotation.x = 0.08 + Math.sin(this.clockTime * 1.05 + idx) * 0.05;
        });

        if (!this.hidingWardrobe && dist <= 2.0) {
          m.state = 'chase';
          m.awakeTimer = 25.0;
          m.searchTimer = 6.0;
          m.targetPos.copy(this.playerPos);
          this.audio.playWakeScreech();
          this.triggerShake(0.75, 0.1);
          this.setStatus(`¡${m.name} se ha despertado! Aguanta 25 segundos o escóndete.`);
        }
        return;
      }

      // 2. RETURNING TO SLEEP in the Biblioteca after player survives the 25-second chase
      if (m.state === 'returning') {
        m.searchTimer -= dt;
        _vecA.subVectors(m.homePos, mPos);
        _vecA.y = 0;
        const hDist = _vecA.length();
        if (hDist <= 0.85 || m.searchTimer <= 0) {
          mPos.copy(m.homePos);
          m.state = 'sleeping';
          m.awakeTimer = 0;
          this.setStatus(`${m.name} ha regresado a la Biblioteca y se ha dormido.`);
          return;
        }
        _vecA.divideScalar(hDist);
        const rSpeed = 3.2;
        const nx = mPos.x + _vecA.x * rSpeed * dt;
        const nz = mPos.z + _vecA.z * rSpeed * dt;
        if (!this.isSolidAt(nx, mPos.z, 0.34)) mPos.x = nx;
        if (!this.isSolidAt(mPos.x, nz, 0.34)) mPos.z = nz;
        const targetYaw = Math.atan2(_vecA.x, _vecA.z);
        m.rig.group.rotation.y = THREE.MathUtils.damp(m.rig.group.rotation.y, targetYaw, 6, dt);

        const rt = this.clockTime * 4.8 + m.phaseOffset;
        // Limping dragging gait returning to sleep
        m.rig.leftLeg.rotation.x = Math.sin(rt) * 0.42;
        m.rig.rightLeg.rotation.x = -Math.sin(rt) * 0.28;
        m.rig.leftShin.rotation.x = Math.max(0, -Math.sin(rt)) * 0.45 + 0.15;
        m.rig.rightShin.rotation.x = Math.max(0, Math.sin(rt)) * 0.35 + 0.28;
        m.rig.torso.rotation.set(0.38, 0, Math.sin(rt) * 0.09);
        m.rig.torso.position.y = 1.1 + Math.sin(rt) * 0.06;
        m.rig.head.rotation.set(0.18, 0, -0.14);
        m.rig.leftArm.rotation.set(-0.35 + Math.sin(rt) * 0.12, 0, 0.12);
        m.rig.rightArm.rotation.set(-0.2 - Math.sin(rt) * 0.1, 0, -0.16);
        m.rig.leftForearm.rotation.set(-0.35, 0, 0);
        m.rig.rightForearm.rotation.set(-0.22, 0, 0);
        m.rig.jaw.rotation.x = 0.12;
        m.rig.halo.rotation.z += dt * 0.5;
        m.rig.eyeLight.intensity = 3.2;
        m.rig.veinMat.emissiveIntensity = 1.1;
        m.rig.eyeMat.emissiveIntensity = 2.0;
        m.rig.throatMat.emissiveIntensity = 0.7;
        return;
      }

      // 3. AWAKE HUNT (25-second countdown before going back to sleep!)
      // During the Exterior Bridge Finale, never sleep/return — sprint straight after player across bridge!
      if (this.escapeActive) {
        m.state = 'chase';
        m.awakeTimer = 99;
        // Guide cleanly through the open front doorway center before tracking player directly on the bridge
        if (mPos.z < this.bridgeStartZ - 0.5 && this.playerPos.z > this.bridgeStartZ - 2.0) {
          m.targetPos.set(this.bridgeX, 0, this.bridgeStartZ + 0.5);
        } else {
          m.targetPos.set(this.playerPos.x, 0, this.playerPos.z);
        }
      } else {
        m.awakeTimer = Math.max(0, m.awakeTimer - dt);
        if (m.awakeTimer <= 0) {
          m.state = 'returning';
          m.targetPos.copy(m.homePos);
          m.searchTimer = 7.0;
          this.setStatus(`Aguantaste 25 s. ${m.name} se retira a dormir...`);
          return;
        }

        const canSee =
          !this.hidingWardrobe &&
          dist < (this.flashlightOn ? 20.0 : 11.5) &&
          this.hasLineOfSight(mPos.x, mPos.z, this.playerPos.x, this.playerPos.z);

        if (canSee) {
          m.state = 'chase';
          m.targetPos.copy(this.playerPos);
          m.searchTimer = 5.5;
        } else if (m.state === 'chase') {
          m.searchTimer -= dt;
          if (m.searchTimer <= 0) {
            m.state = 'search';
            m.searchTimer = 3.0;
          }
        } else if (m.state === 'search' || m.state === 'suspicious') {
          m.searchTimer -= dt;
          if (m.searchTimer <= 0) {
            m.state = 'chase';
            if (!this.hidingWardrobe) {
              m.targetPos.copy(this.playerPos);
            } else {
              m.targetPos.copy(m.waypoints[m.wpIndex]);
              m.wpIndex = (m.wpIndex + 1) % m.waypoints.length;
            }
            m.searchTimer = 4.0;
          }
        }
      }

      // Move toward target with smooth axis-sliding wall collision so it never stalls on corners
      _vecA.subVectors(m.targetPos, mPos);
      _vecA.y = 0;
      const tDist = _vecA.length();
      const speed = this.escapeActive ? 4.75 : m.state === 'chase' ? 4.25 : m.baseSpeed * 1.15;

      if (tDist > 0.25) {
        _vecA.divideScalar(tDist);
        const nx = mPos.x + _vecA.x * speed * dt;
        const nz = mPos.z + _vecA.z * speed * dt;
        let moved = false;
        if (!this.isSolidAt(nx, mPos.z, 0.34)) {
          mPos.x = nx;
          moved = true;
        }
        if (!this.isSolidAt(mPos.x, nz, 0.34)) {
          mPos.z = nz;
          moved = true;
        }
        if (!moved) {
          m.searchTimer -= dt * 1.4;
        }
        const targetYaw = Math.atan2(_vecA.x, _vecA.z);
        m.rig.group.rotation.y = THREE.MathUtils.damp(m.rig.group.rotation.y, targetYaw, 6, dt);
      }

      // Procedural horror monster animation (articulated spider-sprint, elbow/knee drive, heart pulse, crimson flare)
      const isChase = m.state === 'chase';
      const t = this.clockTime * (isChase ? 11.4 : 5.8) + m.phaseOffset;
      const stride = Math.sin(t);
      const strideOpp = -stride;
      m.rig.leftLeg.rotation.x = stride * (isChase ? 0.62 : 0.45);
      m.rig.rightLeg.rotation.x = strideOpp * (isChase ? 0.62 : 0.45);
      m.rig.leftShin.rotation.x = Math.max(0, -stride) * (isChase ? 0.78 : 0.45) + 0.12;
      m.rig.rightShin.rotation.x = Math.max(0, -strideOpp) * (isChase ? 0.78 : 0.45) + 0.12;

      m.rig.torso.rotation.set(
        isChase ? 0.46 + Math.sin(t * 2) * 0.05 : 0.24,
        stride * (isChase ? 0.16 : 0.08),
        stride * (isChase ? 0.08 : 0.04)
      );
      m.rig.torso.position.y = 1.18 + Math.abs(Math.sin(t)) * (isChase ? 0.12 : 0.07);

      // Driving upper arms + bent slashing forearms
      m.rig.leftArm.rotation.set(
        isChase ? -1.28 + stride * 0.34 : -0.5 + stride * 0.18,
        isChase ? 0.22 : 0.06,
        isChase ? 0.28 : 0.14
      );
      m.rig.rightArm.rotation.set(
        isChase ? -1.28 + strideOpp * 0.34 : -0.5 + strideOpp * 0.18,
        isChase ? -0.22 : -0.06,
        isChase ? -0.28 : -0.14
      );
      m.rig.leftForearm.rotation.set(isChase ? -0.78 - Math.abs(stride) * 0.32 : -0.45, 0, -0.15);
      m.rig.rightForearm.rotation.set(isChase ? -0.78 - Math.abs(strideOpp) * 0.32 : -0.45, 0, 0.15);

      // Unnerving twitching head tilt & screaming double-hinged jaw
      const twitch = isChase ? Math.sin(this.clockTime * 27) * 0.11 + Math.sin(this.clockTime * 43) * 0.05 : 0;
      m.rig.head.rotation.set(isChase ? -0.26 : -0.08, stride * 0.12, Math.sin(t * 0.8) * 0.12 + twitch);
      m.rig.jaw.position.y = -0.015 - (isChase ? 0.085 + Math.abs(Math.sin(this.clockTime * 16)) * 0.06 : 0.02);
      m.rig.jaw.rotation.x = isChase ? 0.34 + Math.abs(Math.sin(this.clockTime * 18)) * 0.2 : 0.06;

      // Hammering crimson heart, flaring dorsal spines, spinning halo & billowing cloak
      const beat = 1.0 + Math.abs(Math.sin(this.clockTime * (isChase ? 9.5 : 3.8))) * (isChase ? 0.26 : 0.14);
      m.rig.heart.scale.set(0.95 * beat, 1.48 * beat, 0.72 * beat);
      m.rig.halo.rotation.z += dt * (isChase ? 2.4 : 0.75);
      m.rig.dorsalSpines.forEach((s, idx) => {
        s.scale.y = (isChase ? 1.18 : 1.0) + Math.sin(this.clockTime * (isChase ? 12 : 4) + idx) * 0.12;
      });
      m.rig.cloakParts.forEach((p, idx) => {
        p.rotation.x = (isChase ? 0.45 : 0.24) + Math.sin(this.clockTime * (isChase ? 8.5 : 3.6) + idx * 0.7) * 0.22;
      });
      const pulse = 0.82 + Math.sin(this.clockTime * (isChase ? 13 : 4.5) + m.phaseOffset) * 0.26;
      m.rig.eyeLight.intensity = (isChase ? 14.5 : 8.5) * pulse;
      m.rig.veinMat.emissiveIntensity = (isChase ? 4.4 : 2.9) * pulse;
      m.rig.eyeMat.emissiveIntensity = (isChase ? 5.8 : 3.8) * pulse;
      m.rig.throatMat.emissiveIntensity = isChase ? 2.8 * pulse : 1.1;

      // Nearby stomp shake
      if (dist < 7.5) {
        m.stepTimer += dt;
        if (m.stepTimer > (isChase ? 0.36 : 0.72)) {
          m.stepTimer = 0;
          this.triggerShake(0.18, Math.max(0.014, (7.5 - dist) * 0.009));
        }
      }

      // Lethal 3D rendered jumpscare catch & instant kill check (using horizontal XZ distance!)
      if (!this.hidingWardrobe && dist < 1.5 && m.attackCooldown <= 0) {
        m.attackCooldown = 2.0;
        this.health = 0;
        this.damageFlash = 1.0;
        this.caughtReason = 'monster';
        this.jumpscareMonster = m;
        this.jumpscareTimer = 1.75;
        this.phase = 'jumpscare';
        this.audio.playJumpscare();
        this.triggerShake(1.75, 0.2);
        this.safeExitPointerLock();
        this.emitHud();
        return;
      }
    });

    const isAnyAwake = this.monsters.some((m) => m.state !== 'sleeping' && m.state !== 'returning');
    const isAnyChasing = this.monsters.some((m) => m.state === 'chase');
    const targetFear = isAnyAwake
      ? Math.min(1, Math.max(0, (14 - minDist) / 11) + (isAnyChasing ? 0.38 : 0.12))
      : Math.min(0.32, Math.max(0, (5.5 - minDist) / 5.5) * 0.32);
    this.fearLevel = THREE.MathUtils.damp(this.fearLevel, targetFear, 3.5, dt);
  }

  private updateFinaleCutscene(dt: number): void {
    const prevT = this.finaleCutsceneTimer;
    this.finaleCutsceneTimer += dt;
    const t = this.finaleCutsceneTimer;
    const m = this.monsters[0];
    const exitPos = cellToWorld(EXIT_CELL.cx, EXIT_CELL.cz);
    const lobbyMonsterPos = cellToWorld(10, 13);

    // Act 1 (0..1.05s): Grand double front doors swing wide open revealing the misty bridge
    if (t < 1.05) {
      this.fearLevel = THREE.MathUtils.damp(this.fearLevel, 0.35, 3, dt);
      this.camera.position.set(exitPos.x + Math.sin(t * 1.5) * 0.18, 1.85, exitPos.z - 4.4 + t * 0.45);
      this.camera.lookAt(exitPos.x, 1.65, exitPos.z + 5.5);
      this.flashlight.position.copy(this.camera.position);
      this.flashlightTarget.position.set(exitPos.x, 1.4, exitPos.z + 9);
      this.jumpscareLight.intensity = 0;
      return;
    }

    // Act 2 (1.05..2.85s): Cut to El Huésped Escarlata waking up violently in the Biblioteca!
    if (t < 2.85) {
      if (prevT < 1.05) {
        this.audio.playWakeScreech();
        this.triggerShake(1.4, 0.1);
        if (m) {
          m.rig.group.position.copy(m.homePos);
          m.rig.group.rotation.set(0, -0.35, 0);
          m.state = 'chase';
        }
      }
      const p = THREE.MathUtils.clamp((t - 1.05) / 1.5, 0, 1);
      this.fearLevel = THREE.MathUtils.damp(this.fearLevel, 0.92, 4, dt);
      if (m) {
        const mp = m.rig.group.position;
        m.rig.torso.position.y = THREE.MathUtils.lerp(0.64, 1.24, p);
        m.rig.torso.rotation.set(THREE.MathUtils.lerp(1.06, -0.1, p), 0, Math.sin(t * 20) * 0.06);
        m.rig.head.rotation.set(THREE.MathUtils.lerp(0.4, -0.25, p), 0, Math.sin(t * 26) * 0.12);
        m.rig.jaw.position.y = -0.015 - p * 0.12;
        m.rig.jaw.rotation.x = 0.08 + p * 0.65;
        m.rig.leftArm.rotation.set(-1.35 * p, 0, 0.35 * p);
        m.rig.rightArm.rotation.set(-1.35 * p, 0, -0.35 * p);
        m.rig.leftForearm.rotation.set(-0.55 * p, 0, -0.2);
        m.rig.rightForearm.rotation.set(-0.55 * p, 0, 0.2);
        m.rig.leftLeg.rotation.x = THREE.MathUtils.lerp(-0.68, 0, p);
        m.rig.rightLeg.rotation.x = THREE.MathUtils.lerp(-0.64, 0, p);
        m.rig.leftShin.rotation.x = THREE.MathUtils.lerp(1.05, 0.08, p);
        m.rig.rightShin.rotation.x = THREE.MathUtils.lerp(1.0, 0.08, p);
        m.rig.eyeLight.intensity = 12 + p * 10;
        m.rig.eyeMat.emissiveIntensity = 5 + p * 4;
        m.rig.veinMat.emissiveIntensity = 3.5 + p * 2.5;
        m.rig.throatMat.emissiveIntensity = 2.5 + p * 2.5;
        m.rig.halo.rotation.z += dt * 5.0;

        this.jumpscareLight.position.set(mp.x - 0.6, 2.2, mp.z + 1.6);
        this.jumpscareLight.intensity = 14 + Math.sin(t * 36) * 5;
        const distCam = THREE.MathUtils.lerp(3.6, 2.05, p);
        this.camera.position.set(mp.x - 0.7 + Math.sin(t * 32) * 0.04, 1.65 + p * 0.55, mp.z + distCam);
        this.camera.lookAt(mp.x, 1.65 + p * 0.45, mp.z);
        this.flashlight.position.copy(this.camera.position);
        this.flashlightTarget.position.set(mp.x, 1.9, mp.z);
      }
      return;
    }

    // Act 3 (2.85..3.95s): Cut to Vestíbulo as El Huésped Escarlata appears chasing right behind you!
    if (t < 3.95) {
      if (prevT < 2.85) {
        this.audio.playJumpscare();
        this.damageFlash = 0.7;
        if (m) {
          m.rig.group.position.set(this.bridgeX, 0, lobbyMonsterPos.z + 1.2);
          m.rig.group.rotation.set(0, 0, 0); // Facing South (+Z) straight at the open front doors!
          m.state = 'chase';
        }
      }
      if (m) {
        const mp = m.rig.group.position;
        this.jumpscareLight.position.set(mp.x, 2.3, mp.z + 1.5);
        this.jumpscareLight.intensity = 16;
        this.camera.position.set(this.bridgeX + Math.sin(t * 25) * 0.05, 1.9, exitPos.z - 2.2);
        this.camera.lookAt(mp.x, 1.85, mp.z);
      }
      return;
    }

    // Hand control straight back to the player facing South out onto the exterior bridge!
    this.jumpscareLight.intensity = 0;
    this.jumpscareRimLight.intensity = 0;
    this.escapeActive = true;
    this.stamina = 100;
    this.flashlightOn = true;
    this.playerPos.set(this.bridgeX, this.eyeHeight, exitPos.z - 0.6);
    this.playerYaw = Math.PI; // Facing South (+Z) out across the suspension bridge!
    this.playerPitch = -0.04;
    this.cameraRoll = 0;
    this.flashlightYaw = Math.PI;
    this.flashlightPitch = -0.04;
    if (m) {
      m.rig.group.position.set(this.bridgeX, 0, lobbyMonsterPos.z + 0.8);
      m.state = 'chase';
      m.awakeTimer = 99;
      m.attackCooldown = 0;
    }
    this.phase = 'playing';
    this.setStatus('¡El Huésped Escarlata viene tras de ti! Corre por el puente y activa la palanca.');
    this.safeRequestPointerLock();
    this.emitHud();
  }

  private updateBridgeCollapse(dt: number): void {
    this.collapseTimer += dt;
    const t = this.collapseTimer;
    this.fearLevel = Math.max(0.25, 1.0 - t * 0.2);

    // Position cinematic camera on the safe cliff looking back down the collapsing bridge!
    this.camera.position.set(
      this.bridgeX - 2.2 + Math.sin(t * 28) * 0.08 * Math.max(0, 1 - t / 3.2),
      2.65 + Math.cos(t * 22) * 0.06 * Math.max(0, 1 - t / 3.2),
      this.bridgeEndZ + 4.8
    );
    this.camera.lookAt(this.bridgeX, -1.6 - Math.min(3.0, t * 0.8), this.bridgeStartZ + 14.0);
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 64, 4, dt);
    this.camera.updateProjectionMatrix();

    // Cascade timber planks falling & spinning down into the crimson abyss
    this.bridgeSegments.forEach((seg) => {
      if (t > seg.delay) {
        const ft = t - seg.delay;
        seg.group.position.y = seg.baseY - 0.5 * 14.5 * ft * ft;
        seg.group.rotation.x += seg.rx * dt;
        seg.group.rotation.z += seg.rz * dt;
        if (seg.group.position.y < -18) {
          seg.group.visible = false;
        }
      }
    });

    if (this.bridgeChainsGroup && t > 0.25) {
      const ct = t - 0.25;
      this.bridgeChainsGroup.position.y = -0.5 * 10.5 * ct * ct;
      if (this.bridgeChainsGroup.position.y < -18) {
        this.bridgeChainsGroup.visible = false;
      }
    }

    // Plunge El Huésped Escarlata screaming down into the abyss as the bridge snaps beneath her!
    const m = this.monsters[0];
    if (m) {
      const mp = m.rig.group.position;
      // Ensure she is dramatically visible mid-bridge when the planks give way
      if (t < 0.08 && mp.z < this.bridgeStartZ + 10) {
        mp.set(this.bridgeX, 0, this.bridgeEndZ - 11.5);
      }
      if (t > 0.12) {
        this.monsterFallVel += 15.0 * dt;
        this.monsterFallY -= this.monsterFallVel * dt;
        mp.y = this.monsterFallY;
        m.rig.torso.rotation.set(-0.35 + Math.sin(t * 20) * 0.2, 0, Math.sin(t * 16) * 0.2);
        m.rig.leftArm.rotation.set(-2.3 + Math.sin(t * 28) * 0.3, 0, 0.5);
        m.rig.rightArm.rotation.set(-2.3 - Math.sin(t * 28) * 0.3, 0, -0.5);
        m.rig.jaw.rotation.x = 0.85;
        m.rig.eyeLight.intensity = Math.max(0, 14 - t * 3.8);
      }
    }

    if (t >= 3.65) {
      this.phase = 'victory';
      this.audio.playKeyChime();
      this.safeExitPointerLock();
      if (this.bestTimeSeconds === null || this.elapsedSeconds < this.bestTimeSeconds) {
        this.bestTimeSeconds = Math.round(this.elapsedSeconds);
        try {
          localStorage.setItem('hotel_carmesi_best_time', String(this.bestTimeSeconds));
        } catch {
          // ignore
        }
      }
      this.emitHud();
    }
  }

  private updateJumpscare(dt: number): void {
    this.jumpscareTimer -= dt;
    const progress = THREE.MathUtils.clamp(1 - this.jumpscareTimer / 1.75, 0, 1);
    this.fearLevel = 1.0;
    this.damageFlash = Math.max(this.damageFlash, 0.4 + Math.abs(Math.sin(this.clockTime * 38)) * 0.6);

    const m = this.jumpscareMonster;
    if (m) {
      // Lunge smoothly then violently from 1.38m straight into 0.56m of the camera lens
      _fwd.set(-Math.sin(this.playerYaw), 0, -Math.cos(this.playerYaw)).normalize();
      _right.set(Math.cos(this.playerYaw), 0, -Math.sin(this.playerYaw)).normalize();
      const ease = 1 - Math.pow(1 - Math.min(1, progress * 1.4), 3);
      const lungePulse = Math.sin(this.clockTime * 34) * 0.045;
      const lungeDist = THREE.MathUtils.lerp(1.38, 0.58, ease) + lungePulse;
      const mPos = m.rig.group.position;
      mPos.set(
        this.camera.position.x + _fwd.x * lungeDist,
        this.camera.position.y - 2.38,
        this.camera.position.z + _fwd.z * lungeDist
      );
      m.rig.group.rotation.set(0, Math.atan2(-_fwd.x, -_fwd.z), 0);

      // Dual strobe key + stark white rim flash so every fang, rib, antler & claw pops in 3D
      const strobe = Math.sin(this.clockTime * 56);
      this.jumpscareLight.position.set(
        this.camera.position.x + _fwd.x * 0.36 + _right.x * 0.14,
        this.camera.position.y + 0.08,
        this.camera.position.z + _fwd.z * 0.36 + _right.z * 0.14
      );
      this.jumpscareLight.intensity = 18 + strobe * 11;

      this.jumpscareRimLight.position.set(
        mPos.x + _fwd.x * 0.72 - _right.x * 0.35,
        this.camera.position.y + 0.65,
        mPos.z + _fwd.z * 0.72 - _right.z * 0.35
      );
      this.jumpscareRimLight.intensity = strobe > 0.35 ? 24 : 5.5;

      // Wild unhinged screaming jaw, claw grab framing both edges of the lens, violent twitching head
      m.rig.torso.rotation.set(0.24, Math.sin(this.clockTime * 28) * 0.08, Math.sin(this.clockTime * 32) * 0.09);
      m.rig.torso.position.y = 1.18 + Math.sin(this.clockTime * 40) * 0.04;
      m.rig.head.rotation.set(
        Math.sin(this.clockTime * 48) * 0.14,
        Math.sin(this.clockTime * 38) * 0.12,
        Math.sin(this.clockTime * 44) * 0.28
      );
      m.rig.jaw.position.y = -0.11 - Math.abs(Math.sin(this.clockTime * 28)) * 0.08;
      m.rig.jaw.rotation.x = 0.62 + Math.abs(Math.sin(this.clockTime * 34)) * 0.3;

      // Grab pose: claws sweep wide then snap inward toward the player's face
      const grab = Math.min(1, progress * 2.2);
      m.rig.leftArm.rotation.set(-1.72 + Math.sin(this.clockTime * 32) * 0.18, 0.32 * grab, 0.36 - grab * 0.18);
      m.rig.rightArm.rotation.set(-1.72 - Math.sin(this.clockTime * 32) * 0.18, -0.32 * grab, -0.36 + grab * 0.18);
      m.rig.leftForearm.rotation.set(-0.42 - grab * 0.45, 0.28, -0.22);
      m.rig.rightForearm.rotation.set(-0.42 - grab * 0.45, -0.28, 0.22);

      m.rig.halo.rotation.z += dt * 7.5;
      m.rig.heart.scale.setScalar(1.35 + Math.abs(Math.sin(this.clockTime * 24)) * 0.35);
      m.rig.veinMat.emissiveIntensity = 5.2 + Math.abs(strobe) * 2.2;
      m.rig.eyeMat.emissiveIntensity = 7.5 + Math.abs(strobe) * 3.0;
      m.rig.throatMat.emissiveIntensity = 4.6;
      m.rig.eyeLight.intensity = 18.0;

      // Violent camera shake + smash zoom (FOV 68 -> 38) locking onto her eyes and fangs
      const shakeMag = THREE.MathUtils.lerp(0.22, 0.1, progress);
      const sx = (Math.random() - 0.5) * shakeMag;
      const sy = (Math.random() - 0.5) * shakeMag;
      this.camera.position.set(this.playerPos.x + sx, this.eyeHeight + sy, this.playerPos.z);
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 38, 11, dt);
      this.camera.updateProjectionMatrix();
      this.camera.lookAt(mPos.x, this.camera.position.y + 0.05, mPos.z);
      this.camera.rotateZ(Math.sin(this.clockTime * 46) * 0.09);
    }

    if (this.jumpscareTimer <= 0) {
      this.jumpscareLight.intensity = 0;
      this.jumpscareRimLight.intensity = 0;
      this.phase = 'caught';
      this.emitHud();
    }
  }

  private notifyF2Sound(pos: THREE.Vector3, loudness: number): void {
    this.f2NoiseLevel = Math.max(this.f2NoiseLevel, loudness);
    if (!this.f2ListenerRig || this.hidingWardrobe) return;
    const dist = Math.hypot(pos.x - this.f2ListenerPos.x, pos.z - this.f2ListenerPos.z);
    const hearingRange = loudness >= 0.9 ? 26.0 : 12.5;
    if (dist <= hearingRange) {
      this.f2ListenerState = loudness >= 0.9 ? 'chase' : 'investigate';
      this.f2ListenerTarget.set(pos.x, SECOND_FLOOR_Y, pos.z);
      this.f2ListenerAlertTimer = loudness >= 0.9 ? 6.5 : 4.2;
      this.audio.playWakeScreech();
    }
  }

  private updateF2Listener(dt: number): void {
    const rig = this.f2ListenerRig;
    if (!rig) return;
    if (this.f2ListenerAttackCooldown > 0) this.f2ListenerAttackCooldown -= dt;

    const playerOnF2 = this.playerPos.z <= STAIR_BOUNDS.topZ;
    const distXZ = Math.hypot(this.f2ListenerPos.x - this.playerPos.x, this.f2ListenerPos.z - this.playerPos.z);

    // Blind acoustic monster NEVER sleeps; chases ONLY when hearing noise (or direct physical bump!)
    if (playerOnF2 && !this.hidingWardrobe && distXZ < 0.98) {
      this.f2ListenerState = 'chase';
      this.f2ListenerTarget.set(this.playerPos.x, SECOND_FLOOR_Y, this.playerPos.z);
      this.f2ListenerAlertTimer = 3.5;
    }

    if (this.f2ListenerState === 'investigate' || this.f2ListenerState === 'chase') {
      this.f2ListenerAlertTimer -= dt;
      if (this.f2ListenerAlertTimer <= 0) {
        this.f2ListenerState = 'patrol';
        const wp = cellToWorld(F2_LISTENER_WAYPOINTS[this.f2ListenerWp][0], F2_LISTENER_WAYPOINTS[this.f2ListenerWp][1]);
        this.f2ListenerTarget.set(wp.x, SECOND_FLOOR_Y, wp.z);
      }
    }

    _vecA.set(this.f2ListenerTarget.x - this.f2ListenerPos.x, 0, this.f2ListenerTarget.z - this.f2ListenerPos.z);
    const tDist = _vecA.length();
    const speed = this.f2ListenerState === 'chase' ? 4.45 : this.f2ListenerState === 'investigate' ? 2.95 : 2.15;

    if (tDist < 0.65) {
      if (this.f2ListenerState === 'patrol') {
        this.f2ListenerWp = (this.f2ListenerWp + 1) % F2_LISTENER_WAYPOINTS.length;
        const wp = cellToWorld(F2_LISTENER_WAYPOINTS[this.f2ListenerWp][0], F2_LISTENER_WAYPOINTS[this.f2ListenerWp][1]);
        this.f2ListenerTarget.set(wp.x, SECOND_FLOOR_Y, wp.z);
      } else {
        this.f2ListenerAlertTimer = Math.min(this.f2ListenerAlertTimer, 1.2);
      }
    } else {
      _vecA.divideScalar(tDist);
      const nx = this.f2ListenerPos.x + _vecA.x * speed * dt;
      const nz = this.f2ListenerPos.z + _vecA.z * speed * dt;
      if (nz <= STAIR_BOUNDS.topZ - 0.6) {
        if (!this.isSolidAt(nx, this.f2ListenerPos.z, 0.36)) this.f2ListenerPos.x = nx;
        if (!this.isSolidAt(this.f2ListenerPos.x, nz, 0.36)) this.f2ListenerPos.z = nz;
      } else {
        // Keep monster strictly on Floor 2
        this.f2ListenerWp = (this.f2ListenerWp + 1) % F2_LISTENER_WAYPOINTS.length;
        const wp = cellToWorld(F2_LISTENER_WAYPOINTS[this.f2ListenerWp][0], F2_LISTENER_WAYPOINTS[this.f2ListenerWp][1]);
        this.f2ListenerTarget.set(wp.x, SECOND_FLOOR_Y, wp.z);
      }
      const targetYaw = Math.atan2(_vecA.x, _vecA.z);
      rig.group.rotation.y = THREE.MathUtils.damp(rig.group.rotation.y, targetYaw, 6, dt);
    }

    rig.group.position.copy(this.f2ListenerPos);

    // Chilling remastered hunched acoustic-hunter stride & sonar animation
    const hunting = this.f2ListenerState === 'chase';
    const listening = this.f2ListenerState === 'investigate';
    const animRate = hunting ? 11.4 : listening ? 6.0 : 4.1;
    const t = this.clockTime * animRate;
    const stride = Math.sin(t);
    const strideOpp = -stride;

    // Asymmetric stalking gait & vertical bob
    rig.pelvis.position.y = 1.06 - (hunting ? 0.14 : listening ? 0.06 : 0.02) + Math.abs(Math.sin(t)) * (hunting ? 0.09 : 0.045);
    rig.pelvis.rotation.set(hunting ? 0.14 : 0.04, Math.sin(t * 0.5) * 0.09, stride * (hunting ? 0.07 : 0.04));

    rig.leftLeg.rotation.x = stride * (hunting ? 0.62 : 0.34) - (hunting ? 0.18 : 0.04);
    rig.rightLeg.rotation.x = strideOpp * (hunting ? 0.62 : 0.34) - (hunting ? 0.18 : 0.04);
    rig.leftShin.rotation.x = Math.max(0, strideOpp) * (hunting ? 0.68 : 0.44) + (hunting ? 0.22 : 0.12);
    rig.rightShin.rotation.x = Math.max(0, stride) * (hunting ? 0.68 : 0.44) + (hunting ? 0.22 : 0.12);

    // Hunched ribcage heave + subtle predatory sway
    const breath = Math.sin(this.clockTime * (hunting ? 9.5 : listening ? 4.2 : 2.1));
    rig.torso.rotation.set(
      (hunting ? 0.52 : listening ? 0.38 : 0.28) + breath * 0.035,
      Math.sin(t * 0.5) * (hunting ? 0.12 : 0.08),
      stride * (hunting ? 0.09 : 0.05)
    );

    // Eerie twitchy sonar head-tilts (aiming twin acoustic dishes toward sounds!)
    const twitch = Math.sin(this.clockTime * 19.7) * Math.sin(this.clockTime * 3.1) > 0.78 ? 0.14 : 0;
    const scanYaw = hunting
      ? Math.sin(this.clockTime * 7.5) * 0.16
      : listening
        ? Math.sin(this.clockTime * 3.2) * 0.58 + twitch
        : Math.sin(this.clockTime * 1.45) * 0.42;
    const listenTilt = hunting
      ? Math.sin(this.clockTime * 11.2) * 0.14
      : listening
        ? Math.sin(this.clockTime * 2.4) * 0.38 + twitch * 0.9
        : Math.sin(this.clockTime * 1.1) * 0.24;

    rig.neck.rotation.set(hunting ? -0.24 : listening ? 0.1 : 0.04, scanYaw * 0.35, listenTilt * 0.25);
    rig.head.rotation.set(
      (hunting ? -0.32 : listening ? -0.04 : -0.1) + breath * 0.04,
      scanYaw * 0.65,
      listenTilt * 0.75
    );

    // Unhinging jaw rotation + vertical drop exposing needle teeth!
    const jawFlutter = hunting ? Math.abs(Math.sin(this.clockTime * 22)) * 0.18 : 0;
    rig.jaw.position.y = -0.01 - (hunting ? 0.06 + jawFlutter * 0.12 : listening ? 0.025 : 0.008);
    rig.jaw.rotation.x = hunting
      ? 0.56 + jawFlutter
      : listening
        ? 0.22 + Math.sin(this.clockTime * 4.5) * 0.06
        : 0.08 + Math.max(0, breath) * 0.05;

    // Ears flare outward & tremble when detecting sound
    const earScale = hunting ? 1.18 + Math.sin(this.clockTime * 24) * 0.05 : listening ? 1.12 + Math.sin(this.clockTime * 12) * 0.03 : 1.0;
    rig.leftEar.scale.setScalar(earScale);
    rig.rightEar.scale.setScalar(earScale);
    rig.leftEar.rotation.y = 0.45 + (listening || hunting ? 0.18 : Math.sin(this.clockTime * 2.6) * 0.12);
    rig.rightEar.rotation.y = -0.45 - (listening || hunting ? 0.18 : Math.sin(this.clockTime * 2.6) * 0.12);

    // Expanding acoustic sonar pulse rings around both ear cavities
    rig.earRings.forEach((er, idx) => {
      const rate = hunting ? 2.1 : listening ? 1.25 : 0.45;
      const p = (this.clockTime * rate + er.phase) % 1;
      const maxOpacity = hunting ? 0.65 : listening ? 0.4 : 0.11;
      er.mesh.scale.setScalar(1.0 + p * (hunting ? 2.2 : listening ? 1.65 : 1.0));
      er.mesh.position.x = (idx < 2 ? -1 : 1) * (0.2 + p * (hunting ? 0.34 : 0.2));
      er.mat.opacity = (1 - p) * (1 - p) * maxOpacity;
      er.mat.color.setHex(hunting ? 0xff2238 : listening ? 0xf59e0b : 0xb83848);
    });

    // Reaching elongated arms, trembling shoulders & grasping clawed hands
    const reachL = hunting ? -1.18 + stride * 0.34 : listening ? -0.68 + Math.sin(this.clockTime * 3.8) * 0.12 : -0.42 + stride * 0.18;
    const reachR = hunting ? -1.18 + strideOpp * 0.34 : listening ? -0.68 - Math.sin(this.clockTime * 3.8) * 0.12 : -0.42 + strideOpp * 0.18;
    rig.leftShoulder.rotation.set(hunting ? 0.2 : 0, 0, hunting ? -0.14 : 0.04);
    rig.rightShoulder.rotation.set(hunting ? 0.2 : 0, 0, hunting ? 0.14 : -0.04);
    rig.leftArm.rotation.set(reachL, 0, 0.22 + (hunting ? 0.14 : 0));
    rig.rightArm.rotation.set(reachR, 0, -0.22 - (hunting ? 0.14 : 0));
    rig.leftForearm.rotation.x = hunting ? -0.34 + strideOpp * 0.18 : -0.58;
    rig.rightForearm.rotation.x = hunting ? -0.34 + stride * 0.18 : -0.58;
    rig.leftHand.rotation.x = hunting ? -0.28 + Math.sin(this.clockTime * 18) * 0.15 : 0.12;
    rig.rightHand.rotation.x = hunting ? -0.28 - Math.sin(this.clockTime * 18) * 0.15 : 0.12;

    // Billowing tattered burial shroud strips
    rig.shroudStrips.forEach((strip, idx) => {
      const swayBase = hunting ? 0.56 : listening ? 0.26 : 0.18;
      strip.rotation.x = (idx < 4 ? swayBase : -0.12) + Math.sin(t * 0.8 + idx * 1.1) * (hunting ? 0.24 : 0.08);
      strip.rotation.z = Math.sin(this.clockTime * (hunting ? 7.0 : 2.1) + idx) * (hunting ? 0.12 : 0.05);
    });

    // Subtle dorsal spine shudder & beating arterial heart core
    const heartBeat = Math.pow(Math.max(0, Math.sin(this.clockTime * (hunting ? 11.5 : listening ? 6.5 : 3.6))), 3);
    rig.chestCore.scale.set(0.92 + heartBeat * 0.22, 1.22 + heartBeat * 0.18, 0.92 + heartBeat * 0.24);
    rig.dorsalSpines.forEach((sp, idx) => {
      sp.scale.y = 1.0 + heartBeat * (hunting ? 0.28 : 0.1) + Math.sin(this.clockTime * 6 + idx) * 0.04;
    });

    // Dynamic glow & chest rim-lighting illuminating the monster's own terrifying ribs & skull
    rig.earGlowMat.emissiveIntensity = hunting ? 3.4 + heartBeat * 1.4 : listening ? 2.0 + heartBeat * 0.6 : 0.65 + heartBeat * 0.25;
    rig.throatMat.emissiveIntensity = hunting ? 2.4 + heartBeat * 1.0 : listening ? 1.1 : 0.45;
    rig.chestMat.emissiveIntensity = hunting ? 4.4 + heartBeat * 2.0 : 1.7 + heartBeat * 1.1;
    rig.chestLight.intensity = hunting ? 10.5 + heartBeat * 4.5 : listening ? 5.2 + heartBeat * 1.8 : 2.8 + heartBeat * 1.2;

    if (playerOnF2) {
      const targetFear = hunting
        ? Math.min(1, Math.max(0.25, (14 - distXZ) / 11))
        : Math.min(0.45, Math.max(0, (8.5 - distXZ) / 8.5) * 0.45);
      this.fearLevel = THREE.MathUtils.damp(this.fearLevel, targetFear, 4.0, dt);

      if (distXZ < 7.0) {
        this.f2ListenerStepTimer += dt;
        if (this.f2ListenerStepTimer > (hunting ? 0.36 : 0.82)) {
          this.f2ListenerStepTimer = 0;
          this.triggerShake(0.14, Math.max(0.01, (7.0 - distXZ) * 0.006));
        }
      }

      if (!this.hidingWardrobe && distXZ < 1.32 && this.f2ListenerAttackCooldown <= 0) {
        this.f2ListenerAttackCooldown = 2.0;
        this.health = 0;
        this.damageFlash = 1.0;
        this.caughtReason = 'listener';
        this.f2ListenerJumpscareTimer = 1.65;
        this.phase = 'jumpscare';
        this.audio.playJumpscare();
        this.triggerShake(1.65, 0.22);
        this.safeExitPointerLock();
        this.emitHud();
      }
    } else {
      this.fearLevel = THREE.MathUtils.damp(this.fearLevel, 0, 3.0, dt);
    }
  }

  private updateListenerJumpscare(dt: number): void {
    this.f2ListenerJumpscareTimer -= dt;
    const rig = this.f2ListenerRig;
    this.fearLevel = 1.0;
    this.damageFlash = Math.max(this.damageFlash, 0.45 + Math.abs(Math.sin(this.clockTime * 40)) * 0.55);

    if (rig) {
      _fwd.set(-Math.sin(this.playerYaw), 0, -Math.cos(this.playerYaw)).normalize();
      rig.group.position.set(
        this.camera.position.x + _fwd.x * 0.78,
        this.camera.position.y - 2.26,
        this.camera.position.z + _fwd.z * 0.78
      );
      rig.group.rotation.set(0, Math.atan2(-_fwd.x, -_fwd.z), 0);
      rig.pelvis.rotation.set(0, 0, 0);
      rig.torso.rotation.set(0.16, Math.sin(this.clockTime * 36) * 0.06, Math.cos(this.clockTime * 30) * 0.05);
      rig.neck.rotation.set(-0.08, 0, Math.sin(this.clockTime * 44) * 0.14);
      rig.head.rotation.set(-0.06 + Math.sin(this.clockTime * 52) * 0.08, Math.sin(this.clockTime * 38) * 0.12, Math.cos(this.clockTime * 48) * 0.18);
      rig.jaw.position.y = -0.1 - Math.abs(Math.sin(this.clockTime * 32)) * 0.06;
      rig.jaw.rotation.x = 0.88 + Math.abs(Math.sin(this.clockTime * 36)) * 0.22;
      rig.leftEar.scale.setScalar(1.32);
      rig.rightEar.scale.setScalar(1.32);
      rig.earRings.forEach((er, idx) => {
        const p = (this.clockTime * 3.8 + er.phase) % 1;
        er.mesh.scale.setScalar(1.0 + p * 2.5);
        er.mesh.position.x = (idx < 2 ? -1 : 1) * (0.2 + p * 0.42);
        er.mat.opacity = (1 - p) * 0.85;
        er.mat.color.setHex(0xff1428);
      });
      rig.leftArm.rotation.set(-1.52 + Math.sin(this.clockTime * 38) * 0.18, 0.28, 0.22);
      rig.rightArm.rotation.set(-1.52 - Math.sin(this.clockTime * 38) * 0.18, -0.28, -0.22);
      rig.leftForearm.rotation.x = -0.35;
      rig.rightForearm.rotation.x = -0.35;
      rig.earGlowMat.emissiveIntensity = 5.4;
      rig.throatMat.emissiveIntensity = 4.2;
      rig.chestMat.emissiveIntensity = 6.2;
      rig.chestLight.intensity = 16.0;
      this.jumpscareLight.position.set(this.camera.position.x + _fwd.x * 0.34, this.camera.position.y + 0.12, this.camera.position.z + _fwd.z * 0.34);
      this.jumpscareLight.intensity = 20 + Math.sin(this.clockTime * 54) * 10;
    }

    if (this.f2ListenerJumpscareTimer <= 0) {
      this.jumpscareLight.intensity = 0;
      this.phase = 'caught';
      this.emitHud();
    }
  }

  private updateElevatorEnding(dt: number): void {
    this.f2ElevatorEndingTimer += dt;
    const t = this.f2ElevatorEndingTimer;
    const ep = cellToWorld(F2_ELEVATOR_CELL.cx, F2_ELEVATOR_CELL.cz);

    // Move camera inside the warm brass elevator cabin facing outward as doors slide closed
    const enterP = THREE.MathUtils.clamp(t / 1.1, 0, 1);
    this.camera.position.set(
      THREE.MathUtils.lerp(ep.x + 0.8, ep.x - 1.9, enterP),
      SECOND_FLOOR_Y + 1.66,
      ep.z
    );
    this.camera.lookAt(ep.x + 8.0, SECOND_FLOOR_Y + 1.5, ep.z);
    this.flashlight.intensity = 0;

    if (t > 1.0 && this.f2ElevatorLeftDoor && this.f2ElevatorRightDoor) {
      const closeP = THREE.MathUtils.clamp((t - 1.0) / 1.2, 0, 1);
      this.f2ElevatorLeftDoor.position.x = THREE.MathUtils.lerp(-1.37, -0.52, closeP);
      this.f2ElevatorRightDoor.position.x = THREE.MathUtils.lerp(1.37, 0.52, closeP);
    }

    if (t > 2.2) {
      this.triggerShake(0.3, 0.03);
    }

    if (t >= 3.2) {
      this.phase = 'victory';
      this.audio.playKeyChime();
      if (this.bestTimeSeconds === null || this.elapsedSeconds < this.bestTimeSeconds) {
        this.bestTimeSeconds = Math.round(this.elapsedSeconds);
        try {
          localStorage.setItem('hotel_carmesi_best_time', String(this.bestTimeSeconds));
        } catch {
          // ignore
        }
      }
      this.emitHud();
    }
  }

  private updateEnvironmentFX(dt: number): void {
    // Flickering chandeliers & crimson sconces
    this.flickerLights.forEach((fl) => {
      const f =
        0.88 +
        0.12 * Math.sin(this.clockTime * fl.speed + fl.offset) +
        (Math.sin(this.clockTime * fl.speed * 7.3 + fl.offset) > 0.96 ? -0.45 : 0);
      fl.light.intensity = fl.baseIntensity * Math.max(0.25, f);
      if (fl.mat) fl.mat.emissiveIntensity = 1.8 * Math.max(0.35, f);
    });

    // Stopped grandfather clock slight ghostly shudder
    this.pendulums.forEach((p) => {
      p.rotation.z = Math.sin(this.clockTime * 1.1) * 0.04;
    });

    // Rotating crimson relic core in Boiler Room
    if (this.valveCoreMesh) {
      this.valveCoreMesh.rotation.y += dt * 1.4;
      this.valveCoreMesh.rotation.x += dt * 0.8;
    }

    // Drifting ambient dust & rising crimson embers
    if (this.dustPoints) {
      this.dustPoints.rotation.y += dt * 0.004;
    }
    if (this.redParticles) {
      const attr = this.redParticles.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < attr.count; i++) {
        let y = attr.getY(i) + dt * (0.45 + (i % 3) * 0.15);
        if (y > WALL_HEIGHT) y = 0.15;
        attr.setY(i, y);
      }
      attr.needsUpdate = true;
    }
    if (this.forestFireflies) {
      const attr = this.forestFireflies.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < attr.count; i++) {
        const y = attr.getY(i) + Math.sin(this.clockTime * 1.2 + i * 0.7) * dt * 0.25;
        attr.setY(i, THREE.MathUtils.clamp(y, 0.5, 5.8));
      }
      attr.needsUpdate = true;
    }
    if (this.buildSpotMat && !this.bridgeBuilt) {
      this.buildSpotMat.emissiveIntensity = 1.9 + Math.sin(this.clockTime * 3.5) * 0.7;
    }
    // Gentle hover on remaining plank/rope beacons so pickups are readable across the forest
    this.plankPickups.forEach((p, idx) => {
      if (!p.collected) {
        p.obj.position.y = Math.sin(this.clockTime * 2.2 + idx * 0.5) * 0.04;
      }
    });
    this.ropePickups.forEach((r, idx) => {
      if (!r.collected) {
        r.obj.position.y = Math.sin(this.clockTime * 2.0 + idx * 1.3) * 0.05;
      }
    });
  }

  private updateRaycastPrompt(): void {
    if (this.hidingWardrobe) {
      this.currentPrompt = null;
      return;
    }
    this.raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
    this.raycaster.far = 4.2;
    const hits = this.raycaster.intersectObjects(this.interactables, true);
    if (hits.length > 0) {
      const meta = hits[0].object.userData.interactable as InteractableMeta | undefined;
      const rootObj = (hits[0].object.userData.rootObj as THREE.Object3D) ?? hits[0].object;
      if (meta && rootObj.visible) {
        let sublabel = meta.sublabel;
        if (meta.id === 'boiler_gate') {
          sublabel = `Activa el tablero eléctrico contiguo (${this.puzzleCodes.breakerVoltage} V)`;
        } else if (meta.id === 'breaker_gate') {
          sublabel = `Ajusta el circuito a ${this.puzzleCodes.breakerVoltage} V para abrir la reja`;
        } else if (meta.kind === 'bridge_build' || meta.kind === 'bridge_lever') {
          if (this.bridgeBuilt) {
            sublabel = 'Puente reconstruido. Cruza hacia el Hotel Carmesí';
          } else {
            sublabel = `Tablas ${this.planksCollected}/${FOREST_PLANKS.length} · Sogas ${this.ropesCollected}/${FOREST_ROPES.length}`;
          }
        } else if (meta.kind === 'f2_tomb') {
          const tomb = this.f2Tombs.find((t) => t.obj === rootObj);
          if (tomb?.filled) {
            sublabel = 'Tumba ocupada';
          } else if (this.f2CorpsesCarried > 0) {
            sublabel = `Llevas ${this.f2CorpsesCarried} cadáver · Pulsa E para depositar (${this.f2CorpsesPlaced}/7)`;
          } else {
            sublabel = `Busca cadáveres en el Piso 2 (${this.f2CorpsesPlaced}/7 colocados)`;
          }
        } else if (meta.kind === 'f2_power_panel') {
          sublabel = this.f2PowerRestored
            ? 'Electricidad restaurada'
            : `Baterías ${this.f2BatteriesCollected}/${F2_POWER_BATTERIES.length}`;
        } else if (meta.kind === 'f2_card_scanner') {
          sublabel = this.f2CardScanned
            ? 'Habitación desbloqueada'
            : !this.f2PowerRestored
              ? 'Requiere electricidad (12 baterías)'
              : this.f2HasAccessCard
                ? 'Pulsa E para escanear tu tarjeta'
                : 'Busca la tarjeta de acceso en el Almacén';
        } else if (meta.kind === 'door') {
          const door = this.doors.find((d) => d.id === meta.id);
          if (door?.lockedByCard && !this.f2CardScanned) {
            sublabel = 'Cerrada · Escanea la tarjeta en el lector lateral';
          }
        } else if (meta.kind === 'f2_elevator_door' || meta.kind === 'f2_elevator_keypad') {
          sublabel = this.f2ElevatorUnlocked
            ? 'Pulsa E para subir al siguiente capítulo'
            : `Tumbas ${this.f2CorpsesPlaced}/7 · Energía ${this.f2PowerRestored ? 'OK' : `${this.f2BatteriesCollected}/12`} · Código de colores`;
        }
        this.currentPrompt = { label: meta.label, sublabel, meta, obj: rootObj };
        return;
      }
    }
    this.currentPrompt = null;
  }

  private emitHud(): void {
    const px = this.playerPos.x;
    const pz = this.playerPos.z;
    const { cx, cz } = worldToCell(px, pz);

    let currentFloor: HudSnapshot['currentFloor'] = 'f1';
    let currentRoom = 'Hotel Carmesí';

    if (pz > this.bridgeEndZ + 5.75) {
      currentFloor = 'forest';
      currentRoom = 'Bosque del Hotel';
    } else if (pz >= this.bridgeEndZ - 0.2) {
      currentFloor = 'forest';
      currentRoom = 'Acantilado / Palanca';
    } else if (pz >= this.bridgeStartZ - 0.5) {
      currentFloor = 'forest';
      currentRoom = this.bridgeBuilt ? 'Puente Reconstruido' : 'Abismo del Puente';
    } else if (pz <= STAIR_BOUNDS.topZ) {
      currentFloor = 'f2';
      currentRoom = this.f2Grid[cz - F2_OFFSET_CZ]?.[cx]?.roomName || 'Segundo Piso';
    } else if (pz < STAIR_BOUNDS.bottomZ) {
      currentFloor = 'secret';
      currentRoom = 'Escalera al Segundo Piso';
    } else if (pz <= SECRET_ROOM_BOUNDS.maxZ) {
      currentFloor = 'secret';
      currentRoom = 'Sala Secreta';
    } else {
      currentFloor = 'f1';
      currentRoom = this.grid[cz]?.[cx]?.roomName || 'Hotel Carmesí';
    }

    const remainingPlankPositions = this.plankPickups
      .filter((p) => !p.collected)
      .map((p) => ({ x: p.x, z: p.z }));
    const remainingRopePositions = this.ropePickups
      .filter((r) => !r.collected)
      .map((r) => ({ x: r.x, z: r.z }));

    this.onHudUpdate({
      phase: this.phase,
      keys: Array.from(this.keys),
      notesFound: Array.from(this.notesFound),
      passagesFound: Array.from(this.passagesFound),
      puzzlesSolved: Array.from(this.puzzlesSolved),
      activeNote: this.activeNote,
      activePuzzle: this.activePuzzle,
      battery: Math.round(this.battery),
      flashlightOn: this.flashlightOn,
      stamina: Math.round(this.stamina),
      health: Math.round(this.health),
      crouching: this.crouching,
      hiding: Boolean(this.hidingWardrobe),
      oxygen: Math.max(0, Number(this.oxygen.toFixed(1))),
      caughtReason: this.caughtReason,
      pointerLocked: this.pointerLocked,
      fearLevel: this.fearLevel,
      nearestMonsterDist: 999,
      promptText: this.hidingWardrobe ? 'Salir del armario' : this.currentPrompt?.label ?? null,
      promptSubtext: this.hidingWardrobe
        ? `Oxígeno: ${Math.ceil(this.oxygen)} s · Pulsa E para salir`
        : this.currentPrompt?.sublabel ?? null,
      statusMessage: this.statusMessage,
      elapsedSeconds: this.elapsedSeconds,
      currentRoom,
      currentFloor,
      playerX: px,
      playerY: this.playerBaseY,
      playerZ: pz,
      playerYaw: this.playerYaw,
      exploredCells: this.explored,
      f2ExploredCells: this.f2Explored,
      mapCols: MAP_COLS,
      mapRows: MAP_ROWS,
      cellSize: CELL_SIZE,
      monsterAlert: this.f2ListenerState === 'chase' ? 'chase' : this.f2ListenerState === 'investigate' ? 'suspicious' : 'patrol',
      monsterAwakeTimer: 0,
      monsterX: this.f2ListenerPos.x,
      monsterZ: this.f2ListenerPos.z,
      gateUnlocked: this.gateUnlocked,
      exitUnlocks: this.keys.size,
      escapeActive: this.escapeActive,
      bridgeCollapsed: this.bridgeCollapsed,
      bridgeBuilt: this.bridgeBuilt,
      planksCollected: this.planksCollected,
      planksTotal: FOREST_PLANKS.length,
      ropesCollected: this.ropesCollected,
      ropesTotal: FOREST_ROPES.length,
      remainingPlankPositions,
      remainingRopePositions,
      f2RoomsVisited: Array.from(this.f2RoomsVisited),
      returnedToHotel: this.returnedToHotel,
      secretRoomFound: this.secretRoomFound,
      activeCameraIndex: this.activeCameraIndex,
      cameraFeeds: CCTV_CAMERAS,
      f2CorpsesCarried: this.f2CorpsesCarried,
      f2CorpsesPlaced: this.f2CorpsesPlaced,
      f2CorpsesTotal: F2_TOMBS.length,
      f2BatteriesCollected: this.f2BatteriesCollected,
      f2BatteriesTotal: F2_POWER_BATTERIES.length,
      f2PowerRestored: this.f2PowerRestored,
      f2HasAccessCard: this.f2HasAccessCard,
      f2CardScanned: this.f2CardScanned,
      f2PapersFound: Array.from(this.f2PapersFound),
      f2ActivePaper: this.f2ActivePaper,
      f2ElevatorUnlocked: this.f2ElevatorUnlocked,
      f2ListenerAlert: this.f2ListenerState,
      f2ListenerDist: Math.hypot(this.f2ListenerPos.x - px, this.f2ListenerPos.z - pz),
      f2ListenerX: this.f2ListenerPos.x,
      f2ListenerZ: this.f2ListenerPos.z,
      f2NoiseLevel: this.f2NoiseLevel,
      puzzleCodes: this.puzzleCodes,
      bestTimeSeconds: this.bestTimeSeconds,
    });
  }

  public dispose(): void {
    this.disposed = true;
    if (this.isTimeoutId) {
      window.clearTimeout(this.frameId);
    } else {
      cancelAnimationFrame(this.frameId);
    }
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('pointerdown', this.handleFirstGesture);
    window.removeEventListener('keydown', this.handleFirstGesture);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    document.removeEventListener('pointerlockerror', this.handlePointerLockError);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.audio.dispose();
    this.textures.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.mount) {
      this.mount.removeChild(this.renderer.domElement);
    }
  }
}

export { EXIT_CELL };
