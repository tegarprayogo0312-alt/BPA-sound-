import * as THREE from 'three';
import {
  DmxShowMode,
  MixerChannel,
  PowerGridTelemetry,
  RackUnitState,
  StageVideoUiState,
  VideotronVideoFitMode,
} from '../types/sound';

// ============================================================================
// DYNAMIC REAL-TIME & AUTHENTIC HD PHOTO TEXTURE FACTORY
// Synchronized with Mackie 32-8 Console, Techcron + Klark Teknik ACC Rack,
// Crest Pro 9200 + 4x Crown Macro-Tech Power Rack, BPA Side-Fill, & BPA Canter Truck
// ============================================================================

export function configureColorTexture(
  tex: THREE.Texture,
  maxAnisotropy: number,
  isDynamicCanvas = false
): THREE.Texture {
  tex.colorSpace = THREE.SRGBColorSpace;
  if (isDynamicCanvas) {
    // Dynamic real-time canvases update multiple times/sec: skip expensive per-frame GPU gl.generateMipmap stalls!
    tex.anisotropy = Math.min(4, maxAnisotropy);
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
  } else {
    tex.anisotropy = Math.min(16, maxAnisotropy);
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
  }
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export function configureDataTexture(
  tex: THREE.Texture,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
  clamp = false
): THREE.Texture {
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.wrapS = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export function drawFittedCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  maxPx: number,
  fontStylePrefix: string,
  fontFamily: string,
  align: CanvasTextAlign = 'center',
  baseline: CanvasTextBaseline = 'middle'
): void {
  let px = maxPx;
  const minPx = Math.max(10, Math.round(maxPx * 0.42));
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  while (px > minPx) {
    ctx.font = `${fontStylePrefix} ${px}px ${fontFamily}`.trim();
    if (ctx.measureText(text).width <= maxWidth) break;
    px -= 1;
  }
  ctx.font = `${fontStylePrefix} ${px}px ${fontFamily}`.trim();
  ctx.fillText(text, x, y, maxWidth);
}

export class DynamicDisplaysManager {
  // Real-time animated canvases
  public laptopTexture: THREE.CanvasTexture;
  public mixerScreenTexture: THREE.CanvasTexture;
  public rackFaceTexture: THREE.CanvasTexture;
  public powerAmpRackTexture: THREE.CanvasTexture;
  public videotronTexture: THREE.CanvasTexture;

  // Authentic HD photo-cropped textures
  public mixerSurfacePhotoTex: THREE.CanvasTexture;
  public mixerRoadcaseFrontTex: THREE.CanvasTexture;
  public leftStackTier1Tex: THREE.CanvasTexture;
  public leftStackTier2Tex: THREE.CanvasTexture;
  public leftStackTier3Tex: THREE.CanvasTexture;
  public leftStackTier4Tex: THREE.CanvasTexture;
  public rightStackTier1Tex: THREE.CanvasTexture;
  public rightStackTier2Tex: THREE.CanvasTexture;
  public rightStackTier3Tex: THREE.CanvasTexture;
  public rightStackTier4Tex: THREE.CanvasTexture;
  public speakerSideCabinetTex: THREE.CanvasTexture;
  public monitorWedgePhotoTex: THREE.CanvasTexture;
  public sideFillPhotoTex: THREE.CanvasTexture;
  public bpaTopCabTex: THREE.CanvasTexture;
  public bpaSubCabTex: THREE.CanvasTexture;
  public laptopCaseFrontPhotoTex: THREE.CanvasTexture;
  public stageBackdropPhotoTex: THREE.CanvasTexture;
  public stageSkirtPhotoTex: THREE.CanvasTexture;
  public redTarpPhotoTex: THREE.CanvasTexture;
  public courtyardGroundPhotoTex: THREE.CanvasTexture;
  public leftHousePhotoTex: THREE.CanvasTexture;
  public rightHousePhotoTex: THREE.CanvasTexture;
  public houseRoofTilesPhotoTex: THREE.CanvasTexture;
  public treeFoliagePhotoTex: THREE.CanvasTexture;
  public treeBarkTex: THREE.CanvasTexture;
  public truckSideTex: THREE.CanvasTexture;
  public truckCabFrontTex: THREE.CanvasTexture;
  public truckRearTex: THREE.CanvasTexture;
  public truckVisorTex: THREE.CanvasTexture;
  public truckDashTex: THREE.CanvasTexture;
  public truckTarpTex: THREE.CanvasTexture;
  public truckTireTreadBumpTex: THREE.CanvasTexture;
  public gensetBodyTex: THREE.CanvasTexture;

  // Individual Stackable Power Amplifier Photo Faceplates
  public crestPro9200Tex: THREE.CanvasTexture;
  public crown2400Tex: THREE.CanvasTexture;
  public crown3600Tex: THREE.CanvasTexture;
  public crown5000Tex: THREE.CanvasTexture;
  public crown5002Tex: THREE.CanvasTexture;

  // Rumah BPA & Gudang Markas Audio BPA Textures
  public bpaHouseWallTex: THREE.CanvasTexture;
  public bpaHouseSignTex: THREE.CanvasTexture;
  public bpaWarehouseWallTex: THREE.CanvasTexture;
  public bpaWarehouseBannerTex: THREE.CanvasTexture;
  public rollingDoorTex: THREE.CanvasTexture;
  public pavedConcreteTex: THREE.CanvasTexture;
  public bpaParkingAsphaltTex: THREE.CanvasTexture;
  public bpaParkingSignTex: THREE.CanvasTexture;
  public bpaCarLiveryTex: THREE.CanvasTexture;

  // Studio Sound System BPA Textures (Indoor Acoustic Soundcheck Hall)
  public bpaStudioWallTex: THREE.CanvasTexture;
  public bpaStudioBannerTex: THREE.CanvasTexture;
  public studioAcousticPanelTex: THREE.CanvasTexture;
  public studioFloorTex: THREE.CanvasTexture;
  public studioOnAirTex: THREE.CanvasTexture;

  // Village Map Expansion Textures (Outer Roads, Grass Verges, Warungs, Mushola)
  public grassLawnTex: THREE.CanvasTexture;
  public villageRoadTex: THREE.CanvasTexture;
  public warungBannerTex: THREE.CanvasTexture;
  public warungAltBannerTex: THREE.CanvasTexture;
  public warungDisplayTex: THREE.CanvasTexture;
  public musholaWallTex: THREE.CanvasTexture;

  // Orkes Stage Instruments Textures (Zero Mics)
  public bpaKickHeadTex: THREE.CanvasTexture;
  public drumBatterHeadTex: THREE.CanvasTexture;
  public clearTomHeadTex: THREE.CanvasTexture;
  public korgPa700PanelTex: THREE.CanvasTexture;
  public korgBackTex: THREE.CanvasTexture;
  public sulingBagTex: THREE.CanvasTexture;
  public cymbalBrassTex: THREE.CanvasTexture;

  // Authentic Stage Combo Amplifiers & Active PA (Photo-Cropped from Reference)
  public peaveyKbAmpTex: THREE.CanvasTexture;
  public peavey6505AmpTex: THREE.CanvasTexture;
  public marshallMgAmpTex: THREE.CanvasTexture;
  public laneyRb2AmpTex: THREE.CanvasTexture;
  public ashleyFs20AmpTex: THREE.CanvasTexture;
  public yamahaKb300AmpTex: THREE.CanvasTexture;
  public mackieThump15AmpTex: THREE.CanvasTexture;

  // Gudang Markas BPA Custom-Branded Line Array Stack & Combo Amp Wall (BPA Logo Edition)
  public bpaLineArraySubTex: THREE.CanvasTexture;
  public bpaLineArrayTopTex: THREE.CanvasTexture;
  public bpaPeaveyKb300Tex: THREE.CanvasTexture;
  public bpaCombo6505Tex: THREE.CanvasTexture;
  public bpaComboMarshallTex: THREE.CanvasTexture;
  public bpaComboLaneyTex: THREE.CanvasTexture;
  public bpaComboAshleyTex: THREE.CanvasTexture;
  public bpaComboYamahaTex: THREE.CanvasTexture;
  public bpaComboMackieTex: THREE.CanvasTexture;

  // d&b audiotechnik Fullset Touring System Textures (SL-SUB/B22, GSL8, 3x D80 Rack)
  public dnbSubTex: THREE.CanvasTexture;
  public dnbLineArrayTex: THREE.CanvasTexture;
  public dnbAmpRackTex: THREE.CanvasTexture;

  // Realistic Male & Female Human Face Overlays, Skin, Hair & Fabric Textures
  public humanFaceMaleTex: THREE.CanvasTexture;
  public humanFaceMaleMatureTex: THREE.CanvasTexture;
  public humanFaceFemaleTex: THREE.CanvasTexture;
  public humanSkinTex: THREE.CanvasTexture;
  public humanSkinBumpTex: THREE.CanvasTexture;
  public humanHairTex: THREE.CanvasTexture;
  public humanHairBumpTex: THREE.CanvasTexture;
  public fabricCottonTex: THREE.CanvasTexture;
  public fabricDenimTex: THREE.CanvasTexture;
  public fabricBatikTex: THREE.CanvasTexture;
  public fabricSarungTex: THREE.CanvasTexture;
  public fabricHijabTex: THREE.CanvasTexture;
  public fabricBumpTex: THREE.CanvasTexture;
  public bpaCrewShirtTex: THREE.CanvasTexture;

  // Procedural Surface Bump Maps, Normal Maps, Roughness Maps & Soft Masks (Linear NoColorSpace)
  public groundBumpTex: THREE.CanvasTexture;
  public asphaltBumpTex: THREE.CanvasTexture;
  public concreteBumpTex: THREE.CanvasTexture;
  public woodPlankBumpTex: THREE.CanvasTexture;
  public puddleAlphaTex: THREE.CanvasTexture;
  public glowHaloTex: THREE.CanvasTexture;
  public groundNormalTex: THREE.CanvasTexture;
  public groundRoughnessTex: THREE.CanvasTexture;
  public asphaltNormalTex: THREE.CanvasTexture;
  public asphaltRoughnessTex: THREE.CanvasTexture;
  public concreteNormalTex: THREE.CanvasTexture;
  public concreteRoughnessTex: THREE.CanvasTexture;
  public warnexNormalTex: THREE.CanvasTexture;
  public warnexRoughnessTex: THREE.CanvasTexture;
  public brushedMetalNormalTex: THREE.CanvasTexture;
  public treeBranchCardTex: THREE.CanvasTexture;
  public palmFrondTex: THREE.CanvasTexture;
  public palmBarkTex: THREE.CanvasTexture;
  public contactShadowTex: THREE.CanvasTexture;
  public dmxConsoleScreenTex: THREE.CanvasTexture;
  public videoSwitcherScreenTex: THREE.CanvasTexture;
  public studioSwitchboardTex: THREE.CanvasTexture;

  private laptopCanvas: HTMLCanvasElement;
  private laptopCtx: CanvasRenderingContext2D;
  private mixerCanvas: HTMLCanvasElement;
  private mixerCtx: CanvasRenderingContext2D;
  private rackCanvas: HTMLCanvasElement;
  private rackCtx: CanvasRenderingContext2D;
  private powerAmpCanvas: HTMLCanvasElement;
  private powerAmpCtx: CanvasRenderingContext2D;
  private videotronCanvas: HTMLCanvasElement;
  private videotronCtx: CanvasRenderingContext2D;
  private videotronPeakHold: Float32Array = new Float32Array(32);
  private lastVideotronDrawMs = 0;
  private prevVideotronSig = '';
  private videotronBarGrad: CanvasGradient | null = null;
  private customVideoEl: HTMLVideoElement | null = null;
  private customVideoObjectUrl: string | null = null;
  private customVideoName: string | null = null;
  private customVideoFitMode: VideotronVideoFitMode = 'cover';
  private customVideoPlaying = false;
  private customVideoMuted = true;
  private customVideoDirty = false;
  private customVideoPausedOnHide = false;

  // Offscreen photo caches for real-time overlay rendering
  private accRackBaseCanvas: HTMLCanvasElement;
  private accRackBaseReady = false;
  private powerAmpBaseCanvas: HTMLCanvasElement;
  private powerAmpBaseReady = false;

  private frameCounter = 0;
  private peakHold: Float32Array = new Float32Array(48);
  private hdPhotoEnabled = true;
  private lastFastDrawMs = 0;
  private lastRackDrawMs = 0;
  private lastDisplaySig = '';
  private forceDisplayRedraw = true;
  private prevVoltageStep = -999;
  private prevMcbTripped: boolean | null = null;
  private prevSelectedCh = -999;
  private prevHdState: boolean | null = null;
  private prevAccReady = false;
  private prevAmpReady = false;
  private prevRackBits: number[] = [];
  private prevChBits: number[] = [];
  private laptopBarGrad: CanvasGradient | null = null;
  private vuBgGrad: CanvasGradient | null = null;

  constructor(maxAnisotropy: number) {
    // 1. Smaart v8 RTA Laptop Screen
    this.laptopCanvas = document.createElement('canvas');
    this.laptopCanvas.width = 640;
    this.laptopCanvas.height = 400;
    this.laptopCtx = this.laptopCanvas.getContext('2d')!;
    this.laptopTexture = configureColorTexture(
      new THREE.CanvasTexture(this.laptopCanvas),
      maxAnisotropy,
      true
    ) as THREE.CanvasTexture;

    // 2. Mackie 32-8 Raised Meter Bridge (32 LED strips + Dual Backlit VU Meters)
    this.mixerCanvas = document.createElement('canvas');
    this.mixerCanvas.width = 1024;
    this.mixerCanvas.height = 192;
    this.mixerCtx = this.mixerCanvas.getContext('2d')!;
    this.mixerScreenTexture = configureColorTexture(
      new THREE.CanvasTexture(this.mixerCanvas),
      maxAnisotropy,
      true
    ) as THREE.CanvasTexture;

    const rackRes = 1024;

    // 3. ACC Rack Dynamic Canvas (Techcron AC-802A + Klark Teknik Full Rack)
    this.rackCanvas = document.createElement('canvas');
    this.rackCanvas.width = rackRes;
    this.rackCanvas.height = rackRes;
    this.rackCtx = this.rackCanvas.getContext('2d')!;
    this.rackFaceTexture = configureColorTexture(
      new THREE.CanvasTexture(this.rackCanvas),
      maxAnisotropy,
      true
    ) as THREE.CanvasTexture;

    this.accRackBaseCanvas = document.createElement('canvas');
    this.accRackBaseCanvas.width = rackRes;
    this.accRackBaseCanvas.height = rackRes;

    // 4. Power Amplifier Rack Dynamic Canvas (Crest Pro 9200 + 4x Crown Macro-Tech)
    this.powerAmpCanvas = document.createElement('canvas');
    this.powerAmpCanvas.width = rackRes;
    this.powerAmpCanvas.height = rackRes;
    this.powerAmpCtx = this.powerAmpCanvas.getContext('2d')!;
    this.powerAmpRackTexture = configureColorTexture(
      new THREE.CanvasTexture(this.powerAmpCanvas),
      maxAnisotropy,
      true
    ) as THREE.CanvasTexture;

    this.powerAmpBaseCanvas = document.createElement('canvas');
    this.powerAmpBaseCanvas.width = rackRes;
    this.powerAmpBaseCanvas.height = rackRes;

    // 4B. V20 Stage LED Videotron Wall (960x320 exact 3:1 match to 8.92m×2.94m Stage LED Screen!)
    this.videotronCanvas = document.createElement('canvas');
    this.videotronCanvas.width = 960;
    this.videotronCanvas.height = 320;
    this.videotronCtx = this.videotronCanvas.getContext('2d')!;
    this.videotronTexture = configureColorTexture(
      new THREE.CanvasTexture(this.videotronCanvas),
      maxAnisotropy,
      true
    ) as THREE.CanvasTexture;
    this.drawStageVideotron(new Uint8Array(64), 0, false, 'SIAP CEK SOUND', 'auto_musik', true, 0);

    // Lightweight soft radial glow halo for night stage & lamp sprites
    this.glowHaloTex = this.createGlowHaloTex();

    // 5. Crisp Procedural Base Textures for All Scene Elements (static -> full trilinear mipmaps + 16x anisotropy)
    this.mixerSurfacePhotoTex = configureColorTexture(
      this.createCrispMackieSurfaceTex(maxAnisotropy),
      maxAnisotropy,
      false
    ) as THREE.CanvasTexture;
    this.mixerRoadcaseFrontTex = this.createCrispRoadcaseFrontTex(maxAnisotropy);
    this.leftStackTier1Tex = this.createStackFallbackTex(1, maxAnisotropy);
    this.leftStackTier2Tex = this.createStackFallbackTex(2, maxAnisotropy);
    this.leftStackTier3Tex = this.createStackFallbackTex(3, maxAnisotropy);
    this.leftStackTier4Tex = this.createStackFallbackTex(4, maxAnisotropy);
    this.rightStackTier1Tex = this.createStackFallbackTex(1, maxAnisotropy);
    this.rightStackTier2Tex = this.createStackFallbackTex(2, maxAnisotropy);
    this.rightStackTier3Tex = this.createStackFallbackTex(3, maxAnisotropy);
    this.rightStackTier4Tex = this.createStackFallbackTex(4, maxAnisotropy);
    this.speakerSideCabinetTex = this.createCrispCabinetTex(maxAnisotropy);
    this.monitorWedgePhotoTex = this.createCrispMonitorWedgeTex(maxAnisotropy);
    this.sideFillPhotoTex = this.createCrispBpaSideFillFallback(maxAnisotropy);
    this.bpaTopCabTex = this.createCrispBpaTopFallback(maxAnisotropy);
    this.bpaSubCabTex = this.createCrispBpaSubFallback(maxAnisotropy);
    this.laptopCaseFrontPhotoTex = this.createCrispCabinetTex(maxAnisotropy);
    this.stageBackdropPhotoTex = this.createCrispBlackCurtainTex(maxAnisotropy);
    this.stageSkirtPhotoTex = this.createCrispBlackCurtainTex(maxAnisotropy);
    this.redTarpPhotoTex = this.createSolidTex('#991b1b', 512, 512, maxAnisotropy);
    this.courtyardGroundPhotoTex = this.createCrispSandyCourtyardTex(maxAnisotropy);
    this.leftHousePhotoTex = this.createCrispHouseFacadeTex(true, maxAnisotropy);
    this.rightHousePhotoTex = this.createCrispHouseFacadeTex(false, maxAnisotropy);
    this.houseRoofTilesPhotoTex = this.createCrispTerracottaRoofTex(maxAnisotropy);
    this.treeFoliagePhotoTex = this.createCrispTropicalFoliageTex(maxAnisotropy);
    this.treeBarkTex = this.createCrispTreeBarkTex(maxAnisotropy);
    this.truckSideTex = this.createCrispTruckLiveryTex(maxAnisotropy);
    this.truckCabFrontTex = this.createCrispTruckCabFrontTex(maxAnisotropy);
    this.truckRearTex = this.createCrispTruckRearTex(maxAnisotropy);
    this.truckVisorTex = this.createCrispTruckVisorTex(maxAnisotropy);
    this.truckDashTex = this.createCrispTruckDashTex(maxAnisotropy);
    this.truckTarpTex = this.createCrispTruckTarpTex(maxAnisotropy);
    this.truckTireTreadBumpTex = this.createTireTreadBumpTex(maxAnisotropy);
    this.gensetBodyTex = this.createCrispGensetPanelTex(maxAnisotropy);

    // Individual Power Amplifier Fallbacks (crisp non-blurred faceplates)
    this.crestPro9200Tex = configureColorTexture(
      this.createIndividualAmpFallback('CREST AUDIO · Pro 9200 SERIES', '#1e222a', '#f8fafc', maxAnisotropy),
      maxAnisotropy,
      false
    ) as THREE.CanvasTexture;
    this.crown2400Tex = configureColorTexture(
      this.createIndividualAmpFallback('CROWN MACRO-TECH 2400', '#cbd5e1', '#0f172a', maxAnisotropy),
      maxAnisotropy,
      false
    ) as THREE.CanvasTexture;
    this.crown3600Tex = configureColorTexture(
      this.createIndividualAmpFallback('CROWN MACRO-TECH 3600VZ', '#cbd5e1', '#0f172a', maxAnisotropy),
      maxAnisotropy,
      false
    ) as THREE.CanvasTexture;
    this.crown5000Tex = configureColorTexture(
      this.createIndividualAmpFallback('CROWN MACRO-TECH 5000VZ', '#cbd5e1', '#0f172a', maxAnisotropy),
      maxAnisotropy,
      false
    ) as THREE.CanvasTexture;
    this.crown5002Tex = configureColorTexture(
      this.createIndividualAmpFallback('CROWN MACRO-TECH 5002VZ', '#cbd5e1', '#0f172a', maxAnisotropy),
      maxAnisotropy,
      false
    ) as THREE.CanvasTexture;

    // Rumah BPA & Gudang Markas Audio Architectural Textures
    this.bpaHouseWallTex = this.createBpaHouseWallTex(maxAnisotropy);
    this.bpaHouseSignTex = this.createBpaHouseSignTex(maxAnisotropy);
    this.bpaWarehouseWallTex = this.createBpaWarehouseWallTex(maxAnisotropy);
    this.bpaWarehouseBannerTex = this.createBpaWarehouseBannerTex(maxAnisotropy);
    this.rollingDoorTex = this.createRollingDoorTex(maxAnisotropy);
    this.pavedConcreteTex = this.createPavedConcreteTex(maxAnisotropy);
    this.bpaParkingAsphaltTex = this.createBpaParkingAsphaltTex(maxAnisotropy);
    this.bpaParkingSignTex = this.createBpaParkingSignTex(maxAnisotropy);
    this.bpaCarLiveryTex = this.createBpaCarLiveryTex(maxAnisotropy);

    // Studio Sound System BPA Acoustic Hall Textures
    this.bpaStudioWallTex = this.createBpaStudioWallTex(maxAnisotropy);
    this.bpaStudioBannerTex = this.createBpaStudioBannerTex(maxAnisotropy);
    this.studioAcousticPanelTex = this.createStudioAcousticPanelTex(maxAnisotropy);
    this.studioFloorTex = this.createStudioFloorTex(maxAnisotropy);
    this.studioOnAirTex = this.createStudioOnAirTex(maxAnisotropy);
    this.dmxConsoleScreenTex = this.createDmxConsoleScreenTex(maxAnisotropy);
    this.videoSwitcherScreenTex = this.createVideoSwitcherScreenTex(maxAnisotropy);
    this.studioSwitchboardTex = this.createStudioSwitchboardTex(maxAnisotropy);

    // Outer Village Map Textures
    this.grassLawnTex = this.createGrassLawnTex(maxAnisotropy);
    this.villageRoadTex = this.createVillageRoadTex(maxAnisotropy);
    this.warungBannerTex = this.createWarungBannerTex(maxAnisotropy);
    this.warungAltBannerTex = this.createWarungAltBannerTex(maxAnisotropy);
    this.warungDisplayTex = this.createWarungDisplayTex(maxAnisotropy);
    this.musholaWallTex = this.createMusholaWallTex(maxAnisotropy);

    // Orkes Stage Instruments Textures
    this.bpaKickHeadTex = this.createBpaKickHeadTex(maxAnisotropy);
    this.drumBatterHeadTex = this.createDrumBatterHeadTex(maxAnisotropy);
    this.clearTomHeadTex = this.createClearTomHeadTex(maxAnisotropy);
    this.korgPa700PanelTex = this.createKorgPa700PanelTex(maxAnisotropy);
    this.korgBackTex = this.createKorgBackTex(maxAnisotropy);
    this.sulingBagTex = this.createSulingBagTex(maxAnisotropy);
    this.cymbalBrassTex = this.createCymbalBrassTex(maxAnisotropy);

    // Stage Combo Amps Fallback Placeholders (immediately populated, then upgraded by real HD photo)
    this.peaveyKbAmpTex = this.createStageComboFallbackTex('PEAVEY', 'KB/A HORN', '#0284c7', maxAnisotropy);
    this.peavey6505AmpTex = this.createStageComboFallbackTex('PEAVEY', '6505+', '#cbd5e1', maxAnisotropy);
    this.marshallMgAmpTex = this.createStageComboFallbackTex('Marshall', 'MG100DFX', '#d4af37', maxAnisotropy);
    this.laneyRb2AmpTex = this.createStageComboFallbackTex('Laney', 'RB2 BASS', '#94a3b8', maxAnisotropy);
    this.ashleyFs20AmpTex = this.createStageComboFallbackTex('ASHLEY', 'FS-20', '#e2e8f0', maxAnisotropy);
    this.yamahaKb300AmpTex = this.createStageComboFallbackTex('YAMAHA', 'KB300', '#0ea5e9', maxAnisotropy, 768, 512);
    this.mackieThump15AmpTex = this.createStageComboFallbackTex('MACKIE', 'THUMP15', '#22c55e', maxAnisotropy, 512, 768);

    // Gudang Markas BPA Custom-Branded Line Array & Combo Amp Stack Textures
    this.bpaLineArraySubTex = this.createBpaLineArraySubTex(maxAnisotropy);
    this.bpaLineArrayTopTex = this.createBpaLineArrayTopTex(maxAnisotropy);
    this.bpaPeaveyKb300Tex = this.createBpaPeaveyKb300Tex(maxAnisotropy);
    this.bpaCombo6505Tex = this.createBpaCombo6505Tex(maxAnisotropy);
    this.bpaComboMarshallTex = this.createBpaComboMarshallTex(maxAnisotropy);
    this.bpaComboLaneyTex = this.createBpaComboLaneyTex(maxAnisotropy);
    this.bpaComboAshleyTex = this.createBpaComboAshleyTex(maxAnisotropy);
    this.bpaComboYamahaTex = this.createBpaComboYamahaTex(maxAnisotropy);
    this.bpaComboMackieTex = this.createBpaComboMackieTex(maxAnisotropy);
    this.dnbSubTex = this.createDnbSubTex(maxAnisotropy);
    this.dnbLineArrayTex = this.createDnbLineArrayTex(maxAnisotropy);
    this.dnbAmpRackTex = this.createDnbAmpRackTex(maxAnisotropy);

    // Realistic Human Faces, Skin, Hair, Clothing Fabrics & BPA Crew Shirt
    this.humanFaceMaleTex = this.createHumanFaceOverlayTex(false, false, maxAnisotropy);
    this.humanFaceMaleMatureTex = this.createHumanFaceOverlayTex(false, true, maxAnisotropy);
    this.humanFaceFemaleTex = this.createHumanFaceOverlayTex(true, false, maxAnisotropy);
    this.humanSkinTex = this.createHumanSkinMicroTex(maxAnisotropy);
    this.humanSkinBumpTex = this.createHumanSkinBumpTex(maxAnisotropy);
    this.humanHairTex = this.createHumanHairStrandTex(maxAnisotropy);
    this.humanHairBumpTex = this.createHumanHairBumpTex(maxAnisotropy);
    this.fabricCottonTex = this.createFabricCottonTex(maxAnisotropy);
    this.fabricDenimTex = this.createFabricDenimTex(maxAnisotropy);
    this.fabricBatikTex = this.createFabricBatikTex(maxAnisotropy);
    this.fabricSarungTex = this.createFabricSarungTex(maxAnisotropy);
    this.fabricHijabTex = this.createFabricHijabTex(maxAnisotropy);
    this.fabricBumpTex = this.createFabricBumpTex(maxAnisotropy);
    this.bpaCrewShirtTex = this.createBpaCrewShirtTex(maxAnisotropy);

    // Procedural Surface Bump Maps, Normal Maps, Roughness Maps & Reflective Puddle Mask
    this.groundBumpTex = this.createGroundBumpTex(maxAnisotropy);
    this.asphaltBumpTex = this.createAsphaltBumpTex(maxAnisotropy);
    this.concreteBumpTex = this.createConcreteBumpTex(maxAnisotropy);
    this.woodPlankBumpTex = this.createWoodPlankBumpTex(maxAnisotropy);
    this.puddleAlphaTex = this.createPuddleAlphaTex(maxAnisotropy);

    this.groundNormalTex = this.createNormalMapFromCanvas(
      this.groundBumpTex.image as HTMLCanvasElement,
      2.6,
      maxAnisotropy,
      24,
      24
    );
    this.groundRoughnessTex = this.createGroundRoughnessTex(maxAnisotropy);
    this.asphaltNormalTex = this.createNormalMapFromCanvas(
      this.asphaltBumpTex.image as HTMLCanvasElement,
      2.8,
      maxAnisotropy,
      8,
      8
    );
    this.asphaltRoughnessTex = this.createAsphaltRoughnessTex(maxAnisotropy);
    this.concreteNormalTex = this.createNormalMapFromCanvas(
      this.concreteBumpTex.image as HTMLCanvasElement,
      2.1,
      maxAnisotropy,
      5,
      5
    );
    this.concreteRoughnessTex = this.createConcreteRoughnessTex(maxAnisotropy);
    const warnexPbr = this.createWarnexPbrMaps(maxAnisotropy);
    this.warnexNormalTex = warnexPbr.normalTex;
    this.warnexRoughnessTex = warnexPbr.roughnessTex;
    this.brushedMetalNormalTex = this.createBrushedMetalNormalTex(maxAnisotropy);
    this.treeBranchCardTex = this.createTreeBranchCardTex(maxAnisotropy);
    this.palmFrondTex = this.createPalmFrondTex(maxAnisotropy);
    this.palmBarkTex = this.createPalmBarkTex(maxAnisotropy);
    this.contactShadowTex = this.createContactShadowTex(maxAnisotropy);

    // Draw initial hardware faceplates immediately so first render is populated
    this.drawAccRackBasePlaceholder();
    this.drawPowerAmpBasePlaceholder();

    // Load Real User Reference Equipment Photos
    this.loadFohSpeakerStackPhoto(maxAnisotropy);
    this.loadBpaSideFillPhoto();
    this.loadMackie328Photo();
    this.loadKlarkTeknikAccPhoto();
    this.loadCrestAndCrownPhotos();
    this.loadStageComboAmpsPhoto(maxAnisotropy);
  }

  public setHdPhotoEnabled(enabled: boolean): void {
    this.hdPhotoEnabled = enabled;
  }

  private createSolidTex(
    hex: string,
    w: number,
    h: number,
    maxAnisotropy: number
  ): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = hex;
    ctx.fillRect(0, 0, w, h);
    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy) as THREE.CanvasTexture;
  }

  private createCrispMackieSurfaceTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 768;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#252930';
    ctx.fillRect(0, 0, 1024, 768);

    // 32 Channels + Right Master Bay
    const chWidth = 24;
    for (let i = 0; i < 32; i++) {
      const x = 18 + i * chWidth;
      ctx.fillStyle = i % 2 === 0 ? '#2b3038' : '#262b33';
      ctx.fillRect(x, 20, chWidth - 1, 720);
      // Knobs rows (Trim, EQ High/Mid/Low, Aux, Pan)
      for (let r = 0; r < 14; r++) {
        const y = 45 + r * 32;
        ctx.fillStyle = r < 2 ? '#e11d48' : r < 8 ? '#0284c7' : '#cbd5e1';
        ctx.beginPath();
        ctx.arc(x + chWidth / 2 - 1, y, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
      // Fader slot + cream cap
      ctx.fillStyle = '#090b0e';
      ctx.fillRect(x + 9, 530, 4, 175);
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(x + 4, 595 + (i % 5) * 8, 14, 24);
    }

    // Master Section on Right
    ctx.fillStyle = '#1f2329';
    ctx.fillRect(796, 20, 210, 720);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('MACKIE 32·8', 835, 58);

    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy) as THREE.CanvasTexture;
  }

  private createCrispCabinetTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d', { willReadFrequently: true })!;
    // Authentic heavy pebbled Warnex polyurethane touring cabinet paint
    const baseGrad = ctx.createLinearGradient(0, 0, 512, 512);
    baseGrad.addColorStop(0, '#16181c');
    baseGrad.addColorStop(0.5, '#111317');
    baseGrad.addColorStop(1, '#0d0f12');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, 512, 512);

    let seed = 91823;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    // Multi-scale pebbled Warnex spatter texture (high-frequency + medium globules via direct ImageData)
    const img = ctx.getImageData(0, 0, 512, 512);
    const data = img.data;
    for (let i = 0; i < 14000; i++) {
      const px = (rand() * 510) | 0;
      const py = (rand() * 510) | 0;
      const sz = rand() > 0.6 ? 2 : 1;
      const bright = rand() > 0.45;
      const delta = bright ? 8 + ((rand() * 14) | 0) : -(5 + ((rand() * 9) | 0));
      for (let dy = 0; dy < sz; dy++) {
        for (let dx = 0; dx < sz; dx++) {
          const idx = ((py + dy) * 512 + (px + dx)) * 4;
          data[idx] = Math.max(0, Math.min(255, data[idx] + delta));
          data[idx + 1] = Math.max(0, Math.min(255, data[idx + 1] + delta));
          data[idx + 2] = Math.max(0, Math.min(255, data[idx + 2] + delta));
        }
      }
    }
    ctx.putImageData(img, 0, 0);

    // Subtle touring handling scuff & recessed butterfly-handle bevel shadow
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, 498, 498);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.11)';
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 14, 484, 484);

    // Subtle corner steel protector sheen marks
    [
      [18, 18],
      [494, 18],
      [18, 494],
      [494, 494],
    ].forEach(([cx, cy]) => {
      ctx.fillStyle = 'rgba(203, 213, 225, 0.09)';
      ctx.beginPath();
      ctx.arc(cx, cy, 7, 0, Math.PI * 2);
      ctx.fill();
    });

    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy) as THREE.CanvasTexture;
  }

  private createCrispBlackCurtainTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#0c0d11';
    ctx.fillRect(0, 0, 1024, 512);
    // Natural heavy stage molton fabric folds with soft shadow depth
    for (let x = 0; x < 1024; x += 42) {
      const grad = ctx.createLinearGradient(x, 0, x + 42, 0);
      grad.addColorStop(0, '#07080a');
      grad.addColorStop(0.35, '#171920');
      grad.addColorStop(0.55, '#1d2029');
      grad.addColorStop(1, '#08090c');
      ctx.fillStyle = grad;
      ctx.fillRect(x, 0, 42, 512);
    }
    // Fine woven cloth grain (2 batched path fills instead of 6000 fillRect calls)
    ctx.fillStyle = 'rgba(255,255,255,0.018)';
    ctx.beginPath();
    for (let i = 0; i < 6000; i += 2) {
      ctx.rect((i * 173) % 1024, (i * 97) % 512, 2, 4);
    }
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    ctx.beginPath();
    for (let i = 1; i < 6000; i += 2) {
      ctx.rect((i * 173) % 1024, (i * 97) % 512, 2, 4);
    }
    ctx.fill();
    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy) as THREE.CanvasTexture;
  }

  private createCrispSandyCourtyardTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 1024;
    const ctx = c.getContext('2d', { willReadFrequently: true })!;

    // Photorealistic Javanese outdoor field turf (grounded olive/earth green — zero cartoon neon green!)
    ctx.fillStyle = '#3a4c28';
    ctx.fillRect(0, 0, 1024, 1024);

    let seed = 314159;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    // Organic large-scale soil/damp-turf/dry-meadow mottling (breaks up tiling & adds real photographic depth)
    const patchTones = [
      'rgba(74, 88, 45, 0.24)',
      'rgba(43, 59, 28, 0.28)',
      'rgba(96, 86, 56, 0.22)', // worn dusty soil patch
      'rgba(61, 76, 38, 0.25)',
      'rgba(84, 72, 48, 0.18)', // dry earth/straw
    ];
    for (let p = 0; p < 160; p++) {
      const px = rand() * 1024;
      const py = rand() * 1024;
      const pr = 26 + rand() * 72;
      const g = ctx.createRadialGradient(px, py, pr * 0.1, px, py, pr);
      g.addColorStop(0, patchTones[p % patchTones.length]);
      g.addColorStop(1, 'rgba(58, 76, 40, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fine soil pebbles & dry humus underneath grass blades (direct ImageData)
    const img = ctx.getImageData(0, 0, 1024, 1024);
    const data = img.data;
    for (let s = 0; s < 14000; s++) {
      const sx = (rand() * 1021) | 0;
      const sy = (rand() * 1021) | 0;
      const sz = rand() > 0.5 ? 2 : 1;
      const tone = s % 3;
      const dr = tone === 0 ? 12 : tone === 1 ? -18 : 26;
      const dg = tone === 0 ? 2 : tone === 1 ? -22 : 20;
      const db = tone === 0 ? -8 : tone === 1 ? -14 : 8;
      for (let dy = 0; dy < sz; dy++) {
        for (let dx = 0; dx < sz; dx++) {
          const idx = ((sy + dy) * 1024 + (sx + dx)) * 4;
          data[idx] = Math.max(0, Math.min(255, data[idx] + dr));
          data[idx + 1] = Math.max(0, Math.min(255, data[idx + 1] + dg));
          data[idx + 2] = Math.max(0, Math.min(255, data[idx + 2] + db));
        }
      }
    }
    ctx.putImageData(img, 0, 0);

    // Realistic muted olive, dry-straw, and shadowed tropical grass blades (8 batched stroke passes)
    const bladePalette = [
      '#28381b',
      '#314421',
      '#3c5228',
      '#485e30',
      '#546a37',
      '#61733d',
      '#6e6a42', // sun-dried straw blade
      '#243318',
    ];
    ctx.lineWidth = 1.25;
    for (let p = 0; p < bladePalette.length; p++) {
      ctx.strokeStyle = bladePalette[p];
      ctx.beginPath();
      for (let i = 0; i < 2500; i++) {
        const x = rand() * 1024;
        const y = rand() * 1024;
        const len = 4.0 + rand() * 6.5;
        const lean = (rand() - 0.5) * 4.5;
        ctx.moveTo(x, y);
        ctx.lineTo(x + lean, y - len);
      }
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(24, 24);
    return configureColorTexture(tex, maxAnisotropy) as THREE.CanvasTexture;
  }

  private createCrispHouseFacadeTex(isLeft: boolean, maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    // Photorealistic weathered Indonesian village stucco wall with top eave shadow & bottom damp gradient
    const wallGrad = ctx.createLinearGradient(0, 0, 0, 512);
    wallGrad.addColorStop(0, isLeft ? '#b8ae99' : '#aeb7bc'); // roof eave ambient occlusion
    wallGrad.addColorStop(0.14, isLeft ? '#ddd5c2' : '#d2d8dc');
    wallGrad.addColorStop(0.75, isLeft ? '#d3cbb8' : '#c6cdd1');
    wallGrad.addColorStop(1, isLeft ? '#9d937f' : '#8d969c');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle plaster micro-grain & tropical rain-streak patina
    let seed = isLeft ? 104729 : 224737;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    ctx.fillStyle = 'rgba(255,255,255,0.035)';
    ctx.beginPath();
    for (let i = 0; i < 2100; i++) {
      ctx.rect(rand() * 512, rand() * 400, 2 + rand() * 3, 2 + rand() * 3);
    }
    ctx.fill();
    ctx.fillStyle = 'rgba(42,36,28,0.045)';
    ctx.beginPath();
    for (let i = 0; i < 2100; i++) {
      ctx.rect(rand() * 512, rand() * 400, 2 + rand() * 3, 2 + rand() * 3);
    }
    ctx.fill();
    for (let s = 0; s < 28; s++) {
      const sx = rand() * 512;
      const streakG = ctx.createLinearGradient(sx, 0, sx, 110 + rand() * 120);
      streakG.addColorStop(0, 'rgba(38, 34, 28, 0.14)');
      streakG.addColorStop(1, 'rgba(38, 34, 28, 0)');
      ctx.fillStyle = streakG;
      ctx.fillRect(sx, 0, 4 + rand() * 10, 180);
    }

    // Textured Andesit / natural stone lower dado with mortar joints
    ctx.fillStyle = isLeft ? '#6d6253' : '#525d69';
    ctx.fillRect(0, 390, 512, 122);
    for (let y = 394; y < 512; y += 22) {
      for (let x = 0; x < 512; x += 48) {
        const off = ((y / 22) % 2) * 24;
        ctx.fillStyle =
          rand() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.12)';
        ctx.fillRect(x + off + 1, y + 1, 45, 19);
      }
    }

    // Recessed Hardwood Front Door (Jati wood panels + frame shadow)
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(210, 206, 94, 300);
    const doorGrad = ctx.createLinearGradient(216, 210, 298, 500);
    doorGrad.addColorStop(0, '#5a381f');
    doorGrad.addColorStop(0.5, '#472b16');
    doorGrad.addColorStop(1, '#361f0f');
    ctx.fillStyle = doorGrad;
    ctx.fillRect(216, 210, 82, 290);
    ctx.strokeStyle = '#2b180b';
    ctx.lineWidth = 6;
    ctx.strokeRect(216, 210, 82, 290);
    ctx.strokeStyle = 'rgba(0,0,0,0.38)';
    ctx.lineWidth = 3;
    ctx.strokeRect(228, 228, 58, 110);
    ctx.strokeRect(228, 354, 58, 124);
    ctx.fillStyle = '#d4af37';
    ctx.fillRect(284, 344, 6, 18); // brass door handle

    // Recessed Wooden Frame Windows with realistic dark sky reflection + mullions
    [62, 348].forEach((wx) => {
      ctx.fillStyle = 'rgba(0,0,0,0.24)';
      ctx.fillRect(wx - 4, 189, 110, 152);
      ctx.fillStyle = '#3c2414';
      ctx.fillRect(wx, 185, 102, 145);
      const glassGrad = ctx.createLinearGradient(wx + 10, 195, wx + 92, 320);
      glassGrad.addColorStop(0, '#2a3c4f');
      glassGrad.addColorStop(0.45, '#131d29');
      glassGrad.addColorStop(1, '#0b1017');
      ctx.fillStyle = glassGrad;
      ctx.fillRect(wx + 10, 195, 82, 125);
      // Soft diagonal sky reflection across glass pane
      ctx.fillStyle = 'rgba(186, 218, 245, 0.13)';
      ctx.beginPath();
      ctx.moveTo(wx + 14, 280);
      ctx.lineTo(wx + 66, 198);
      ctx.lineTo(wx + 86, 198);
      ctx.lineTo(wx + 34, 280);
      ctx.closePath();
      ctx.fill();
      // Wooden cross muntins & upper ventilation roster
      ctx.fillStyle = '#3c2414';
      ctx.fillRect(wx + 48, 195, 6, 125);
      ctx.fillRect(wx + 10, 248, 82, 6);
    });
    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy) as THREE.CanvasTexture;
  }

  private createCrispTerracottaRoofTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    // Authentic sun-baked Javanese clay genteng tiles with weathering & underlap shadows
    ctx.fillStyle = '#6f321d';
    ctx.fillRect(0, 0, 512, 512);
    let seed = 44219;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const clayTones = ['#8e3f24', '#82371e', '#98472b', '#75311b', '#6d3523', '#7f3c26'];
    for (let y = 0; y < 512; y += 32) {
      // Deep shadow under overlapping tile row
      const rowShadow = ctx.createLinearGradient(0, y + 22, 0, y + 32);
      rowShadow.addColorStop(0, 'rgba(15, 7, 4, 0)');
      rowShadow.addColorStop(1, 'rgba(15, 7, 4, 0.58)');
      for (let x = 0; x < 512; x += 32) {
        const base = clayTones[Math.floor(rand() * clayTones.length)];
        // Curved tile cylindrical highlight
        const tg = ctx.createLinearGradient(x, y, x + 32, y);
        tg.addColorStop(0, '#4c2012');
        tg.addColorStop(0.35, base);
        tg.addColorStop(0.65, base);
        tg.addColorStop(1, '#3e1a0e');
        ctx.fillStyle = tg;
        ctx.fillRect(x + 1, y + 1, 30, 29);

        // Occasional dark tropical moss/soot weathering on older clay tiles
        if (rand() < 0.24) {
          ctx.fillStyle = `rgba(30, 28, 22, ${(0.18 + rand() * 0.26).toFixed(2)})`;
          ctx.fillRect(x + 2, y + 2, 28, 26);
        }
      }
      ctx.fillStyle = rowShadow;
      ctx.fillRect(0, y + 22, 512, 10);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 2);
    return configureColorTexture(tex, maxAnisotropy) as THREE.CanvasTexture;
  }

  private createCrispTropicalFoliageTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#1e3318';
    ctx.fillRect(0, 0, 512, 512);
    const colors = ['#182b13', '#27421d', '#335225', '#3f612c', '#203818', '#4a6b31'];
    let seed = 82711;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 1200; i++) {
      const lx = rand() * 512;
      const ly = rand() * 512;
      const rx = 8 + rand() * 14;
      const ry = 3.5 + rand() * 6;
      const ang = rand() * Math.PI;
      ctx.fillStyle = colors[Math.floor(rand() * colors.length)];
      ctx.beginPath();
      ctx.ellipse(lx, ly, rx, ry, ang, 0, Math.PI * 2);
      ctx.fill();
    }
    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy) as THREE.CanvasTexture;
  }

  private createCrispTreeBarkTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    // Realistic weathered tropical hardwood bark (fissures, ash-brown highlights, moss)
    ctx.fillStyle = '#3f3428';
    ctx.fillRect(0, 0, 256, 512);
    let seed = 66109;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 240; i++) {
      const bx = rand() * 256;
      const by = rand() * 512;
      const bw = 2 + rand() * 7;
      const bh = 28 + rand() * 88;
      ctx.fillStyle =
        rand() > 0.55
          ? 'rgba(26, 20, 14, 0.52)'
          : rand() > 0.25
          ? 'rgba(98, 84, 68, 0.36)'
          : 'rgba(66, 78, 46, 0.26)'; // subtle trunk moss/lichen
      ctx.fillRect(bx, by, bw, bh);
    }
    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy) as THREE.CanvasTexture;
  }

  private createCrispGensetPanelTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#eab308';
    ctx.fillRect(0, 0, 1024, 512);
    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, 400, 1024, 112);

    // Acoustic Louvers
    for (let x = 50; x < 420; x += 28) {
      ctx.fillStyle = '#27272a';
      ctx.fillRect(x, 70, 16, 280);
    }
    // Control Window + Branding
    ctx.fillStyle = '#09090b';
    ctx.fillRect(500, 68, 460, 150);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 48px sans-serif';
    ctx.fillText('BPA SILENT 150 kVA', 522, 134);
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 26px monospace';
    ctx.fillText('220V / 380V 3-PHASE GENERATOR', 525, 185);

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(520, 245, 220, 120);
    ctx.fillStyle = '#10b981';
    ctx.font = 'bold 30px monospace';
    ctx.fillText('50.0 Hz · OK', 540, 315);

    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy) as THREE.CanvasTexture;
  }

  private createCrispTruckLiveryTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 512;
    const ctx = c.getContext('2d')!;

    // Glossy Pearl White Cargo Bed Paint with subtle automotive panel gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 512);
    bgGrad.addColorStop(0, '#ffffff');
    bgGrad.addColorStop(0.55, '#f8fafc');
    bgGrad.addColorStop(1, '#e2e8f0');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1024, 512);

    // Subtle horizontal sheet-metal plank seams
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.09)';
    ctx.lineWidth = 2;
    for (let y = 86; y < 512; y += 86) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(1024, y);
      ctx.stroke();
    }

    // Dynamic Diagonal Cyan-Blue & Carbon Black Racing Graphic Splash
    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    ctx.moveTo(0, 420);
    ctx.lineTo(1024, 72);
    ctx.lineTo(1024, 248);
    ctx.lineTo(0, 472);
    ctx.closePath();
    ctx.fill();

    const cyanGrad = ctx.createLinearGradient(0, 320, 1024, 20);
    cyanGrad.addColorStop(0, '#0284c7');
    cyanGrad.addColorStop(0.5, '#0ea5e9');
    cyanGrad.addColorStop(1, '#0369a1');
    ctx.fillStyle = cyanGrad;
    ctx.beginPath();
    ctx.moveTo(0, 318);
    ctx.lineTo(1024, 18);
    ctx.lineTo(1024, 152);
    ctx.lineTo(0, 412);
    ctx.closePath();
    ctx.fill();

    // Accent Silver Pinstripe
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 316);
    ctx.lineTo(1024, 16);
    ctx.stroke();

    // 18" Subwoofer Driver Graphic on Cargo Bed
    ctx.fillStyle = '#020617';
    ctx.beginPath();
    ctx.arc(172, 266, 118, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(172, 266, 98, 0, Math.PI * 2);
    ctx.stroke();
    const coneGrad = ctx.createRadialGradient(160, 250, 10, 172, 266, 82);
    coneGrad.addColorStop(0, '#334155');
    coneGrad.addColorStop(0.7, '#1e293b');
    coneGrad.addColorStop(1, '#090d16');
    ctx.fillStyle = coneGrad;
    ctx.beginPath();
    ctx.arc(172, 266, 80, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    ctx.arc(172, 266, 33, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Bold White & Black-Outlined "BPA BANGTO PRO AUDIO" Text
    ctx.fillStyle = 'rgba(9, 13, 22, 0.94)';
    ctx.fillRect(298, 286, 668, 76);
    ctx.strokeStyle = '#0ea5e9';
    ctx.lineWidth = 3;
    ctx.strokeRect(298, 286, 668, 76);

    ctx.lineWidth = 11;
    ctx.strokeStyle = '#090d16';
    ctx.font = 'italic 900 152px sans-serif';
    ctx.strokeText('BPA', 328, 272);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('BPA', 328, 272);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'italic 900 48px sans-serif';
    ctx.fillText('BANGTO PRO AUDIO', 322, 341);

    ctx.fillStyle = '#0284c7';
    ctx.font = 'bold 24px monospace';
    ctx.fillText('SOUND SYSTEM  ·  FULL HOREG RIG', 342, 418);

    // Lower amber reflector markers along bed rail
    for (let rx = 70; rx <= 950; rx += 220) {
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(rx, 480, 42, 12);
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2;
      ctx.strokeRect(rx, 480, 42, 12);
    }

    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy) as THREE.CanvasTexture;
  }

  private createCrispTruckCabFrontTex(maxAnisotropy: number): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 192;
    const ctx = canvas.getContext('2d')!;

    // Glossy Cyan-Blue & Carbon Black Front Fascia Nameplate ("BPA BANGTO PRO AUDIO")
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(0, 0, 512, 192);
    ctx.fillStyle = '#090d16';
    ctx.fillRect(18, 16, 476, 160);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.strokeRect(18, 16, 476, 160);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'italic 900 72px sans-serif';
    ctx.fillText('BPA', 36, 102);

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'italic 900 28px sans-serif';
    ctx.fillText('BANGTO PRO AUDIO', 194, 74);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 17px monospace';
    ctx.fillText('S O U N D   F O R   L I F E', 196, 114);

    ctx.fillStyle = '#0284c7';
    ctx.fillRect(36, 134, 440, 22);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('CANTER HD125 · KAROSERI SOUND SYSTEM INDONESIA', 62, 150);

    return configureColorTexture(new THREE.CanvasTexture(canvas), maxAnisotropy) as THREE.CanvasTexture;
  }

  private createCrispTruckRearTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d')!;

    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#f8fafc');
    grad.addColorStop(1, '#e2e8f0');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Top cyan-blue & dark header band
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 14, 512, 92);
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(0, 106, 512, 16);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'italic 900 44px sans-serif';
    ctx.fillText('BPA', 28, 72);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'italic 900 26px sans-serif';
    ctx.fillText('BANGTO PRO AUDIO', 138, 66);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('UTAMAKAN KESELAMATAN · SOUND HOREG', 140, 92);

    // Reflective red/white safety chevrons on lower corners
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#dc2626' : '#f8fafc';
      ctx.fillRect(14 + i * 22, 198, 22, 42);
      ctx.fillRect(366 + i * 22, 198, 22, 42);
    }

    // Center white/black Indonesian plate "B 9125 BPA"
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(176, 152, 160, 62);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3;
    ctx.strokeRect(180, 156, 152, 54);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px monospace';
    ctx.fillText('B 9125 BPA', 186, 190);
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 11px monospace';
    ctx.fillText('11 · 29', 234, 206);

    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy) as THREE.CanvasTexture;
  }

  private createCrispTruckVisorTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const ctx = c.getContext('2d')!;

    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, 512, 128);
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(0, 0, 512, 14);
    ctx.fillRect(0, 114, 512, 14);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'italic 900 38px sans-serif';
    ctx.fillText('Bangto Pro Audio', 88, 66);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('S O U N D   S Y S T E M   ·   B P A', 62, 100);

    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy) as THREE.CanvasTexture;
  }

  private createCrispTruckDashTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 192;
    const ctx = c.getContext('2d')!;

    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, 512, 192);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 504, 184);

    // Tachometer (left) & Speedometer (right)
    [
      { cx: 140, cy: 96, r: 68, title: 'RPM x1000', needleAngle: -0.9 },
      { cx: 372, cy: 96, r: 68, title: 'KM/H', needleAngle: -2.1 },
    ].forEach((d) => {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(d.cx, d.cy, d.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 4;
      ctx.stroke();

      for (let t = 0; t <= 10; t++) {
        const a = Math.PI * 0.75 + (t / 10) * Math.PI * 1.5;
        ctx.strokeStyle = t >= 8 ? '#ef4444' : '#e2e8f0';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(d.cx + Math.cos(a) * (d.r - 14), d.cy + Math.sin(a) * (d.r - 14));
        ctx.lineTo(d.cx + Math.cos(a) * (d.r - 4), d.cy + Math.sin(a) * (d.r - 4));
        ctx.stroke();
      }
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(d.cx, d.cy);
      ctx.lineTo(
        d.cx + Math.cos(d.needleAngle) * (d.r - 14),
        d.cy + Math.sin(d.needleAngle) * (d.r - 14)
      );
      ctx.stroke();

      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 12px monospace';
      ctx.fillText(d.title, d.cx - 32, d.cy + 36);
    });

    // Center Digital Trip & Air Pressure Display
    ctx.fillStyle = '#082f49';
    ctx.fillRect(222, 42, 68, 108);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.strokeRect(222, 42, 68, 108);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('BPA', 240, 68);
    ctx.fillStyle = '#22c55e';
    ctx.font = 'bold 13px monospace';
    ctx.fillText('120PSI', 230, 96);
    ctx.fillStyle = '#f8fafc';
    ctx.fillText('24.4V', 233, 124);

    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy, false) as THREE.CanvasTexture;
  }

  private createCrispTruckTarpTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d')!;

    ctx.fillStyle = '#3c434e';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle canvas tarpaulin woven pattern
    ctx.strokeStyle = 'rgba(255,255,255,0.075)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 512; i += 6) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }

    // Subtle hoop drape tension bands across length
    for (let z = 64; z < 512; z += 128) {
      const grad = ctx.createLinearGradient(0, z - 36, 0, z + 36);
      grad.addColorStop(0, 'rgba(0,0,0,0.06)');
      grad.addColorStop(0.5, 'rgba(255,255,255,0.14)');
      grad.addColorStop(1, 'rgba(0,0,0,0.06)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, z - 36, 512, 72);
    }

    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy) as THREE.CanvasTexture;
  }

  private createTireTreadBumpTex(maxAnisotropy: number): THREE.CanvasTexture {
    const s = 256;
    const c = document.createElement('canvas');
    c.width = s;
    c.height = s;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#505050';
    ctx.fillRect(0, 0, s, s);
    // Heavy truck rib + lug blocks
    ctx.fillStyle = '#e0e0e0';
    for (let y = 0; y < s; y += 24) {
      ctx.fillRect(14, y + 3, 48, 16);
      ctx.fillRect(76, y + 8, 44, 14);
      ctx.fillRect(136, y + 8, 44, 14);
      ctx.fillRect(194, y + 3, 48, 16);
    }
    return configureDataTexture(new THREE.CanvasTexture(c), maxAnisotropy, 1, 6) as THREE.CanvasTexture;
  }

  private createStackFallbackTex(tier: number, maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 384;
    const ctx = c.getContext('2d')!;
    if (tier === 4) {
      // U-notched 6-Horn Top Array
      ctx.clearRect(0, 0, 512, 384);
      // Left 2 horns
      ctx.fillStyle = '#181a20';
      ctx.fillRect(4, 4, 166, 376);
      // Center 2 lower horns
      ctx.fillRect(176, 74, 160, 306);
      // Right 2 horns
      ctx.fillRect(342, 4, 166, 376);
      ctx.strokeStyle = '#3f3f46';
      ctx.lineWidth = 6;
      [
        [14, 14, 146, 174],
        [14, 196, 146, 174],
        [184, 82, 144, 140],
        [184, 232, 144, 140],
        [352, 14, 146, 174],
        [352, 196, 146, 174],
      ].forEach(([x, y, rw, rh]) => {
        ctx.fillStyle = '#090b0f';
        ctx.fillRect(x, y, rw, rh);
        ctx.strokeRect(x, y, rw, rh);
      });
    } else if (tier === 1) {
      // Double 18" Upper Mesh Grille + 8 Open Reflex Chambers
      ctx.fillStyle = '#14161a';
      ctx.fillRect(0, 0, 512, 384);
      ctx.fillStyle = '#090b0e';
      ctx.fillRect(18, 16, 232, 128);
      ctx.fillRect(262, 16, 232, 128);
      ctx.strokeStyle = '#2e323b';
      ctx.lineWidth = 8;
      ctx.strokeRect(18, 16, 232, 128);
      ctx.strokeRect(262, 16, 232, 128);
      for (let col = 0; col < 4; col++) {
        for (let row = 0; row < 2; row++) {
          ctx.fillStyle = '#050608';
          ctx.fillRect(18 + col * 120, 160 + row * 105, 110, 96);
        }
      }
    } else if (tier === 3) {
      // Deep W-Bin Flare Horn + 4 Side Vents
      ctx.fillStyle = '#181a1f';
      ctx.fillRect(0, 0, 512, 384);
      ctx.fillStyle = '#06070a';
      ctx.fillRect(92, 18, 328, 348);
      ctx.fillStyle = '#272a33';
      ctx.fillRect(204, 184, 104, 16);
      [
        [24, 56],
        [24, 240],
        [446, 56],
        [446, 240],
      ].forEach(([vx, vy]) => {
        ctx.fillStyle = '#090a0d';
        ctx.fillRect(vx, vy, 42, 64);
      });
    } else {
      // Narrower Low-Mid Full Grille
      ctx.fillStyle = '#14161b';
      ctx.fillRect(0, 0, 512, 384);
      ctx.fillStyle = '#090a0e';
      ctx.fillRect(22, 22, 468, 340);
    }
    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy) as THREE.CanvasTexture;
  }

  private createIndividualAmpFallback(
    label: string,
    bgHex: string,
    fgHex: string,
    maxAnisotropy: number
  ): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 160;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 512, 160);
    ctx.fillStyle = '#090b0f';
    ctx.fillRect(24, 16, 220, 46);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px monospace';
    ctx.fillText(label, 30, 45);
    ctx.fillStyle = fgHex;
    ctx.fillRect(26, 78, 460, 60);
    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy) as THREE.CanvasTexture;
  }

  private createBpaHouseWallTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    // Modern warm ivory/cream exterior plaster + slate Andesit stone dado
    ctx.fillStyle = '#ebe4d5';
    ctx.fillRect(0, 0, 1024, 512);

    // Subtle horizontal architectural plaster grooves
    ctx.strokeStyle = 'rgba(120, 108, 92, 0.25)';
    ctx.lineWidth = 2;
    for (let y = 40; y < 380; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(1024, y);
      ctx.stroke();
    }

    // Lower Andesit Natural Stone Plinth (batu alam)
    ctx.fillStyle = '#474a51';
    ctx.fillRect(0, 380, 1024, 132);
    for (let y = 384; y < 512; y += 26) {
      for (let x = 0; x < 1024; x += 68) {
        ctx.fillStyle = ((x + y) / 2) % 3 === 0 ? '#575b63' : '#3a3d43';
        ctx.fillRect(x + 2, y + 2, 64, 22);
      }
    }

    // Vertical Cyan-Blue BPA Signature Trim Stripe
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(26, 0, 14, 380);
    ctx.fillRect(984, 0, 14, 380);

    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy) as THREE.CanvasTexture;
  }

  private createBpaHouseSignTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 160;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, 512, 160);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 496, 144);

    ctx.fillStyle = '#ffffff';
    drawFittedCanvasText(ctx, 'RUMAH BPA', 256, 52, 444, 42, 'italic 900', 'sans-serif', 'center', 'middle');
    ctx.fillStyle = '#38bdf8';
    drawFittedCanvasText(ctx, 'BANGTO PRO AUDIO · CREW & STUDIO', 256, 98, 444, 21, 'bold', 'sans-serif', 'center', 'middle');
    ctx.fillStyle = '#f59e0b';
    drawFittedCanvasText(ctx, 'SOUND SYSTEM PRODUCTION HOUSE', 256, 130, 444, 14, 'bold', 'monospace', 'center', 'middle');
    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy) as THREE.CanvasTexture;
  }

  private createBpaWarehouseWallTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    // Industrial White-Pearl Corrugated Spandek Cladding + Anthracite Lower Masonry
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 0, 1024, 512);
    for (let x = 0; x < 1024; x += 24) {
      ctx.fillStyle = x % 48 === 0 ? '#cbd5e1' : '#f1f5f9';
      ctx.fillRect(x, 0, 12, 360);
    }

    // BPA Cyan-Blue & Black Corporate Speed Band across mid wall
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(0, 290, 1024, 42);
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 332, 1024, 24);

    // Concrete Masonry Dado
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 356, 1024, 156);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 3;
    for (let y = 360; y < 512; y += 38) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(1024, y);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    return configureColorTexture(tex, maxAnisotropy) as THREE.CanvasTexture;
  }

  private createBpaWarehouseBannerTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, 1024, 256);

    // Diagonal Cyan Racing Accent
    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(310, 0);
    ctx.lineTo(250, 256);
    ctx.lineTo(0, 256);
    ctx.closePath();
    ctx.fill();

    // Dual 18" Sub Badge Left
    ctx.fillStyle = '#020617';
    ctx.beginPath();
    ctx.arc(130, 128, 86, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(130, 128, 52, 0, Math.PI * 2);
    ctx.fill();

    // Header Typography (auto-fitted within right panel 286..988)
    ctx.fillStyle = '#ffffff';
    drawFittedCanvasText(ctx, 'GUDANG MARKAS BPA', 286, 86, 696, 64, 'italic 900', 'sans-serif', 'left', 'middle');

    ctx.fillStyle = '#38bdf8';
    drawFittedCanvasText(ctx, 'BANGTO PRO AUDIO · SOUND SYSTEM', 290, 146, 692, 33, 'bold', 'sans-serif', 'left', 'middle');

    ctx.fillStyle = '#fbbf24';
    drawFittedCanvasText(ctx, 'RENTAL AUDIO HOREG · WORKSHOP POWER & SPEAKER', 292, 198, 690, 20, 'bold', 'monospace', 'left', 'middle');

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 1016, 248);

    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy) as THREE.CanvasTexture;
  }

  private createRollingDoorTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d', { willReadFrequently: true })!;
    ctx.fillStyle = '#475569';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 22) {
      ctx.fillStyle = '#64748b';
      ctx.fillRect(0, y, 512, 12);
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, y + 12, 512, 10);
    }
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(0, 472, 512, 40);
    ctx.fillStyle = '#ffffff';
    drawFittedCanvasText(ctx, 'BPA MARKAS AUDIO LOADING BAY', 256, 492, 464, 24, 'bold', 'sans-serif', 'center', 'middle');
    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy) as THREE.CanvasTexture;
  }

  private createPavedConcreteTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    // Realistic weathered poured concrete warehouse loading bay apron
    ctx.fillStyle = '#6c7075';
    ctx.fillRect(0, 0, 512, 512);

    let seed = 55103;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    // Subtle poured slab aggregate & damp weathering stains
    for (let p = 0; p < 65; p++) {
      const px = rand() * 512;
      const py = rand() * 512;
      const pr = 18 + rand() * 48;
      const g = ctx.createRadialGradient(px, py, 2, px, py, pr);
      g.addColorStop(0, rand() > 0.45 ? 'rgba(54, 57, 62, 0.22)' : 'rgba(138, 140, 134, 0.16)');
      g.addColorStop(1, 'rgba(108, 112, 117, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fine mineral grit across concrete (direct ImageData)
    const img = ctx.getImageData(0, 0, 512, 512);
    const data = img.data;
    for (let i = 0; i < 12000; i++) {
      const x = (rand() * 510) | 0;
      const y = (rand() * 510) | 0;
      const v = (78 + rand() * 58) | 0;
      const idx = (y * 512 + x) * 4;
      data[idx] = Math.round(data[idx] * 0.68 + v * 0.32);
      data[idx + 1] = Math.round(data[idx + 1] * 0.68 + v * 0.32);
      data[idx + 2] = Math.round(data[idx + 2] * 0.68 + (v - 2) * 0.32);
    }
    ctx.putImageData(img, 0, 0);

    // Clean expansion joints & subtle chamfered slab edges (2x2 large industrial slabs)
    ctx.strokeStyle = 'rgba(28, 30, 34, 0.65)';
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, 509, 509);
    ctx.beginPath();
    ctx.moveTo(256, 0);
    ctx.lineTo(256, 512);
    ctx.moveTo(0, 256);
    ctx.lineTo(512, 256);
    ctx.stroke();

    // Subtle tire scuff smudge near loading bay
    ctx.fillStyle = 'rgba(24, 24, 26, 0.12)';
    ctx.fillRect(110, 0, 28, 512);
    ctx.fillRect(364, 0, 28, 512);

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 6);
    return configureColorTexture(tex, maxAnisotropy) as THREE.CanvasTexture;
  }

  private createGrassLawnTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    // Grounded natural tropical village meadow turf (matches courtyard realism)
    ctx.fillStyle = '#384b26';
    ctx.fillRect(0, 0, 512, 512);
    let seed = 20291;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let p = 0; p < 160; p++) {
      const px = rand() * 512;
      const py = rand() * 512;
      const pr = 14 + rand() * 32;
      const g = ctx.createRadialGradient(px, py, 2, px, py, pr);
      g.addColorStop(
        0,
        p % 3 === 0
          ? 'rgba(72, 88, 44, 0.25)'
          : p % 3 === 1
          ? 'rgba(38, 52, 24, 0.28)'
          : 'rgba(92, 82, 54, 0.18)'
      );
      g.addColorStop(1, 'rgba(56, 75, 38, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }
    const blades = ['#263719', '#324721', '#42592c', '#526835', '#616d3b', '#6c663e'];
    ctx.lineWidth = 1.0;
    for (let b = 0; b < blades.length; b++) {
      ctx.strokeStyle = blades[b];
      ctx.beginPath();
      for (let i = 0; i < 1500; i++) {
        const gx = rand() * 512;
        const gy = rand() * 512;
        ctx.moveTo(gx, gy);
        ctx.lineTo(gx + (rand() - 0.5) * 3.2, gy - (3.5 + rand() * 5));
      }
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(18, 18);
    return configureColorTexture(tex, maxAnisotropy) as THREE.CanvasTexture;
  }

  private createVillageRoadTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d', { willReadFrequently: true })!;
    // Authentic Indonesian weathered hotmix asphalt road with aggregate grain, tire tracks & dusty verge
    ctx.fillStyle = '#383b40';
    ctx.fillRect(0, 0, 512, 512);

    let seed = 99401;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    // Subtle dark oil-sheen center & slightly lighter worn dual tire wheel-tracks
    const trackGrad = ctx.createLinearGradient(0, 0, 512, 0);
    trackGrad.addColorStop(0.0, 'rgba(92, 82, 66, 0.32)');
    trackGrad.addColorStop(0.14, 'rgba(42, 45, 50, 0.08)');
    trackGrad.addColorStop(0.28, 'rgba(84, 88, 94, 0.22)'); // left wheel wear
    trackGrad.addColorStop(0.5, 'rgba(20, 22, 26, 0.24)'); // center oil/exhaust darkening
    trackGrad.addColorStop(0.72, 'rgba(84, 88, 94, 0.22)'); // right wheel wear
    trackGrad.addColorStop(0.86, 'rgba(42, 45, 50, 0.08)');
    trackGrad.addColorStop(1.0, 'rgba(92, 82, 66, 0.32)');
    ctx.fillStyle = trackGrad;
    ctx.fillRect(0, 0, 512, 512);

    // High-density crushed stone aggregate mineral speckle (direct ImageData)
    const img = ctx.getImageData(0, 0, 512, 512);
    const data = img.data;
    for (let i = 0; i < 26000; i++) {
      const px = (rand() * 510) | 0;
      const py = (rand() * 510) | 0;
      const n = rand();
      const shade = n > 0.88 ? 112 : n < 0.16 ? 26 : ((46 + n * 38) | 0);
      const sz = n > 0.5 ? 2 : 1;
      for (let dy = 0; dy < sz; dy++) {
        for (let dx = 0; dx < sz; dx++) {
          const idx = ((py + dy) * 512 + (px + dx)) * 4;
          data[idx] = Math.round(data[idx] * 0.45 + shade * 0.55);
          data[idx + 1] = Math.round(data[idx + 1] * 0.45 + shade * 0.55);
          data[idx + 2] = Math.round(data[idx + 2] * 0.45 + (shade + 2) * 0.55);
        }
      }
    }
    ctx.putImageData(img, 0, 0);

    // Subtle weathered tar-sealed hairline cracks
    ctx.strokeStyle = 'rgba(15, 16, 18, 0.48)';
    ctx.lineWidth = 1.6;
    for (let cr = 0; cr < 4; cr++) {
      let cx = 60 + rand() * 390;
      let cy = rand() * 512;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      for (let step = 0; step < 9; step++) {
        cx += (rand() - 0.5) * 38;
        cy += 18 + rand() * 24;
        ctx.lineTo(cx, cy);
      }
      ctx.stroke();
    }

    // Realistic roadside dust & soil edge accumulation
    const leftDust = ctx.createLinearGradient(0, 0, 74, 0);
    leftDust.addColorStop(0, 'rgba(128, 108, 82, 0.52)');
    leftDust.addColorStop(0.45, 'rgba(128, 108, 82, 0.16)');
    leftDust.addColorStop(1, 'rgba(128, 108, 82, 0)');
    ctx.fillStyle = leftDust;
    ctx.fillRect(0, 0, 74, 512);

    const rightDust = ctx.createLinearGradient(438, 0, 512, 0);
    rightDust.addColorStop(0, 'rgba(128, 108, 82, 0)');
    rightDust.addColorStop(0.55, 'rgba(128, 108, 82, 0.16)');
    rightDust.addColorStop(1, 'rgba(128, 108, 82, 0.52)');
    ctx.fillStyle = rightDust;
    ctx.fillRect(438, 0, 74, 512);

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 10);
    return configureColorTexture(tex, maxAnisotropy) as THREE.CanvasTexture;
  }

  private createWarungBannerTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    // Classic bright Indonesian Pecel / Soto / Kopi vinyl spanduk with safe 48px horizontal margins
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(0, 0, 1024, 256);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 0, 1024, 50);
    ctx.fillStyle = '#15803d';
    ctx.fillRect(0, 204, 1024, 52);

    ctx.fillStyle = '#ffffff';
    drawFittedCanvasText(ctx, 'SEDIA ANEKA MASAKAN RUMAHAN & MINUMAN SEGAR', 512, 26, 920, 25, 'bold', 'sans-serif', 'center', 'middle');

    ctx.fillStyle = '#991b1b';
    drawFittedCanvasText(ctx, 'WARUNG MBAK YANTI', 512, 108, 920, 68, 'italic 900', 'sans-serif', 'center', 'middle');

    ctx.fillStyle = '#0f172a';
    drawFittedCanvasText(ctx, 'SOTO AYAM · NASI GORENG · KOPI HITAM · ES TEH', 512, 170, 920, 32, 'bold', 'sans-serif', 'center', 'middle');

    ctx.fillStyle = '#fef08a';
    drawFittedCanvasText(ctx, 'BUKA 24 JAM · MENERIMA PESANAN KRU SOUND', 512, 230, 920, 23, 'bold', 'monospace', 'center', 'middle');

    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 1016, 248);
    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy) as THREE.CanvasTexture;
  }

  private createWarungAltBannerTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    // Warm Orange & Navy Indonesian Warung Bakso / Mie Ayam / Es Kelapa Spanduk with safe margins
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(0, 0, 1024, 256);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(16, 16, 992, 144);

    ctx.fillStyle = '#fde047';
    drawFittedCanvasText(ctx, 'WARUNG BAKSO & KOPI GIRAS', 512, 66, 920, 60, 'italic 900', 'sans-serif', 'center', 'middle');

    ctx.fillStyle = '#f8fafc';
    drawFittedCanvasText(ctx, 'MIE AYAM · BAKSO URAT · GORENGAN HANGAT · ROKOK', 512, 128, 920, 28, 'bold', 'sans-serif', 'center', 'middle');

    ctx.fillStyle = '#ffffff';
    drawFittedCanvasText(ctx, 'ES CAMPUR · KOPI SUSU · KELONTONG & BENSIN ECERAN', 512, 206, 920, 30, 'bold', 'sans-serif', 'center', 'middle');

    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 1016, 248);
    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy) as THREE.CanvasTexture;
  }

  private createWarungDisplayTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 384;
    const ctx = c.getContext('2d')!;
    // Aluminum glass showcase etalase interior
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 0, 512, 384);
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(14, 14, 484, 356);

    // 3 Glass Shelves
    [130, 245, 355].forEach((sy) => {
      ctx.fillStyle = '#64748b';
      ctx.fillRect(14, sy, 484, 10);
    });

    // Top shelf: Blue & Red Toples Kerupuk + Gorengan Tray
    const jarColors = ['#ef4444', '#0284c7', '#eab308', '#16a34a'];
    jarColors.forEach((jc, idx) => {
      const x = 36 + idx * 114;
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(x, 38, 78, 88);
      ctx.fillStyle = jc;
      ctx.fillRect(x - 3, 28, 84, 16);
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(x + 10, 52, 58, 60);
    });

    // Mid shelf: Bowl of Soto / Bakso Noodles + Plates
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(36, 152, 160, 88);
    ctx.fillStyle = '#d97706';
    for (let gx = 46; gx < 180; gx += 28) {
      ctx.beginPath();
      ctx.arc(gx, 210, 14, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(230, 175, 110, 66);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(240, 185, 90, 24);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(365, 165, 105, 76);

    // Bottom shelf: Bottled Tea & Soda Drinks
    for (let bx = 34; bx < 470; bx += 42) {
      ctx.fillStyle = bx % 84 === 34 ? '#15803d' : '#92400e';
      ctx.fillRect(bx, 274, 24, 78);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(bx + 2, 294, 20, 24);
    }

    // Aluminum frame
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, 498, 370);
    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy) as THREE.CanvasTexture;
  }

  private createMusholaWallTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    // Clean white & soft cream mosque plaster with emerald green geometric band
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 512, 512);

    ctx.fillStyle = '#15803d';
    ctx.fillRect(0, 0, 512, 46);
    ctx.fillStyle = '#ca8a04';
    ctx.fillRect(0, 46, 512, 10);

    // Natural cream/sage lower marble dado
    ctx.fillStyle = '#d1fae5';
    ctx.fillRect(0, 360, 512, 152);
    ctx.fillStyle = '#065f46';
    ctx.fillRect(0, 354, 512, 10);

    // Arched Wooden Double Door & Arched Windows
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.arc(256, 235, 52, Math.PI, 0);
    ctx.lineTo(308, 490);
    ctx.lineTo(204, 490);
    ctx.closePath();
    ctx.fill();

    [86, 426].forEach((wx) => {
      ctx.fillStyle = '#065f46';
      ctx.beginPath();
      ctx.arc(wx, 185, 38, Math.PI, 0);
      ctx.lineTo(wx + 38, 315);
      ctx.lineTo(wx - 38, 315);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(wx - 28, 190, 56, 114);
    });

    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy) as THREE.CanvasTexture;
  }

  private createCrispBpaSideFillFallback(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 1024;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#111317';
    ctx.fillRect(0, 0, 512, 1024);
    ctx.fillStyle = '#27272a';
    ctx.fillRect(28, 28, 456, 440);
    ctx.fillRect(28, 512, 456, 480);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'italic 900 44px sans-serif';
    ctx.fillText('BPA', 206, 268);
    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy) as THREE.CanvasTexture;
  }

  private createCrispBpaTopFallback(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#14161a';
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = '#090b0f';
    ctx.fillRect(48, 36, 416, 130);
    ctx.fillStyle = '#1f232b';
    ctx.fillRect(48, 190, 416, 286);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'italic 900 42px sans-serif';
    ctx.fillText('BPA', 205, 345);
    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy) as THREE.CanvasTexture;
  }

  private createCrispBpaSubFallback(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#121418';
    ctx.fillRect(0, 0, 512, 512);
    [130, 382].forEach((cy) => {
      ctx.fillStyle = '#090a0d';
      ctx.beginPath();
      ctx.arc(256, cy, 98, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#3f3f46';
      ctx.lineWidth = 4;
      ctx.stroke();
    });
    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy) as THREE.CanvasTexture;
  }

  private drawAccRackBasePlaceholder(): void {
    const ctx = this.accRackBaseCanvas.getContext('2d')!;
    const w = this.accRackBaseCanvas.width;
    const h = this.accRackBaseCanvas.height;
    ctx.fillStyle = '#181a1f';
    ctx.fillRect(0, 0, w, h);

    // Silver Aluminum Rack Rails
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 0, w * 0.031, h);
    ctx.fillRect(w - w * 0.031, 0, w * 0.031, h);

    const units = [
      { y: 0.012, uh: 0.125, bg: '#111318', fg: '#f8fafc', label: 'TECHCRON AC-802A POWER DISTRO' },
      { y: 0.142, uh: 0.090, bg: '#d4d8df', fg: '#0f172a', label: 'KLARK TEKNIK DN7204 DELAY' },
      { y: 0.238, uh: 0.092, bg: '#d4d8df', fg: '#0f172a', label: 'KLARK TEKNIK DN504 QUAD COMP' },
      { y: 0.336, uh: 0.094, bg: '#c8ced6', fg: '#1e3a8a', label: 'KLARK TEKNIK DN9848 4x8 PROCESSOR' },
      { y: 0.436, uh: 0.098, bg: '#dc2626', fg: '#ffffff', label: 'KLARK TEKNIK DN530 QUAD GATE' },
      { y: 0.539, uh: 0.180, bg: '#cfd5dd', fg: '#0f172a', label: 'KLARK TEKNIK DN410 DUAL PARAMETRIC' },
      { y: 0.726, uh: 0.260, bg: '#cfd5dd', fg: '#0f172a', label: 'KLARK TEKNIK DN370 DUAL 30-BAND EQ' },
    ];
    units.forEach((u) => {
      ctx.fillStyle = u.bg;
      ctx.fillRect(w * 0.035, u.y * h, w * 0.93, u.uh * h);
      ctx.fillStyle = u.fg;
      ctx.font = `bold ${Math.round(w * 0.025)}px sans-serif`;
      ctx.fillText(u.label, w * 0.062, (u.y + u.uh * 0.56) * h);
    });
  }

  private drawPowerAmpBasePlaceholder(): void {
    const ctx = this.powerAmpBaseCanvas.getContext('2d')!;
    const w = this.powerAmpBaseCanvas.width;
    const h = this.powerAmpBaseCanvas.height;
    ctx.fillStyle = '#14161a';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(0, 0, w * 0.03, h);
    ctx.fillRect(w - w * 0.03, 0, w * 0.03, h);

    // Top Crest Audio Pro 9200
    ctx.fillStyle = '#1e222a';
    ctx.fillRect(w * 0.033, h * 0.02, w * 0.934, h * 0.207);
    ctx.fillStyle = '#f8fafc';
    ctx.font = `bold ${Math.round(w * 0.033)}px sans-serif`;
    ctx.fillText('CREST AUDIO  Pro 9200 SERIES', w * 0.068, h * 0.128);

    // 4x Crown Macro-Tech
    const models = ['2400', '3600VZ', '5000VZ', '5002VZ'];
    models.forEach((m, idx) => {
      const y = (0.242 + idx * 0.185) * h;
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(w * 0.033, y, w * 0.934, h * 0.175);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(w * 0.056, y + h * 0.017, w * 0.312, h * 0.06);
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold ${Math.round(w * 0.027)}px monospace`;
      ctx.fillText(`CROWN MACRO-TECH ${m}`, w * 0.066, y + h * 0.056);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(w * 0.056, y + h * 0.094, w * 0.87, h * 0.064);
    });
  }

  private cropPhotoToTexture(
    img: HTMLImageElement,
    sxFrac: number,
    syFrac: number,
    swFrac: number,
    shFrac: number,
    targetTex: THREE.CanvasTexture,
    outW = 512,
    outH = 512
  ): void {
    const existingCanvas = targetTex.image instanceof HTMLCanvasElement ? targetTex.image : null;
    if (existingCanvas) {
      const ctx = existingCanvas.getContext('2d')!;
      ctx.clearRect(0, 0, existingCanvas.width, existingCanvas.height);
      ctx.drawImage(
        img,
        img.width * sxFrac,
        img.height * syFrac,
        img.width * swFrac,
        img.height * shFrac,
        0,
        0,
        existingCanvas.width,
        existingCanvas.height
      );
      targetTex.needsUpdate = true;
      return;
    }
    const c = document.createElement('canvas');
    c.width = outW;
    c.height = outH;
    const ctx = c.getContext('2d')!;
    ctx.drawImage(
      img,
      img.width * sxFrac,
      img.height * syFrac,
      img.width * swFrac,
      img.height * shFrac,
      0,
      0,
      outW,
      outH
    );
    targetTex.image = c;
    targetTex.needsUpdate = true;
  }

  private createCrispRoadcaseFrontTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 96;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#181a20';
    ctx.fillRect(0, 0, 512, 96);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 504, 88);

    // Center stenciled aluminum nameplate
    ctx.fillStyle = '#090d16';
    ctx.fillRect(116, 16, 280, 64);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.strokeRect(116, 16, 280, 64);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'italic 900 24px sans-serif';
    ctx.fillText('BPA  FOH  CASE', 162, 46);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('MACKIE 32·8 TOURING ROADCASE', 132, 68);
    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy) as THREE.CanvasTexture;
  }

  private createCrispMonitorWedgeTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 384;
    const ctx = c.getContext('2d')!;
    // Warnex wooden wedge bezel
    ctx.fillStyle = '#15171c';
    ctx.fillRect(0, 0, 512, 384);

    // Recessed speaker grille bay
    ctx.fillStyle = '#0b0d11';
    ctx.fillRect(26, 22, 460, 340);

    // Subtle 15" woofer cone & center dustcap visible behind metal grille
    ctx.fillStyle = '#1b1f27';
    ctx.beginPath();
    ctx.arc(195, 192, 128, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f1218';
    ctx.beginPath();
    ctx.arc(195, 192, 46, 0, Math.PI * 2);
    ctx.fill();

    // Right-side HF Compression Horn Mouth silhouette
    ctx.fillStyle = '#181c24';
    ctx.fillRect(344, 118, 122, 148);
    ctx.fillStyle = '#090b0f';
    ctx.fillRect(376, 152, 58, 80);

    // Hex / Perforated Steel Speaker Mesh Overlay
    ctx.fillStyle = 'rgba(8, 10, 14, 0.58)';
    for (let y = 24; y < 360; y += 10) {
      ctx.fillRect(26, y, 460, 4);
    }
    for (let x = 28; x < 484; x += 10) {
      ctx.fillRect(x, 22, 4, 340);
    }

    // Crisp metal BPA badge centered at lower edge
    ctx.fillStyle = '#090d16';
    ctx.fillRect(216, 326, 80, 26);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.strokeRect(216, 326, 80, 26);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'italic 900 18px sans-serif';
    ctx.fillText('BPA', 236, 345);

    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy) as THREE.CanvasTexture;
  }

  private loadFohSpeakerStackPhoto(maxAnisotropy: number): void {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = '/assets/aistudio/1000392814-removebg-preview__1__ddbedfed.png';
    img.onload = () => {
      // Authentic 4-Tier FOH PA Stack (Left & Right):
      // Tier 1: Double 18" Mesh Top + 8-Chamber Open Sub (y: 0.620..0.940)
      this.cropPhotoToTexture(img, 0.198, 0.620, 0.596, 0.320, this.leftStackTier1Tex, 768, 680);
      this.cropPhotoToTexture(img, 0.198, 0.620, 0.596, 0.320, this.rightStackTier1Tex, 768, 680);

      // Tier 2: Narrower Low-Mid Full Mesh Cabinet (y: 0.484..0.620)
      this.cropPhotoToTexture(img, 0.247, 0.484, 0.502, 0.136, this.leftStackTier2Tex, 640, 290);
      this.cropPhotoToTexture(img, 0.247, 0.484, 0.502, 0.136, this.rightStackTier2Tex, 640, 290);

      // Tier 3: Flared Mid-Bass W-Bin Horn + 4 Side Ports (y: 0.281..0.484)
      this.cropPhotoToTexture(img, 0.196, 0.281, 0.598, 0.203, this.leftStackTier3Tex, 768, 434);
      this.cropPhotoToTexture(img, 0.196, 0.281, 0.598, 0.203, this.rightStackTier3Tex, 768, 434);

      // Tier 4: U-Notched 6-Horn Top Array preserving transparent cutout (y: 0.088..0.281)
      this.cropPhotoToTexture(img, 0.188, 0.088, 0.618, 0.193, this.leftStackTier4Tex, 768, 400);
      this.cropPhotoToTexture(img, 0.188, 0.088, 0.618, 0.193, this.rightStackTier4Tex, 768, 400);

      [
        this.leftStackTier1Tex,
        this.leftStackTier2Tex,
        this.leftStackTier3Tex,
        this.leftStackTier4Tex,
        this.rightStackTier1Tex,
        this.rightStackTier2Tex,
        this.rightStackTier3Tex,
        this.rightStackTier4Tex,
      ].forEach((t) => configureColorTexture(t, maxAnisotropy));
    };
  }

  private loadBpaSideFillPhoto(): void {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = '/assets/aistudio/image_adeefb0e.webp';
    img.onload = () => {
      this.cropPhotoToTexture(img, 0.285, 0.008, 0.43, 0.965, this.sideFillPhotoTex, 512, 1024);
      this.cropPhotoToTexture(img, 0.285, 0.008, 0.43, 0.44, this.bpaTopCabTex, 512, 512);
      this.cropPhotoToTexture(img, 0.29, 0.448, 0.42, 0.525, this.bpaSubCabTex, 512, 512);
      [this.sideFillPhotoTex, this.bpaTopCabTex, this.bpaSubCabTex].forEach((t) =>
        configureColorTexture(t, 16, false)
      );
    };
  }

  private loadMackie328Photo(): void {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = '/assets/aistudio/vzvv6vbmc52tdzbaub7c_69da2fbe.jpg';
    img.onload = () => {
      // Crop clean Mackie 32-8 chassis interior in HD below meter bridge & above wrist rest
      const c = document.createElement('canvas');
      c.width = 1400;
      c.height = 1050;
      const ctx = c.getContext('2d')!;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(
        img,
        img.width * 0.034,
        img.height * 0.186,
        img.width * 0.932,
        img.height * 0.722,
        0,
        0,
        1400,
        1050
      );
      this.mixerSurfacePhotoTex.image = c;
      configureColorTexture(this.mixerSurfacePhotoTex, 16, false);
    };
  }

  private loadKlarkTeknikAccPhoto(): void {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = '/assets/aistudio/5112d2d7cb4229ddcc8152edba391ce3_69bfb37c.jpg';
    img.onload = () => {
      const w = this.accRackBaseCanvas.width;
      const h = this.accRackBaseCanvas.height;
      const ctx = this.accRackBaseCanvas.getContext('2d')!;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.clearRect(0, 0, w, h);
      // Draw FULL authentic flightcase ACC rack photo edge-to-edge without cropping units or rails
      ctx.drawImage(img, 0, 0, img.width, img.height, 0, 0, w, h);
      this.accRackBaseReady = true;
      // Immediately push the loaded photo to the 3D rack texture & force updateDisplays redraw
      this.forceDisplayRedraw = true;
      this.lastDisplaySig = '';
      this.rackCtx.drawImage(this.accRackBaseCanvas, 0, 0, this.rackCanvas.width, this.rackCanvas.height);
      this.rackFaceTexture.needsUpdate = true;
    };
  }

  private loadCrestAndCrownPhotos(): void {
    const crestImg = new Image();
    crestImg.crossOrigin = 'anonymous';
    crestImg.src = '/assets/aistudio/Crest-Pro-9200-series-amplifie-1_f632cc54.webp';

    const crownImg = new Image();
    crownImg.crossOrigin = 'anonymous';
    crownImg.src = '/assets/aistudio/5ee4609a9b2281916f4c6ad1ed4cf394_662622a2.jpg';

    const redrawCombinedPowerRack = () => {
      const ctx = this.powerAmpBaseCanvas.getContext('2d')!;
      const w = this.powerAmpBaseCanvas.width;
      const h = this.powerAmpBaseCanvas.height;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.fillStyle = '#111318';
      ctx.fillRect(0, 0, w, h);

      // Left & Right Brushed Steel Rack Ears/Rails
      const railW = Math.round(w * 0.026);
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, 0, railW, h);
      ctx.fillRect(w - railW, 0, railW, h);

      // TOP UNIT: Perspective-Rectified Crest Audio Pro 9200 Series
      if (crestImg.complete && crestImg.naturalWidth > 0) {
        const iw = crestImg.naturalWidth;
        const ih = crestImg.naturalHeight;
        const leftX = iw * 0.062;
        const rightX = iw * 0.935;
        const slices = 200;
        const destX0 = railW + 2;
        const destW = w - (railW + 2) * 2;

        // Also update standalone individual Crest Pro 9200 HD texture
        const soloCanvas = document.createElement('canvas');
        soloCanvas.width = 1024;
        soloCanvas.height = 320;
        const soloCtx = soloCanvas.getContext('2d')!;
        soloCtx.imageSmoothingEnabled = true;
        soloCtx.imageSmoothingQuality = 'high';
        soloCtx.fillStyle = '#111318';
        soloCtx.fillRect(0, 0, 1024, 320);

        for (let s = 0; s < slices; s++) {
          const t = s / slices;
          const sx = leftX + t * (rightX - leftX);
          const sw = Math.max(2, (rightX - leftX) / slices + 1);
          const syTop = ih * (0.435 + t * (0.49 - 0.435));
          const syBot = ih * (0.592 + t * (0.662 - 0.592));
          ctx.drawImage(
            crestImg,
            sx,
            syTop,
            sw,
            syBot - syTop,
            destX0 + t * destW,
            h * 0.018,
            destW / slices + 1,
            h * 0.207
          );
          soloCtx.drawImage(
            crestImg,
            sx,
            syTop,
            sw,
            syBot - syTop,
            t * 1024,
            0,
            1024 / slices + 1,
            320
          );
        }
        this.crestPro9200Tex.image = soloCanvas;
        configureColorTexture(this.crestPro9200Tex, 16, false);
      }

      // BOTTOM STACK: 4x Crown Macro-Tech (2400 / 3600VZ / 5000VZ / 5002VZ)
      if (crownImg.complete && crownImg.naturalWidth > 0) {
        ctx.drawImage(
          crownImg,
          crownImg.width * 0.055,
          crownImg.height * 0.298,
          crownImg.width * 0.822,
          crownImg.height * 0.558,
          railW + 2,
          h * 0.234,
          w - (railW + 2) * 2,
          h * 0.748
        );

        // Also crop individual Crown Macro-Tech faceplates in HD
        this.cropPhotoToTexture(crownImg, 0.055, 0.298, 0.822, 0.118, this.crown2400Tex, 1024, 256);
        this.cropPhotoToTexture(crownImg, 0.055, 0.422, 0.822, 0.122, this.crown3600Tex, 1024, 256);
        this.cropPhotoToTexture(crownImg, 0.055, 0.548, 0.822, 0.144, this.crown5000Tex, 1024, 256);
        this.cropPhotoToTexture(crownImg, 0.055, 0.696, 0.822, 0.158, this.crown5002Tex, 1024, 256);
        [this.crown2400Tex, this.crown3600Tex, this.crown5000Tex, this.crown5002Tex].forEach((t) =>
          configureColorTexture(t, 16, false)
        );
      }

      this.powerAmpBaseReady = true;
      this.forceDisplayRedraw = true;
      this.lastDisplaySig = '';
      this.powerAmpCtx.drawImage(
        this.powerAmpBaseCanvas,
        0,
        0,
        this.powerAmpCanvas.width,
        this.powerAmpCanvas.height
      );
      this.powerAmpRackTexture.needsUpdate = true;
    };

    crestImg.onload = redrawCombinedPowerRack;
    crownImg.onload = redrawCombinedPowerRack;
  }

  private createGlowHaloTex(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
    grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    grad.addColorStop(0.22, 'rgba(255, 255, 255, 0.72)');
    grad.addColorStop(0.55, 'rgba(255, 255, 255, 0.22)');
    grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  public updateDisplays(
    fft: Uint8Array<ArrayBuffer>,
    channels: MixerChannel[],
    rackUnits: RackUnitState[],
    selectedChannelIdx: number,
    masterL: number,
    masterR: number,
    powerGrid?: PowerGridTelemetry,
    cameraDistToFohSq = 0
  ): void {
    const now = performance.now();
    this.frameCounter++;

    // Zero-allocation discrete hardware state dirty check (VU/FFT fluctuations obey time throttles!)
    const voltStep = powerGrid ? Math.round(powerGrid.voltage / 3) * 3 : 224;
    const mcbTripped = Boolean(powerGrid?.mcbTripped);
    let stateChanged =
      this.forceDisplayRedraw ||
      this.prevHdState !== this.hdPhotoEnabled ||
      this.prevAccReady !== this.accRackBaseReady ||
      this.prevAmpReady !== this.powerAmpBaseReady ||
      this.prevSelectedCh !== selectedChannelIdx ||
      this.prevVoltageStep !== voltStep ||
      this.prevMcbTripped !== mcbTripped ||
      this.prevRackBits.length !== rackUnits.length ||
      this.prevChBits.length !== channels.length;

    if (!stateChanged) {
      for (let i = 0; i < rackUnits.length; i++) {
        const u = rackUnits[i];
        const bit = (u.power ? 1 : 0) | (u.protect ? 2 : 0) | (u.clip ? 4 : 0);
        if (this.prevRackBits[i] !== bit) {
          stateChanged = true;
          break;
        }
      }
    }
    if (!stateChanged) {
      for (let i = 0; i < channels.length; i++) {
        const c = channels[i];
        const bit = (c.mute ? 1 : 0) | (c.solo ? 2 : 0) | (Math.round(c.fader * 20) << 2);
        if (this.prevChBits[i] !== bit) {
          stateChanged = true;
          break;
        }
      }
    }

    if (stateChanged) {
      this.forceDisplayRedraw = false;
      this.prevHdState = this.hdPhotoEnabled;
      this.prevAccReady = this.accRackBaseReady;
      this.prevAmpReady = this.powerAmpBaseReady;
      this.prevSelectedCh = selectedChannelIdx;
      this.prevVoltageStep = voltStep;
      this.prevMcbTripped = mcbTripped;
      this.prevRackBits.length = rackUnits.length;
      for (let i = 0; i < rackUnits.length; i++) {
        const u = rackUnits[i];
        this.prevRackBits[i] = (u.power ? 1 : 0) | (u.protect ? 2 : 0) | (u.clip ? 4 : 0);
      }
      this.prevChBits.length = channels.length;
      for (let i = 0; i < channels.length; i++) {
        const c = channels[i];
        this.prevChBits[i] = (c.mute ? 1 : 0) | (c.solo ? 2 : 0) | (Math.round(c.fader * 20) << 2);
      }
    }

    // Skip animated canvas redraws & GPU uploads when player is far from FOH (>18m away) unless hardware state changed
    const nearFoh = cameraDistToFohSq <= 324;
    const fftActive =
      nearFoh &&
      ((fft[2] || 0) > 2 || (fft[10] || 0) > 2 || (fft[24] || 0) > 2 || (fft[36] || 0) > 2);

    // Fast path (~6fps max when audio active near FOH; immediate only on discrete state change)
    if (stateChanged || (fftActive && now - this.lastFastDrawMs >= 165)) {
      this.lastFastDrawMs = now;
      this.drawLaptopSmaart(fft);
      this.drawMackieMeterBridge(fft, channels, masterL, masterR);
    }

    // Rack & PowerAmp LED textures (~1.8fps max when audio active near FOH; immediate only on discrete state change)
    if (stateChanged || (fftActive && now - this.lastRackDrawMs >= 560)) {
      this.lastRackDrawMs = now;
      this.drawAccRackFaceplate(fft, rackUnits, masterL, masterR, powerGrid);
      this.drawPowerAmpRackFaceplate(rackUnits, masterL, masterR, selectedChannelIdx, powerGrid);
    }
  }

  public loadCustomVideotronVideo(file: File): Promise<StageVideoUiState> {
    return new Promise((resolve, reject) => {
      try {
        this.disposeCustomVideo();
        const url = URL.createObjectURL(file);
        const video = document.createElement('video');
        video.src = url;
        video.loop = true;
        video.muted = this.customVideoMuted;
        video.playsInline = true;
        video.setAttribute('playsinline', 'true');
        video.setAttribute('webkit-playsinline', 'true');
        video.preload = 'auto';

        this.customVideoObjectUrl = url;
        this.customVideoEl = video;
        this.customVideoName = file.name;
        this.customVideoDirty = true;

        const finishReady = () => {
          video.removeEventListener('loadeddata', finishReady);
          video.removeEventListener('error', onErr);
          video
            .play()
            .then(() => {
              this.customVideoPlaying = true;
              this.customVideoDirty = true;
              this.prevVideotronSig = '';
              resolve(this.getCustomVideotronState());
            })
            .catch(() => {
              // Autoplay fallback: mute & retry so mobile browsers always start playing cleanly
              video.muted = true;
              this.customVideoMuted = true;
              video
                .play()
                .then(() => {
                  this.customVideoPlaying = true;
                  this.customVideoDirty = true;
                  this.prevVideotronSig = '';
                  resolve(this.getCustomVideotronState());
                })
                .catch(() => {
                  this.customVideoPlaying = false;
                  this.customVideoDirty = true;
                  this.prevVideotronSig = '';
                  resolve(this.getCustomVideotronState());
                });
            });
        };

        const onErr = () => {
          video.removeEventListener('loadeddata', finishReady);
          video.removeEventListener('error', onErr);
          this.disposeCustomVideo();
          reject(new Error('Format video tidak didukung browser'));
        };

        video.addEventListener('loadeddata', finishReady, { once: true });
        video.addEventListener('error', onErr, { once: true });
        video.load();
      } catch (err) {
        reject(err);
      }
    });
  }

  public setCustomVideotronPlaying(playing: boolean): StageVideoUiState {
    if (this.customVideoEl) {
      if (playing) {
        this.customVideoEl.play().catch(() => {
          if (this.customVideoEl) {
            this.customVideoEl.muted = true;
            this.customVideoMuted = true;
            this.customVideoEl.play().catch(() => undefined);
          }
        });
        this.customVideoPlaying = true;
      } else {
        this.customVideoEl.pause();
        this.customVideoPlaying = false;
      }
      this.customVideoDirty = true;
      this.prevVideotronSig = '';
    }
    return this.getCustomVideotronState();
  }

  public setCustomVideotronMuted(muted: boolean): StageVideoUiState {
    this.customVideoMuted = muted;
    if (this.customVideoEl) {
      this.customVideoEl.muted = muted;
      this.customVideoDirty = true;
    }
    return this.getCustomVideotronState();
  }

  public setCustomVideotronFitMode(mode: VideotronVideoFitMode): StageVideoUiState {
    this.customVideoFitMode = mode;
    this.customVideoDirty = true;
    this.prevVideotronSig = '';
    return this.getCustomVideotronState();
  }

  public clearCustomVideotronVideo(): StageVideoUiState {
    this.disposeCustomVideo();
    this.prevVideotronSig = '';
    return this.getCustomVideotronState();
  }

  public disposeCustomVideo(): void {
    if (this.customVideoEl) {
      try {
        this.customVideoEl.pause();
        this.customVideoEl.removeAttribute('src');
        this.customVideoEl.load();
      } catch {
        // ignore cleanup error
      }
      this.customVideoEl = null;
    }
    if (this.customVideoObjectUrl) {
      try {
        URL.revokeObjectURL(this.customVideoObjectUrl);
      } catch {
        // ignore revoke error
      }
      this.customVideoObjectUrl = null;
    }
    this.customVideoName = null;
    this.customVideoPlaying = false;
    this.customVideoDirty = false;
    this.customVideoPausedOnHide = false;
  }

  public setCustomVideotronHiddenPaused(hidden: boolean): StageVideoUiState {
    if (!this.customVideoEl) return this.getCustomVideotronState();
    if (hidden) {
      this.customVideoPausedOnHide = this.customVideoPlaying && !this.customVideoEl.paused;
      if (this.customVideoPausedOnHide) {
        this.customVideoEl.pause();
        this.customVideoDirty = true;
      }
    } else if (this.customVideoPausedOnHide) {
      this.customVideoPausedOnHide = false;
      this.customVideoEl.play().catch(() => {
        if (this.customVideoEl) {
          this.customVideoEl.muted = true;
          this.customVideoMuted = true;
          this.customVideoEl.play().catch(() => undefined);
        }
      });
      this.customVideoDirty = true;
    }
    return this.getCustomVideotronState();
  }

  public getCustomVideotronState(): StageVideoUiState {
    const v = this.customVideoEl;
    const resLabel =
      v && v.videoWidth > 0 && v.videoHeight > 0 ? `${v.videoWidth}×${v.videoHeight}` : undefined;
    return {
      hasVideo: Boolean(v),
      fileName: this.customVideoName,
      isPlaying: Boolean(v && this.customVideoPlaying && !v.paused),
      isMuted: this.customVideoMuted,
      fitMode: this.customVideoFitMode,
      resolutionLabel: resLabel,
    };
  }

  private drawCustomVideoFrameToVideotron(subBassEnergy: number): void {
    const video = this.customVideoEl;
    if (!video || video.readyState < 2 || video.videoWidth <= 0 || video.videoHeight <= 0) return;

    const ctx = this.videotronCtx;
    const cw = this.videotronCanvas.width;
    const ch = this.videotronCanvas.height;
    const vw = video.videoWidth;
    const vh = video.videoHeight;

    ctx.save();
    ctx.fillStyle = '#04070f';
    ctx.fillRect(0, 0, cw, ch);

    if (this.customVideoFitMode === 'fill') {
      ctx.drawImage(video, 0, 0, vw, vh, 0, 0, cw, ch);
    } else if (this.customVideoFitMode === 'contain') {
      const scale = Math.min(cw / vw, ch / vh);
      const dw = vw * scale;
      const dh = vh * scale;
      const dx = (cw - dw) * 0.5;
      const dy = (ch - dh) * 0.5;

      // Subtle mirrored studio ambient pillar-glow for vertical/16:9 videos on 3:1 stage LED wall
      if (dx > 8) {
        const glowGrad = ctx.createLinearGradient(0, 0, cw, 0);
        glowGrad.addColorStop(0, '#091426');
        glowGrad.addColorStop(0.25, '#030712');
        glowGrad.addColorStop(0.75, '#030712');
        glowGrad.addColorStop(1, '#091426');
        ctx.fillStyle = glowGrad;
        ctx.fillRect(0, 0, cw, ch);

        ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
        ctx.fillRect(dx - 3, 0, 3, ch);
        ctx.fillRect(dx + dw, 0, 3, ch);
      }
      ctx.drawImage(video, 0, 0, vw, vh, dx, dy, dw, dh);
    } else {
      // 'cover' (Pas Penuh Layar 9m × 3m — proportional center crop, zero black bars, zero stretch!)
      const canvasAspect = cw / ch;
      const videoAspect = vw / vh;
      let sx = 0;
      let sy = 0;
      let sw = vw;
      let sh = vh;
      if (videoAspect > canvasAspect) {
        sw = vh * canvasAspect;
        sx = (vw - sw) * 0.5;
      } else {
        sh = vw / canvasAspect;
        sy = (vh - sh) * 0.5;
      }
      ctx.drawImage(video, sx, sy, sw, sh, 0, 0, cw, ch);
    }

    // Subtle concert LED wall pixel-pitch bevel + bass-reactive top/bottom edge trim
    const pulse = Math.min(1, Math.max(0, subBassEnergy));
    ctx.strokeStyle = `rgba(56, 189, 248, ${(0.28 + pulse * 0.45).toFixed(2)})`;
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, cw - 4, ch - 4);

    if (video.paused) {
      ctx.fillStyle = 'rgba(9, 13, 22, 0.65)';
      ctx.fillRect(cw * 0.5 - 110, ch * 0.5 - 26, 220, 52);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.strokeRect(cw * 0.5 - 110, ch * 0.5 - 26, 220, 52);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('VIDEO PAUSED', cw * 0.5, ch * 0.5);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
    }

    ctx.restore();
    this.videotronTexture.needsUpdate = true;
  }

  public updateVideotron(
    fft: Uint8Array<ArrayBuffer>,
    subBassEnergy: number,
    isPlaying: boolean,
    trackLabel: string,
    dmxMode: DmxShowMode,
    videotronOn: boolean,
    elapsed: number,
    nearStage: boolean
  ): void {
    const now = performance.now();

    if (this.customVideoEl && !videotronOn && !this.customVideoEl.paused) {
      this.customVideoEl.pause();
      this.customVideoPlaying = false;
      this.customVideoDirty = false;
      this.prevVideotronSig = '';
    }

    // Custom User Video Mode on the 9m × 3m Stage LED Screen (zero-lag ~28fps throttled)
    if (this.customVideoEl && videotronOn) {
      if (!nearStage) return;
      const isVidPlaying = !this.customVideoEl.paused && !this.customVideoEl.ended;
      const intervalMs = isVidPlaying ? 36 : 450;
      if (this.customVideoDirty || now - this.lastVideotronDrawMs >= intervalMs) {
        if (this.customVideoEl.readyState >= 2) {
          this.lastVideotronDrawMs = now;
          this.customVideoDirty = false;
          this.drawCustomVideoFrameToVideotron(subBassEnergy);
        }
      }
      return;
    }

    const sig = `${videotronOn ? 1 : 0}|${isPlaying ? 1 : 0}|${dmxMode}|${trackLabel}`;
    const stateChanged = sig !== this.prevVideotronSig;
    if (stateChanged) {
      this.prevVideotronSig = sig;
    } else if (!videotronOn || !nearStage) {
      return;
    }

    const intervalMs = isPlaying || dmxMode !== 'off' ? 155 : 460;
    if (!stateChanged && now - this.lastVideotronDrawMs < intervalMs) {
      return;
    }
    this.lastVideotronDrawMs = now;
    this.drawStageVideotron(fft, subBassEnergy, isPlaying, trackLabel, dmxMode, videotronOn, elapsed);
  }

  private drawStageVideotron(
    fft: Uint8Array<ArrayBuffer>,
    subBassEnergy: number,
    isPlaying: boolean,
    trackLabel: string,
    dmxMode: DmxShowMode,
    videotronOn: boolean,
    elapsed: number
  ): void {
    const ctx = this.videotronCtx;
    const w = 512;
    const h = 256;
    ctx.save();
    ctx.scale(this.videotronCanvas.width / w, this.videotronCanvas.height / h);

    if (!videotronOn) {
      ctx.fillStyle = '#090b10';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(71, 85, 105, 0.25)';
      ctx.lineWidth = 1;
      for (let gx = 64; gx < w; gx += 64) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let gy = 64; gy < h; gy += 64) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }
      ctx.fillStyle = '#334155';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('LED VIDEOTRON STANDBY', w * 0.5, h * 0.52);
      ctx.textAlign = 'left';
      ctx.restore();
      this.videotronTexture.needsUpdate = true;
      return;
    }

    // Dynamic background tuned to DMX mode & bass energy
    const pulse = Math.min(1, Math.max(0, subBassEnergy));
    ctx.fillStyle =
      dmxMode === 'warm'
        ? '#140c04'
        : dmxMode === 'strobo' && Math.sin(elapsed * 24) > 0.4
          ? '#0f172a'
          : '#050811';
    ctx.fillRect(0, 0, w, h);

    // Glowing radial core behind brand wordmark
    const centerGlowR = 110 + pulse * 85;
    const rad = ctx.createRadialGradient(w * 0.5, h * 0.44, 10, w * 0.5, h * 0.44, centerGlowR);
    if (dmxMode === 'pelangi') {
      const hue = Math.round((elapsed * 75) % 360);
      rad.addColorStop(0, `hsla(${hue}, 92%, 52%, ${0.32 + pulse * 0.3})`);
      rad.addColorStop(1, 'rgba(5, 8, 17, 0)');
    } else if (dmxMode === 'warm') {
      rad.addColorStop(0, `rgba(245, 158, 11, ${0.34 + pulse * 0.28})`);
      rad.addColorStop(1, 'rgba(20, 12, 4, 0)');
    } else {
      rad.addColorStop(0, `rgba(14, 165, 233, ${0.32 + pulse * 0.34})`);
      rad.addColorStop(0.55, `rgba(245, 158, 11, ${0.14 + pulse * 0.16})`);
      rad.addColorStop(1, 'rgba(5, 8, 17, 0)');
    }
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, w, h);

    // Top Header Bar
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(0, 0, w, 34);
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('BPA · BANGTO PRO AUDIO V20', 14, 22);

    const dmxTag =
      dmxMode === 'pelangi'
        ? 'DMX PELANGI'
        : dmxMode === 'strobo'
          ? 'DMX STROBO'
          : dmxMode === 'warm'
            ? 'CONCERT WARM'
            : dmxMode === 'off'
              ? 'LAMPU MATI'
              : 'AUTO MUSIK';
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`${isPlaying ? 'LIVE AUDIO' : 'READY'} · ${dmxTag}`, w - 14, 22);

    // Center Stage Brand & Now Playing Strip
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${Math.round(30 + pulse * 5)}px sans-serif`;
    ctx.fillText('BANGTO PRO AUDIO', w * 0.5, 86);

    ctx.fillStyle = dmxMode === 'warm' ? '#fde68a' : '#38bdf8';
    ctx.font = 'bold 14px monospace';
    const cleanLabel = trackLabel.length > 38 ? `${trackLabel.slice(0, 35)}...` : trackLabel;
    ctx.fillText(cleanLabel.toUpperCase(), w * 0.5, 114);

    // Pulsing Bass Shockwave Ring
    if (pulse > 0.12 || isPlaying) {
      ctx.strokeStyle =
        dmxMode === 'pelangi'
          ? `hsl(${Math.round((elapsed * 120) % 360)}, 95%, 60%)`
          : `rgba(251, 191, 36, ${0.35 + pulse * 0.55})`;
      ctx.lineWidth = 2 + pulse * 3;
      ctx.beginPath();
      ctx.ellipse(w * 0.5, 80, 175 + pulse * 35, 34 + pulse * 10, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Symmetrical 32-Band Mirrored Spectrum EQ on Lower Half
    if (!this.videotronBarGrad) {
      const grad = ctx.createLinearGradient(0, h - 14, 0, 128);
      grad.addColorStop(0, '#f59e0b');
      grad.addColorStop(0.5, '#10b981');
      grad.addColorStop(1, '#38bdf8');
      this.videotronBarGrad = grad;
    }

    const halfBars = 16;
    const totalBars = halfBars * 2;
    const barGap = 4;
    const plotW = w - 28;
    const barW = plotW / totalBars - barGap;
    const baseY = h - 16;
    const maxBarH = 98;

    for (let i = 0; i < halfBars; i++) {
      const bin = Math.min(fft.length - 1, Math.floor(Math.pow(i / halfBars, 1.4) * (fft.length * 0.65)));
      const rawVal = isPlaying
        ? (fft[bin] || 0) / 255
        : 0.14 + 0.12 * Math.sin(elapsed * 2.8 + i * 0.45);
      if (rawVal > this.videotronPeakHold[i]) {
        this.videotronPeakHold[i] = rawVal;
      } else {
        this.videotronPeakHold[i] *= 0.9;
      }
      const barH = Math.max(4, rawVal * maxBarH);
      const pkH = this.videotronPeakHold[i] * maxBarH;
      const lx = 14 + (halfBars - 1 - i) * (barW + barGap);
      const rx = 14 + (halfBars + i) * (barW + barGap);

      ctx.fillStyle = dmxMode === 'pelangi'
        ? `hsl(${Math.round((i * 18 + elapsed * 90) % 360)}, 92%, 56%)`
        : this.videotronBarGrad;
      ctx.fillRect(lx, baseY - barH, barW, barH);
      ctx.fillRect(rx, baseY - barH, barW, barH);

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(lx, baseY - pkH - 3, barW, 2.5);
      ctx.fillRect(rx, baseY - pkH - 3, barW, 2.5);
    }

    // Subtle LED Cabinet Matrix Grid Lines
    ctx.strokeStyle = 'rgba(2, 6, 23, 0.32)';
    ctx.lineWidth = 1;
    for (let x = 64; x < w; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 34);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    ctx.textAlign = 'left';
    ctx.restore();
    this.videotronTexture.needsUpdate = true;
  }

  private drawLaptopSmaart(fft: Uint8Array<ArrayBuffer>): void {
    const ctx = this.laptopCtx;
    const w = this.laptopCanvas.width;
    const h = this.laptopCanvas.height;

    if (!this.laptopBarGrad) {
      const grad = ctx.createLinearGradient(0, h - 38, 0, 50);
      grad.addColorStop(0, '#0ea5e9');
      grad.addColorStop(0.65, '#10b981');
      grad.addColorStop(0.9, '#f59e0b');
      grad.addColorStop(1, '#ef4444');
      this.laptopBarGrad = grad;
    }

    ctx.fillStyle = '#070a10';
    ctx.fillRect(0, 0, w, h);

    // Top Smaart v8 Titlebar
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, w, 30);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 13px monospace';
    ctx.fillText('Rational Acoustics Smaart v8 · BPA RTA', 12, 20);
    ctx.fillStyle = '#10b981';
    ctx.fillText('MACKIE 32·8  48kHz  SYNC', 428, 20);

    // Grid lines
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let y = 52; y < h - 32; y += 38) {
      ctx.moveTo(34, y);
      ctx.lineTo(w - 14, y);
    }
    for (let x = 34; x < w - 14; x += 56) {
      ctx.moveTo(x, 42);
      ctx.lineTo(x, h - 32);
    }
    ctx.stroke();

    // Real-time 48-Band RTA Bars + Peak Hold
    const bars = 48;
    const plotW = w - 54;
    const plotH = h - 82;
    const barW = plotW / bars - 2.5;

    for (let i = 0; i < bars; i++) {
      const bin = Math.min(fft.length - 1, Math.floor(Math.pow(i / bars, 1.55) * (fft.length * 0.72)));
      const val = (fft[bin] || 0) / 255;
      if (val > this.peakHold[i]) {
        this.peakHold[i] = val;
      } else {
        this.peakHold[i] *= 0.92;
      }

      const x = 36 + i * (barW + 2.5);
      const barH = val * plotH;
      const y = h - 32 - barH;

      ctx.fillStyle = this.laptopBarGrad;
      ctx.fillRect(x, y, barW, barH);

      // Peak hold dot
      const pkY = h - 32 - this.peakHold[i] * plotH;
      ctx.fillStyle = '#fde047';
      ctx.fillRect(x, pkY - 2, barW, 2);
    }

    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    ctx.fillText('31Hz', 36, h - 12);
    ctx.fillText('63Hz', 112, h - 12);
    ctx.fillText('250Hz', 222, h - 12);
    ctx.fillText('1kHz', 342, h - 12);
    ctx.fillText('4kHz', 458, h - 12);
    ctx.fillText('16kHz', 575, h - 12);

    this.laptopTexture.needsUpdate = true;
  }

  private drawMackieMeterBridge(
    fft: Uint8Array<ArrayBuffer>,
    channels: MixerChannel[],
    masterL: number,
    masterR: number
  ): void {
    const ctx = this.mixerCtx;
    const w = this.mixerCanvas.width;
    const h = this.mixerCanvas.height;

    // Matte Dark Grey Anodized Mackie 32-8 Meter Bridge Chassis
    ctx.fillStyle = '#15181e';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);

    // 32 Vertical LED Signal Ladders across the left 76% of the Meter Bridge
    const cols = 32;
    const startX = 22;
    const colSpacing = 23.2;
    const ledsPerCol = 10;

    for (let c = 0; c < cols; c++) {
      const ch = channels[c % channels.length];
      const fftVal = (fft[(c * 3) % Math.max(1, fft.length)] || 0) / 255;
      const lvl = ch.mute
        ? 0
        : Math.min(1, ch.meter * 0.85 + fftVal * 0.32 * ch.fader);
      const activeLeds = Math.round(lvl * ledsPerCol);
      const x = startX + c * colSpacing;

      for (let l = 0; l < ledsPerCol; l++) {
        const ly = 148 - l * 13;
        const lit = l < activeLeds;
        if (l >= 8) {
          ctx.fillStyle = lit ? '#ef4444' : '#3b1518';
        } else if (l >= 6) {
          ctx.fillStyle = lit ? '#f59e0b' : '#3a2c12';
        } else {
          ctx.fillStyle = lit ? '#22c55e' : '#132a1c';
        }
        ctx.fillRect(x, ly, 12, 8);
      }

      ctx.fillStyle = '#64748b';
      ctx.font = 'bold 9px monospace';
      ctx.fillText(String(c + 1), x + (c >= 9 ? 0 : 3), 174);
    }

    // Power Red LED beside Dual Analog VU Meters
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(786, 62, 5, 0, Math.PI * 2);
    ctx.fill();

    // Two Authentic Warm-Cream Backlit Analog VU Meters on Right of Mackie Meter Bridge
    [
      { x: 804, label: 'MAIN L', val: masterL },
      { x: 908, label: 'MAIN R', val: masterR },
    ].forEach((vu) => {
      // Black Bezel
      ctx.fillStyle = '#090b0e';
      ctx.fillRect(vu.x, 18, 94, 124);

      // Warm Cream Backlit Faceplate
      if (!this.vuBgGrad) {
        const grad = ctx.createLinearGradient(0, 24, 0, 134);
        grad.addColorStop(0, '#fef3c7');
        grad.addColorStop(1, '#fde68a');
        this.vuBgGrad = grad;
      }
      ctx.fillStyle = this.vuBgGrad;
      ctx.fillRect(vu.x + 5, 24, 84, 110);

      // Arc Scale (-20dB to +3dB)
      const pivotX = vu.x + 47;
      const pivotY = 128;
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pivotX, pivotY, 72, Math.PI * 1.24, Math.PI * 1.56);
      ctx.stroke();

      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(pivotX, pivotY, 72, Math.PI * 1.56, Math.PI * 1.76);
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText('VU', pivotX - 10, 82);

      // Animated Swinging Needle
      const clamped = Math.min(1.05, Math.max(0, vu.val));
      const angle = Math.PI * (1.24 + clamped * 0.5);
      const nx = pivotX + Math.cos(angle) * 76;
      const ny = pivotY + Math.sin(angle) * 76;
      ctx.strokeStyle = '#09090b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(pivotX, pivotY);
      ctx.lineTo(nx, ny);
      ctx.stroke();
    });

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('MACKIE 32·8', 862, 174);

    this.mixerScreenTexture.needsUpdate = true;
  }

  private drawAccRackFaceplate(
    fft: Uint8Array<ArrayBuffer>,
    rackUnits: RackUnitState[],
    masterL: number,
    masterR: number,
    powerGrid?: PowerGridTelemetry
  ): void {
    const ctx = this.rackCtx;
    const w = this.rackCanvas.width;
    const h = this.rackCanvas.height;

    if (this.hdPhotoEnabled && this.accRackBaseReady) {
      ctx.drawImage(this.accRackBaseCanvas, 0, 0, w, h);
    } else {
      this.drawAccRackBasePlaceholder();
      ctx.drawImage(this.accRackBaseCanvas, 0, 0, w, h);
    }

    const avr = rackUnits.find((u) => u.id === 'avr_top');
    const dsp = rackUnits.find((u) => u.id === 'dsp_lms');
    const eq = rackUnits.find((u) => u.id === 'eq_graphic');

    // 1. Techcron AC-802A Center Digital LCD — live voltage sag, Hz, Amps, or MCB TRIP!
    const mcbTripped = Boolean(powerGrid?.mcbTripped);
    const avrOn = Boolean(avr?.power) && !mcbTripped;
    const liveV = Math.round(powerGrid ? powerGrid.voltage : 224);
    const liveHz = (powerGrid ? powerGrid.freqHz : 50.0).toFixed(1);
    const liveAmps = Math.round(powerGrid ? powerGrid.loadAmps : 2);
    const isSag = avrOn && liveV < 206;

    ctx.fillStyle = mcbTripped
      ? 'rgba(127, 29, 29, 0.88)'
      : isSag
      ? 'rgba(120, 53, 15, 0.84)'
      : avrOn
      ? 'rgba(6, 78, 59, 0.78)'
      : 'rgba(15, 23, 42, 0.72)';
    ctx.fillRect(w * 0.464, h * 0.068, w * 0.098, h * 0.046);
    ctx.fillStyle = mcbTripped
      ? '#fca5a5'
      : isSag
      ? '#fcd34d'
      : avrOn
      ? '#6ee7b7'
      : '#64748b';
    ctx.font = `bold ${Math.round(w * 0.017)}px monospace`;
    ctx.fillText(mcbTripped ? 'TRIP!' : avrOn ? `${liveV}V AC` : 'STDBY', w * 0.471, h * 0.089);
    ctx.fillStyle = mcbTripped ? '#ef4444' : avrOn ? '#fde047' : '#475569';
    ctx.font = `bold ${Math.round(w * 0.013)}px monospace`;
    ctx.fillText(
      mcbTripped ? 'MCB OFF' : avrOn ? `${liveHz}Hz ${liveAmps}A` : '00.0Hz',
      w * 0.468,
      h * 0.107
    );

    // 2. Klark Teknik DN7204 LCD — strictly inside glass slot below "KLARK TEKNIK DN7204" logo
    const dspOn = avrOn && Boolean(dsp?.power);
    ctx.fillStyle = dspOn ? 'rgba(21, 94, 117, 0.78)' : 'rgba(15, 23, 42, 0.72)';
    ctx.fillRect(w * 0.254, h * 0.174, w * 0.128, h * 0.032);
    ctx.fillStyle = dspOn ? '#a5f3fc' : '#64748b';
    ctx.font = `bold ${Math.round(w * 0.0135)}px monospace`;
    ctx.fillText(dspOn ? 'DN7204 DELAY' : 'OFFLINE', w * 0.264, h * 0.195);

    // 3. Klark Teknik DN9848 4x8 LCD — strictly inside green LCD glass (keeps blue faceplate & KLARK TEKNIK logo visible)
    ctx.fillStyle = dspOn ? 'rgba(6, 78, 59, 0.80)' : 'rgba(15, 23, 42, 0.72)';
    ctx.fillRect(w * 0.318, h * 0.351, w * 0.184, h * 0.025);
    ctx.fillStyle = dspOn ? '#a7f3d0' : '#64748b';
    ctx.font = `bold ${Math.round(w * 0.013)}px monospace`;
    ctx.fillText(dspOn ? 'BPA 4x8 X-OVER OK' : 'PROCESSOR OFF', w * 0.332, h * 0.368);

    // DN9848 Live Dancing Meter Dots strictly inside the 8 vertical green meter slots
    if (dspOn) {
      for (let out = 0; out < 8; out++) {
        const fftBin = Math.min(fft.length - 1, out * 10 + 4);
        const energy = Math.min(
          1,
          ((fft[fftBin] || 0) / 255) * 0.7 + ((out % 2 === 0 ? masterL : masterR) * 0.45)
        );
        const segs = Math.round(energy * 6);
        const mx = w * (0.556 + out * 0.0363);
        for (let s = 0; s < segs; s++) {
          ctx.fillStyle = s >= 5 ? '#ef4444' : s >= 4 ? '#f59e0b' : '#22c55e';
          ctx.fillRect(mx, h * 0.355 - s * (h * 0.0055), w * 0.0065, h * 0.0038);
        }
      }
    }

    // 4. Klark Teknik DN530 Red Quad Gate, DN410 Dual Parametric, DN370 Dual 30-Band EQ — keep full crisp hardware photo visible!
    const eqOn = avrOn && Boolean(eq?.power);
    ctx.fillStyle = eqOn ? '#22c55e' : '#ef4444';
    [0.654, 0.805].forEach((ly, idx) => {
      const lx = idx === 0 ? w * 0.878 : w * 0.868;
      ctx.beginPath();
      ctx.arc(lx, ly * h, w * 0.0045, 0, Math.PI * 2);
      ctx.fill();
    });

    this.rackFaceTexture.needsUpdate = true;
  }

  private drawPowerAmpRackFaceplate(
    rackUnits: RackUnitState[],
    masterL: number,
    masterR: number,
    _selectedChannelIdx: number,
    powerGrid?: PowerGridTelemetry
  ): void {
    const ctx = this.powerAmpCtx;
    const w = this.powerAmpCanvas.width;
    const h = this.powerAmpCanvas.height;

    if (this.hdPhotoEnabled && this.powerAmpBaseReady) {
      ctx.drawImage(this.powerAmpBaseCanvas, 0, 0, w, h);
    } else {
      this.drawPowerAmpBasePlaceholder();
      ctx.drawImage(this.powerAmpBaseCanvas, 0, 0, w, h);
    }

    const avrOn =
      Boolean(rackUnits.find((u) => u.id === 'avr_top')?.power) &&
      !Boolean(powerGrid?.mcbTripped);
    const ampMid = rackUnits.find((u) => u.id === 'amp_midhigh');
    const ampMon = rackUnits.find((u) => u.id === 'amp_mon');
    const ampSub = rackUnits.find((u) => u.id === 'amp_sub');

    const signalAvg = (masterL + masterR) * 0.5;
    const rw = w / 1024;
    const rh = h / 1024;

    // 1. Crest Audio Pro 9200 LED Columns (Active / Signal / ACL Clip / Protect)
    const crestActive = avrOn && Boolean(ampMid?.power);
    if (crestActive) {
      const inProtect = Boolean(ampMid?.protect);
      const isClipping = Boolean(ampMid?.clip);
      [204, 304].forEach((lxRaw, chIdx) => {
        const lx = lxRaw * rw;
        const val = chIdx === 0 ? masterL * (ampMid?.gainA || 0.8) : masterR * (ampMid?.gainB || 0.8);
        ctx.fillStyle = inProtect ? '#ef4444' : '#22c55e';
        ctx.beginPath();
        ctx.arc(lx, 126 * rh, 5.5 * rw, 0, Math.PI * 2);
        ctx.fill();
        if (!inProtect && val > 0.12) {
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(lx, 84 * rh, 5.5 * rw, 0, Math.PI * 2);
          ctx.fill();
        }
        if (inProtect || isClipping || val > 0.88) {
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.arc(lx, 62 * rh, 6 * rw, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    } else {
      ctx.fillStyle = 'rgba(5, 7, 10, 0.45)';
      ctx.fillRect(w * 0.027, h * 0.018, w * 0.946, h * 0.207);
    }

    // 2. 4x Crown Macro-Tech ODEP / Signal / IOC / Protect LEDs
    const crownUnits = [
      { yBase: 282, unit: ampMon, name: '2400' },
      { yBase: 440, unit: ampMon, name: '3600VZ' },
      { yBase: 615, unit: ampSub, name: '5000VZ' },
      { yBase: 825, unit: ampSub, name: '5002VZ' },
    ];

    crownUnits.forEach((cu) => {
      const isOn = avrOn && Boolean(cu.unit?.power);
      const yb = cu.yBase * rh;
      if (isOn) {
        const inProtect = Boolean(cu.unit?.protect);
        const isClipping = Boolean(cu.unit?.clip);
        const gain = ((cu.unit?.gainA || 0.8) + (cu.unit?.gainB || 0.8)) * 0.5;
        const lv = signalAvg * gain;
        ctx.fillStyle = inProtect ? '#ef4444' : '#f59e0b';
        ctx.beginPath();
        ctx.arc(715 * rw, yb + 16 * rh, 5.5 * rw, 0, Math.PI * 2);
        ctx.fill();

        if (!inProtect && lv > 0.1) {
          ctx.fillStyle = '#22c55e';
          ctx.beginPath();
          ctx.arc(498 * rw, yb + 14 * rh, 5.5 * rw, 0, Math.PI * 2);
          ctx.arc(578 * rw, yb + 14 * rh, 5.5 * rw, 0, Math.PI * 2);
          ctx.fill();
        }
        if (inProtect || isClipping || lv > 0.86) {
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.arc(518 * rw, yb - 2 * rh, 6 * rw, 0, Math.PI * 2);
          ctx.arc(560 * rw, yb - 2 * rh, 6 * rw, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        ctx.fillStyle = 'rgba(5, 7, 10, 0.45)';
        ctx.fillRect(w * 0.027, yb - 42 * rh, w * 0.946, 182 * rh);
      }
    });

    this.powerAmpRackTexture.needsUpdate = true;
  }

  private createBpaKickHeadTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(256, 256, 20, 256, 256, 256);
    g.addColorStop(0, '#171922');
    g.addColorStop(0.78, '#0b0c10');
    g.addColorStop(1, '#050608');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle dark-silver inner pinstripe ring (avoids white glare)
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(256, 256, 234, 0, Math.PI * 2);
    ctx.stroke();

    // Resonant port hole lower center
    ctx.fillStyle = '#020304';
    ctx.beginPath();
    ctx.arc(256, 368, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Bold italic "BPA" logo matching photo
    ctx.save();
    ctx.translate(256, 224);
    ctx.transform(1, 0, -0.22, 1, 0, 0);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 112px Inter, Arial, sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText('BPA', 0, 0);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.strokeText('BPA', 0, 0);
    ctx.restore();

    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy, false) as THREE.CanvasTexture;
  }

  private createDrumBatterHeadTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(256, 256, 18, 256, 256, 256);
    g.addColorStop(0, '#b9c2ce');
    g.addColorStop(0.65, '#9ea8b6');
    g.addColorStop(0.9, '#747f8f');
    g.addColorStop(1, '#47505e');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);

    // Pinstripe damping ring & dark bearing-edge shadow (prevents washed-out white heads)
    ctx.strokeStyle = 'rgba(20, 24, 32, 0.78)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(256, 256, 212, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(30, 41, 59, 0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(256, 256, 198, 0, Math.PI * 2);
    ctx.stroke();

    // Subtle stick-wear & warm center shading
    const dot = ctx.createRadialGradient(256, 256, 4, 256, 256, 78);
    dot.addColorStop(0, 'rgba(51, 65, 85, 0.28)');
    dot.addColorStop(1, 'rgba(51, 65, 85, 0)');
    ctx.fillStyle = dot;
    ctx.beginPath();
    ctx.arc(256, 256, 78, 0, Math.PI * 2);
    ctx.fill();

    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy, false) as THREE.CanvasTexture;
  }

  private createClearTomHeadTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    // Deep smoked translucent clear-pinstripe head showing dark hollow wood interior beneath
    const g = ctx.createRadialGradient(256, 256, 20, 256, 256, 256);
    g.addColorStop(0, '#363b45');
    g.addColorStop(0.58, '#282c36');
    g.addColorStop(0.84, '#1d2028');
    g.addColorStop(1, '#111319');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle diagonal glossy reflection across clear drum film
    const sheen = ctx.createLinearGradient(70, 70, 420, 420);
    sheen.addColorStop(0, 'rgba(226, 232, 240, 0.24)');
    sheen.addColorStop(0.45, 'rgba(148, 163, 184, 0.08)');
    sheen.addColorStop(1, 'rgba(15, 23, 42, 0.16)');
    ctx.fillStyle = sheen;
    ctx.beginPath();
    ctx.arc(256, 256, 246, 0, Math.PI * 2);
    ctx.fill();

    // Signature double black pinstripe rings
    ctx.strokeStyle = 'rgba(8, 10, 14, 0.92)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(256, 256, 214, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(256, 256, 200, 0, Math.PI * 2);
    ctx.stroke();

    // Subtle clear center dot / logo stamp
    ctx.fillStyle = 'rgba(203, 213, 225, 0.35)';
    ctx.font = '700 22px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('EVANS', 256, 98);

    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy, false) as THREE.CanvasTexture;
  }

  private createKorgPa700PanelTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 256;
    const ctx = c.getContext('2d')!;

    // Brushed charcoal black KORG Pa700 chassis
    ctx.fillStyle = '#15171d';
    ctx.fillRect(0, 0, 1024, 256);

    // Dark maroon control strip across top-center matching Pa700 design
    ctx.fillStyle = '#2d1c22';
    ctx.fillRect(245, 18, 535, 214);

    // Left & Right oval woven speaker grilles
    [122, 902].forEach((gx) => {
      ctx.fillStyle = '#272a33';
      ctx.beginPath();
      ctx.roundRect(gx - 98, 22, 196, 155, 22);
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      for (let x = gx - 88; x < gx + 88; x += 8) {
        for (let y = 30; y < 168; y += 8) {
          ctx.fillRect(x, y, 3, 3);
        }
      }
    });

    // Crisp "Pa700" & "KORG" white lettering
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 32px Inter, Arial, sans-serif';
    ctx.fillText('Pa700', 258, 70);
    ctx.font = '600 11px Inter, Arial, sans-serif';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('PROFESSIONAL ARRANGER', 258, 88);
    ctx.font = '900 34px Inter, Arial, sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText('KORG', 852, 220);

    // 7" TouchView Color Screen (Glowing Indonesian Koplo Style Screen)
    ctx.fillStyle = '#090b10';
    ctx.fillRect(408, 30, 212, 128);
    const scrGrad = ctx.createLinearGradient(414, 36, 614, 152);
    scrGrad.addColorStop(0, '#0f3b6e');
    scrGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = scrGrad;
    ctx.fillRect(414, 36, 200, 116);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(420, 42, 188, 20);
    ctx.fillStyle = '#0f172a';
    ctx.font = '700 12px Inter, Arial, sans-serif';
    ctx.fillText('DANGDUT KOPLO LIVE · 138 BPM', 426, 56);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(420, 68, 92, 42);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(516, 68, 92, 42);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '600 11px Inter, Arial, sans-serif';
    ctx.fillText('STS1: Suling', 428, 92);
    ctx.fillText('STS2: Brass', 524, 92);
    ctx.fillStyle = '#475569';
    ctx.fillRect(420, 116, 188, 28);

    // Silver rotary value dial & illuminated control buttons
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.arc(695, 86, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.arc(695, 86, 17, 0, Math.PI * 2);
    ctx.fill();

    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 12; col++) {
        const bx = 262 + col * 38;
        const by = 168 + row * 20;
        ctx.fillStyle =
          col % 5 === 0 ? '#ef4444' : col % 4 === 0 ? '#22c55e' : col % 3 === 0 ? '#f59e0b' : '#475569';
        ctx.fillRect(bx, by, 24, 11);
      }
    }

    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy, false) as THREE.CanvasTexture;
  }

  private createKorgBackTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#14161b';
    ctx.fillRect(0, 0, 1024, 128);

    // Dual bass-reflex rear speaker ports & crisp white KORG logo facing audience
    [130, 894].forEach((px) => {
      ctx.fillStyle = '#07080b';
      ctx.fillRect(px - 68, 28, 136, 72);
    });
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 58px Inter, Arial, sans-serif';
    ctx.fillText('KORG', 512, 66);
    ctx.font = '700 26px Inter, Arial, sans-serif';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('Pa700', 295, 66);

    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy, false) as THREE.CanvasTexture;
  }

  private createSulingBagTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#14161b';
    ctx.fillRect(0, 0, 512, 256);

    // Subtle ballistic nylon weave
    ctx.fillStyle = 'rgba(255,255,255,0.035)';
    for (let x = 0; x < 512; x += 6) {
      for (let y = 0; y < 256; y += 6) {
        if ((x + y) % 12 === 0) ctx.fillRect(x, y, 3, 3);
      }
    }

    // Center "SULING" crisp white italic print matching photo 3
    ctx.save();
    ctx.translate(256, 134);
    ctx.transform(1, 0, -0.18, 1, 0, 0);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 68px Inter, Arial, sans-serif';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText('SULING', 0, 0);
    ctx.restore();

    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy, false) as THREE.CanvasTexture;
  }

  private createCymbalBrassTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(256, 256, 18, 256, 256, 256);
    g.addColorStop(0, '#fde68a');
    g.addColorStop(0.25, '#d4a13d');
    g.addColorStop(0.7, '#c08729');
    g.addColorStop(1, '#9c681c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);

    // Concentric lathe grooves
    for (let r = 34; r < 250; r += 5) {
      ctx.strokeStyle = r % 10 === 0 ? 'rgba(255, 245, 210, 0.24)' : 'rgba(92, 58, 12, 0.18)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(256, 256, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Dark stamped emblem
    ctx.fillStyle = 'rgba(20, 14, 6, 0.78)';
    ctx.font = '900 34px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BPA BRONZE', 256, 392);

    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy, false) as THREE.CanvasTexture;
  }

  private createStageComboFallbackTex(
    brand: string,
    model: string,
    accentHex: string,
    maxAnisotropy: number,
    w = 512,
    h = 512
  ): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#121419';
    ctx.fillRect(0, 0, w, h);

    // Top control strip
    ctx.fillStyle = brand === 'Marshall' ? '#c8a246' : '#1b1f27';
    ctx.fillRect(18, 18, w - 36, Math.round(h * 0.16));
    ctx.fillStyle = accentHex;
    ctx.fillRect(18, 18 + Math.round(h * 0.16), w - 36, 4);

    // Speaker mesh weave
    ctx.fillStyle = '#090b0e';
    ctx.fillRect(24, Math.round(h * 0.22), w - 48, h - Math.round(h * 0.26));
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    for (let x = 28; x < w - 28; x += 6) {
      for (let y = Math.round(h * 0.23); y < h - 24; y += 6) {
        if ((x + y) % 12 === 0) ctx.fillRect(x, y, 2, 2);
      }
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 44px Inter, Arial, sans-serif';
    ctx.fillText(brand, w * 0.5, h * 0.54);
    ctx.fillStyle = accentHex;
    ctx.font = '700 24px Inter, Arial, sans-serif';
    ctx.fillText(model, w * 0.5, h * 0.64);

    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy, false) as THREE.CanvasTexture;
  }

  private loadStageComboAmpsPhoto(maxAnisotropy: number): void {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = '/assets/aistudio/8b86654b-a59f-4ec8-919f-1b7aecf237a7_ecfc8544.webp';
    img.onload = () => {
      // Top Row: Peavey KB/A, Peavey 6505+, Marshall MG100DFX, Laney RB2
      this.cropPhotoToTexture(img, 0.068, 0.030, 0.237, 0.448, this.peaveyKbAmpTex, 512, 560);
      this.cropPhotoToTexture(img, 0.308, 0.038, 0.217, 0.440, this.peavey6505AmpTex, 512, 540);
      this.cropPhotoToTexture(img, 0.528, 0.038, 0.214, 0.437, this.marshallMgAmpTex, 512, 520);
      this.cropPhotoToTexture(img, 0.744, 0.042, 0.199, 0.306, this.laneyRb2AmpTex, 512, 460);

      // Bottom Row: Ashley FS-20, Yamaha KB300, Mackie Thump15
      this.cropPhotoToTexture(img, 0.055, 0.480, 0.262, 0.468, this.ashleyFs20AmpTex, 512, 540);
      this.cropPhotoToTexture(img, 0.318, 0.478, 0.419, 0.470, this.yamahaKb300AmpTex, 768, 512);
      this.cropPhotoToTexture(img, 0.744, 0.348, 0.218, 0.607, this.mackieThump15AmpTex, 512, 768);

      [
        this.peaveyKbAmpTex,
        this.peavey6505AmpTex,
        this.marshallMgAmpTex,
        this.laneyRb2AmpTex,
        this.ashleyFs20AmpTex,
        this.yamahaKb300AmpTex,
        this.mackieThump15AmpTex,
      ].forEach((t) => configureColorTexture(t, maxAnisotropy, false));
    };
  }

  // ---------------------------------------------------------------------------
  // GUDANG MARKAS BPA: LINE ARRAY STACK, PEAVEY KB300 & COMBO AMPS (LOGO BPA)
  // ---------------------------------------------------------------------------
  private drawPerforatedSteelMesh(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    step = 8
  ): void {
    ctx.fillStyle = 'rgba(6, 8, 12, 0.56)';
    for (let gy = y; gy < y + h; gy += step) {
      ctx.fillRect(x, gy, w, Math.max(2, Math.floor(step * 0.42)));
    }
    for (let gx = x; gx < x + w; gx += step) {
      ctx.fillRect(gx, y, Math.max(2, Math.floor(step * 0.42)), h);
    }
  }

  private drawBpaSquareBadge(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    size: number,
    accentHex = '#38bdf8'
  ): void {
    const x = cx - size * 0.5;
    const y = cy - size * 0.5;
    ctx.fillStyle = '#090d16';
    ctx.fillRect(x, y, size, size);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = Math.max(1.5, size * 0.08);
    ctx.strokeRect(x, y, size, size);
    ctx.fillStyle = accentHex;
    ctx.fillRect(x + 2, y + size - Math.max(3, size * 0.14), size - 4, Math.max(2, size * 0.1));
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 ${Math.round(size * 0.36)}px Inter, Arial, sans-serif`;
    ctx.fillText('BPA', cx, cy - size * 0.04);
  }

  private createBpaLineArraySubTex(maxAnisotropy: number): THREE.CanvasTexture {
    const w = 768;
    const h = 384;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;

    // Dark Warnex cabinet outer frame
    ctx.fillStyle = '#14161b';
    ctx.fillRect(0, 0, w, h);

    // Recessed acoustic baffle chamber
    ctx.fillStyle = '#0c0e13';
    ctx.fillRect(16, 16, w - 32, h - 32);

    // Dual 18" high-excursion woofer silhouettes visible subtly behind grille
    [w * 0.28, w * 0.72].forEach((wx) => {
      const grad = ctx.createRadialGradient(wx, h * 0.5, 22, wx, h * 0.5, 134);
      grad.addColorStop(0, '#07080b');
      grad.addColorStop(0.32, '#171a21');
      grad.addColorStop(0.84, '#11141a');
      grad.addColorStop(1, '#090b0f');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(wx, h * 0.5, 134, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(71, 85, 105, 0.32)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(wx, h * 0.5, 128, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Center bass-reflex vertical slot vents
    ctx.fillStyle = '#06070a';
    ctx.fillRect(w * 0.47, 36, w * 0.06, h - 72);

    // Fine hexagonal steel honeycomb mesh across entire sub grille
    this.drawPerforatedSteelMesh(ctx, 18, 18, w - 36, h - 36, 7);

    // Side structural bevel seams (matching VTX-style sub frame)
    ctx.strokeStyle = '#272b35';
    ctx.lineWidth = 3;
    ctx.strokeRect(18, 18, w - 36, h - 36);
    ctx.fillStyle = '#1f232c';
    ctx.fillRect(16, 16, 12, h - 32);
    ctx.fillRect(w - 28, 16, 12, h - 32);

    // Corner metallic BPA square badge on left (matching reference stack)
    this.drawBpaSquareBadge(ctx, 56, h * 0.5, 38, '#38bdf8');

    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy, false) as THREE.CanvasTexture;
  }

  private createBpaLineArrayTopTex(maxAnisotropy: number): THREE.CanvasTexture {
    const w = 768;
    const h = 256;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;

    ctx.fillStyle = '#14161b';
    ctx.fillRect(0, 0, w, h);

    // Recessed line-array waveguide face
    ctx.fillStyle = '#0c0e13';
    ctx.fillRect(20, 14, w - 40, h - 28);

    // Twin 12" LF cones left & right + central HF ribbon slot waveguide behind grille
    [w * 0.25, w * 0.75].forEach((wx) => {
      const grad = ctx.createRadialGradient(wx, h * 0.5, 16, wx, h * 0.5, 92);
      grad.addColorStop(0, '#07080b');
      grad.addColorStop(0.42, '#181c24');
      grad.addColorStop(1, '#090b0f');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(wx, h * 0.5, 92, 0, Math.PI * 2);
      ctx.fill();
    });

    // Center high-frequency planar waveguide slot
    ctx.fillStyle = '#06080c';
    ctx.fillRect(w * 0.43, 24, w * 0.14, h - 48);
    ctx.fillStyle = '#1e2430';
    ctx.fillRect(w * 0.475, 28, w * 0.05, h - 56);

    // Vertical acoustic slot partitions on left/right thirds (matching reference array)
    ctx.fillStyle = '#1b1f27';
    ctx.fillRect(w * 0.355, 18, 6, h - 36);
    ctx.fillRect(w * 0.645, 18, 6, h - 36);

    // Fine honeycomb grille mesh
    this.drawPerforatedSteelMesh(ctx, 20, 14, w - 40, h - 28, 7);

    // Side rigging bumper brackets & corner notches
    ctx.fillStyle = '#252a34';
    ctx.fillRect(0, 0, 26, h);
    ctx.fillRect(w - 26, 0, 26, h);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3;
    ctx.strokeRect(22, 14, w - 44, h - 28);

    // Dual crisp square BPA badges on left & right corners (matching reference photo!)
    this.drawBpaSquareBadge(ctx, 64, h * 0.5, 34, '#38bdf8');
    this.drawBpaSquareBadge(ctx, w - 64, h * 0.5, 34, '#38bdf8');

    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy, false) as THREE.CanvasTexture;
  }

  private createBpaPeaveyKb300Tex(maxAnisotropy: number): THREE.CanvasTexture {
    const w = 512;
    const h = 560;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;

    // Charcoal carpet / tolex outer enclosure
    ctx.fillStyle = '#1a1d23';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 3200; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.12)';
      ctx.fillRect((i * 89) % w, (i * 151) % h, 2, 2);
    }

    // 4 Corner Black Hardware Caps
    ctx.fillStyle = '#090b0f';
    [
      [0, 0],
      [w - 42, 0],
      [0, h - 42],
      [w - 42, h - 42],
    ].forEach(([cx, cy]) => {
      ctx.fillRect(cx, cy, 42, 42);
    });

    // Top Recessed Control Strip with signature Cyan Accent Stripe
    ctx.fillStyle = '#11141a';
    ctx.fillRect(28, 18, w - 56, 52);
    ctx.fillStyle = '#06b6d4';
    ctx.fillRect(28, 66, w - 56, 6);

    // Rotary knobs & 1/4" channel jacks along control strip
    for (let k = 0; k < 14; k++) {
      const kx = 48 + k * 27;
      if (k % 4 === 0) {
        // Chrome 1/4" jack nut
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.arc(kx, 42, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#050608';
        ctx.beginPath();
        ctx.arc(kx, 42, 3, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Rotary potentiometer knob with white dial dot
        ctx.fillStyle = '#090b0e';
        ctx.beginPath();
        ctx.arc(kx, 43, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(kx - 1, 36, 2, 5);
      }
    }
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '900 13px Inter, Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('BPA KB300', w - 42, 42);
    // Power Rocker Switch
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(w - 50, 48, 12, 12);

    // Center Matte Black Baffle Face
    ctx.fillStyle = '#0d0f14';
    ctx.fillRect(52, 78, w - 104, h - 106);

    // Left & Right Brushed Chrome Vertical Aluminum Guard Rails (signature KB300 detail!)
    [32, w - 50].forEach((rx) => {
      const railGrad = ctx.createLinearGradient(rx, 0, rx + 18, 0);
      railGrad.addColorStop(0, '#64748b');
      railGrad.addColorStop(0.35, '#f8fafc');
      railGrad.addColorStop(0.7, '#94a3b8');
      railGrad.addColorStop(1, '#475569');
      ctx.fillStyle = railGrad;
      ctx.fillRect(rx, 76, 18, h - 104);
    });

    // Large 15" Black Ribbed Woofer Cone + Octagonal 8-Bolt Basket Ring (lower-center)
    const wcx = w * 0.5;
    const wcy = 376;
    ctx.fillStyle = '#181c23';
    ctx.beginPath();
    ctx.arc(wcx, wcy, 134, 0, Math.PI * 2);
    ctx.fill();
    const coneGrad = ctx.createRadialGradient(wcx, wcy, 18, wcx, wcy, 118);
    coneGrad.addColorStop(0, '#090b0e');
    coneGrad.addColorStop(0.35, '#13161c');
    coneGrad.addColorStop(0.9, '#0b0d12');
    coneGrad.addColorStop(1, '#1d222b');
    ctx.fillStyle = coneGrad;
    ctx.beginPath();
    ctx.arc(wcx, wcy, 118, 0, Math.PI * 2);
    ctx.fill();
    // Dustcap
    ctx.fillStyle = '#161a21';
    ctx.beginPath();
    ctx.arc(wcx, wcy, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.stroke();
    // 8 Perimeter Mounting Bolts
    for (let b = 0; b < 8; b++) {
      const a = (b / 8) * Math.PI * 2;
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.arc(wcx + Math.cos(a) * 124, wcy + Math.sin(a) * 124, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Upper Twin-Cell Compression Horn Mouth + Flange + 4 Corner Screws
    ctx.fillStyle = '#1b1f27';
    ctx.fillRect(142, 92, 228, 108);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.strokeRect(142, 92, 228, 108);
    // Horn interior throat
    ctx.fillStyle = '#050609';
    ctx.fillRect(160, 106, 192, 80);
    // Vertical twin-cell divider
    ctx.fillStyle = '#272c38';
    ctx.fillRect(253, 106, 6, 80);
    [
      [150, 100],
      [362, 100],
      [150, 192],
      [362, 192],
    ].forEach(([sx, sy]) => {
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(sx, sy, 3, 0, Math.PI * 2);
      ctx.fill();
    });

    // Iconic Chrome-Winged "BPA" Emblem between Horn & Woofer
    ctx.save();
    ctx.translate(wcx, 232);
    ctx.transform(1, 0, -0.22, 1, 0, 0);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 54px Inter, Arial, sans-serif';
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#020617';
    ctx.strokeText('BPA', 0, 0);
    const logoGrad = ctx.createLinearGradient(0, -24, 0, 24);
    logoGrad.addColorStop(0, '#ffffff');
    logoGrad.addColorStop(0.5, '#cbd5e1');
    logoGrad.addColorStop(1, '#94a3b8');
    ctx.fillStyle = logoGrad;
    ctx.fillText('BPA', 0, 0);
    ctx.restore();

    // Bottom Metallic "BPA AUDIO" Badge Plate
    ctx.fillStyle = '#090d16';
    ctx.fillRect(210, 502, 92, 26);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.strokeRect(210, 502, 92, 26);
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.font = '900 13px Inter, Arial, sans-serif';
    ctx.fillText('BPA AUDIO', wcx, 515);

    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy, false) as THREE.CanvasTexture;
  }

  private createBpaCombo6505Tex(maxAnisotropy: number): THREE.CanvasTexture {
    const w = 512;
    const h = 540;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;

    ctx.fillStyle = '#181a20';
    ctx.fillRect(0, 0, w, h);
    // Silver corners
    ctx.fillStyle = '#94a3b8';
    [
      [0, 0],
      [w - 34, 0],
      [0, h - 34],
      [w - 34, h - 34],
    ].forEach(([x, y]) => ctx.fillRect(x, y, 34, 34));

    // Top control faceplate
    ctx.fillStyle = '#111318';
    ctx.fillRect(28, 22, w - 56, 92);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 22, w - 56, 92);
    for (let k = 0; k < 10; k++) {
      const kx = 64 + k * 36;
      ctx.fillStyle = '#07080b';
      ctx.beginPath();
      ctx.arc(kx, 72, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#cbd5e1';
      ctx.stroke();
    }
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'right';
    ctx.font = '900 22px Inter, Arial, sans-serif';
    ctx.fillText('6505+', w - 44, 50);
    ctx.fillStyle = '#38bdf8';
    ctx.font = '700 13px Inter, Arial, sans-serif';
    ctx.fillText('BPA CUSTOM', w - 44, 102);

    // Textured grille cloth
    ctx.fillStyle = '#090b0f';
    ctx.fillRect(28, 128, w - 56, h - 156);
    this.drawPerforatedSteelMesh(ctx, 28, 128, w - 56, h - 156, 6);

    // Center Winged Metallic BPA Emblem
    ctx.save();
    ctx.translate(w * 0.5, 290);
    ctx.transform(1, 0, -0.2, 1, 0, 0);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 68px Inter, Arial, sans-serif';
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 6;
    ctx.strokeText('BPA', 0, 0);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText('BPA', 0, 0);
    ctx.restore();

    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy, false) as THREE.CanvasTexture;
  }

  private createBpaComboMarshallTex(maxAnisotropy: number): THREE.CanvasTexture {
    const w = 512;
    const h = 520;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;

    ctx.fillStyle = '#17191e';
    ctx.fillRect(0, 0, w, h);

    // Brushed Gold Brass Control Strip
    const brass = ctx.createLinearGradient(26, 20, w - 26, 108);
    brass.addColorStop(0, '#c89e3b');
    brass.addColorStop(0.5, '#f1cf70');
    brass.addColorStop(1, '#b88b2c');
    ctx.fillStyle = brass;
    ctx.fillRect(26, 22, w - 52, 86);

    // Gold/Black knobs & red rocker power switch
    for (let k = 0; k < 10; k++) {
      const kx = 64 + k * 35;
      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.arc(kx, 68, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(kx, 68, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(w - 64, 56, 18, 24);
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'right';
    ctx.font = '900 17px Inter, Arial, sans-serif';
    ctx.fillText('BPA · MG100DFX', w - 42, 42);

    // Gold piping around black woven grille
    ctx.fillStyle = '#0a0b0e';
    ctx.fillRect(26, 120, w - 52, h - 146);
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 4;
    ctx.strokeRect(28, 122, w - 56, h - 150);
    this.drawPerforatedSteelMesh(ctx, 32, 126, w - 64, h - 158, 6);

    // Bold White Script "BPA" Emblem in Center
    ctx.save();
    ctx.translate(w * 0.5, 290);
    ctx.transform(1, 0, -0.18, 1, 0, 0);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'italic 900 72px Georgia, serif';
    ctx.fillText('BPA', 0, 0);
    ctx.restore();
    ctx.fillStyle = '#facc15';
    ctx.textAlign = 'center';
    ctx.font = '700 18px Inter, Arial, sans-serif';
    ctx.fillText('CUSTOM SOUND EDITION', w * 0.5, 344);

    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy, false) as THREE.CanvasTexture;
  }

  private createBpaComboLaneyTex(maxAnisotropy: number): THREE.CanvasTexture {
    const w = 512;
    const h = 460;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;

    ctx.fillStyle = '#181b21';
    ctx.fillRect(0, 0, w, h);

    // Top Bass Amp Control Bar
    ctx.fillStyle = '#101318';
    ctx.fillRect(22, 18, w - 44, 76);
    for (let k = 0; k < 8; k++) {
      ctx.fillStyle = '#050608';
      ctx.beginPath();
      ctx.arc(62 + k * 42, 58, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'right';
    ctx.font = '900 22px Inter, Arial, sans-serif';
    ctx.fillText('RB2', w - 38, 52);

    // Mesh grille
    ctx.fillStyle = '#090b0f';
    ctx.fillRect(22, 106, w - 44, h - 128);
    this.drawPerforatedSteelMesh(ctx, 22, 106, w - 44, h - 128, 6);

    // Upper-left crisp white BPA plate
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.font = '900 44px Inter, Arial, sans-serif';
    ctx.fillText('BPA', 44, 166);
    ctx.fillStyle = '#38bdf8';
    ctx.font = '700 14px Inter, Arial, sans-serif';
    ctx.fillText('BASS MONITOR', 46, 188);

    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy, false) as THREE.CanvasTexture;
  }

  private createBpaComboAshleyTex(maxAnisotropy: number): THREE.CanvasTexture {
    const w = 512;
    const h = 540;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;

    ctx.fillStyle = '#191b21';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#94a3b8';
    [
      [0, 0],
      [w - 32, 0],
      [0, h - 32],
      [w - 32, h - 32],
    ].forEach(([x, y]) => ctx.fillRect(x, y, 32, 32));

    ctx.fillStyle = '#0f1217';
    ctx.fillRect(24, 22, w - 48, 86);
    for (let k = 0; k < 8; k++) {
      ctx.fillStyle = '#050608';
      ctx.beginPath();
      ctx.arc(64 + k * 42, 68, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.stroke();
    }
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'right';
    ctx.font = '900 24px Inter, Arial, sans-serif';
    ctx.fillText('FS-20', w - 40, 74);

    ctx.fillStyle = '#090b0e';
    ctx.fillRect(24, 120, w - 48, h - 144);
    this.drawPerforatedSteelMesh(ctx, 24, 120, w - 48, h - 144, 6);

    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.font = '900 48px Inter, Arial, sans-serif';
    ctx.fillText('BPA', w * 0.5, 220);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 18px Inter, Arial, sans-serif';
    ctx.fillText('STAGE COMBO', w * 0.5, 254);

    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy, false) as THREE.CanvasTexture;
  }

  private createBpaComboYamahaTex(maxAnisotropy: number): THREE.CanvasTexture {
    const w = 768;
    const h = 512;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;

    ctx.fillStyle = '#181b21';
    ctx.fillRect(0, 0, w, h);

    // Wide signature Yamaha-style Blue-Framed Multi-Channel Keyboard Control Panel
    ctx.fillStyle = '#0f131a';
    ctx.fillRect(22, 18, w - 44, 88);
    ctx.strokeStyle = '#0ea5e9';
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 20, w - 48, 84);

    for (let k = 0; k < 20; k++) {
      const kx = 48 + k * 30;
      ctx.fillStyle = k % 4 === 0 ? '#f59e0b' : '#0ea5e9';
      ctx.beginPath();
      ctx.arc(kx, 62, 7.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'right';
    ctx.font = '900 22px Inter, Arial, sans-serif';
    ctx.fillText('KB300 · BPA', w - 38, 68);

    // Wide black woven speaker cloth
    ctx.fillStyle = '#080a0e';
    ctx.fillRect(22, 118, w - 44, h - 140);
    this.drawPerforatedSteelMesh(ctx, 22, 118, w - 44, h - 140, 6);

    // White corner badge on upper left: Circle emblem + bold "BPA"
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(64, 166, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'left';
    ctx.font = '900 36px Inter, Arial, sans-serif';
    ctx.fillText('BPA AUDIO', 92, 178);

    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy, false) as THREE.CanvasTexture;
  }

  private createBpaComboMackieTex(maxAnisotropy: number): THREE.CanvasTexture {
    const w = 512;
    const h = 768;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;

    // Molded matte black PA speaker body
    ctx.fillStyle = '#171a20';
    ctx.fillRect(0, 0, w, h);

    // Top sculpted HF compression horn waveguide flare
    ctx.fillStyle = '#0c0e13';
    ctx.beginPath();
    ctx.moveTo(64, 48);
    ctx.lineTo(w - 64, 48);
    ctx.lineTo(w - 135, 250);
    ctx.lineTo(135, 250);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#040507';
    ctx.fillRect(190, 116, 132, 74);

    // Arched Perforated Steel Lower Grille + 15" Woofer Cone behind
    ctx.fillStyle = '#0a0c10';
    ctx.fillRect(42, 276, w - 84, 434);
    ctx.fillStyle = '#14171f';
    ctx.beginPath();
    ctx.arc(w * 0.5, 486, 176, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#08090c';
    ctx.beginPath();
    ctx.arc(w * 0.5, 486, 56, 0, Math.PI * 2);
    ctx.fill();
    this.drawPerforatedSteelMesh(ctx, 42, 276, w - 84, 434, 7);

    // Bottom signature circular green-ringed badge with "BPA" & "THUMP15"
    ctx.fillStyle = '#05070a';
    ctx.beginPath();
    ctx.arc(w * 0.5, 650, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 18px Inter, Arial, sans-serif';
    ctx.fillText('BPA', w * 0.5, 650);
    ctx.font = '900 22px Inter, Arial, sans-serif';
    ctx.fillText('THUMP15 · BPA', w * 0.5, 722);

    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy, false) as THREE.CanvasTexture;
  }

  private createGroundBumpTex(maxAnisotropy: number): THREE.CanvasTexture {
    const s = 256;
    const c = document.createElement('canvas');
    c.width = s;
    c.height = s;
    const ctx = c.getContext('2d', { willReadFrequently: true })!;
    const img = ctx.createImageData(s, s);
    const data = img.data;
    const sin6X = new Float32Array(s);
    const cos6Y = new Float32Array(s);
    const sin10 = new Float32Array(s * 2);
    for (let i = 0; i < s; i++) {
      const a6 = (i / s) * Math.PI * 6;
      sin6X[i] = Math.sin(a6) * 26;
      cos6Y[i] = Math.cos(a6);
    }
    for (let i = 0; i < s * 2; i++) {
      sin10[i] = Math.sin((i / s) * Math.PI * 10) * 14;
    }
    let seed = 41821;
    for (let y = 0; y < s; y++) {
      const cy = cos6Y[y];
      const rowBase = y * s;
      for (let x = 0; x < s; x++) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const grain = (seed / 4294967296 - 0.5) * 85;
        const val = (128 + sin6X[x] * cy + sin10[x + y] + grain + 0.5) | 0;
        const clamped = val < 0 ? 0 : val > 255 ? 255 : val;
        const idx = (rowBase + x) << 2;
        data[idx] = clamped;
        data[idx + 1] = clamped;
        data[idx + 2] = clamped;
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return configureDataTexture(new THREE.CanvasTexture(c), maxAnisotropy, 24, 24) as THREE.CanvasTexture;
  }

  private createAsphaltBumpTex(maxAnisotropy: number): THREE.CanvasTexture {
    const s = 256;
    const c = document.createElement('canvas');
    c.width = s;
    c.height = s;
    const ctx = c.getContext('2d', { willReadFrequently: true })!;
    const img = ctx.createImageData(s, s);
    let seed = 79133;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < s * s; i++) {
      const n1 = rand();
      const pebble = n1 > 0.88 ? 225 : n1 < 0.12 ? 38 : Math.round(96 + n1 * 72);
      const idx = i * 4;
      img.data[idx] = pebble;
      img.data[idx + 1] = pebble;
      img.data[idx + 2] = pebble;
      img.data[idx + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return configureDataTexture(new THREE.CanvasTexture(c), maxAnisotropy, 8, 8) as THREE.CanvasTexture;
  }

  private createConcreteBumpTex(maxAnisotropy: number): THREE.CanvasTexture {
    const s = 256;
    const c = document.createElement('canvas');
    c.width = s;
    c.height = s;
    const ctx = c.getContext('2d', { willReadFrequently: true })!;
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, s, s);
    let seed = 15299;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 1600; i++) {
      const shade = Math.round(92 + rand() * 76);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(rand() * s, rand() * s, 2 + rand() * 8, 2 + rand() * 8);
    }
    // Subtle expansion joints
    ctx.strokeStyle = '#3c3c3c';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, s - 2, s - 2);
    return configureDataTexture(new THREE.CanvasTexture(c), maxAnisotropy, 5, 5) as THREE.CanvasTexture;
  }

  private createWoodPlankBumpTex(maxAnisotropy: number): THREE.CanvasTexture {
    const s = 256;
    const c = document.createElement('canvas');
    c.width = s;
    c.height = s;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#888888';
    ctx.fillRect(0, 0, s, s);
    const plankCount = 8;
    const plankH = s / plankCount;
    for (let p = 0; p < plankCount; p++) {
      const py = p * plankH;
      ctx.fillStyle = p % 2 === 0 ? '#929292' : '#7e7e7e';
      ctx.fillRect(0, py + 2, s, plankH - 3);
      ctx.fillStyle = '#323232';
      ctx.fillRect(0, py, s, 2);
      for (let g = 0; g < 18; g++) {
        ctx.fillStyle = g % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.1)';
        ctx.fillRect(0, py + 3 + ((g * 7) % (plankH - 5)), s, 1);
      }
    }
    return configureDataTexture(new THREE.CanvasTexture(c), maxAnisotropy, 6, 4) as THREE.CanvasTexture;
  }

  private createPuddleAlphaTex(maxAnisotropy: number): THREE.CanvasTexture {
    const s = 256;
    const c = document.createElement('canvas');
    c.width = s;
    c.height = s;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, s, s);
    // Layered soft radial blobs for organic puddle edge
    const lobes = [
      [0.5, 0.5, 0.43],
      [0.37, 0.45, 0.27],
      [0.64, 0.54, 0.25],
      [0.48, 0.36, 0.23],
      [0.54, 0.65, 0.22],
    ];
    ctx.globalCompositeOperation = 'lighter';
    lobes.forEach(([cx, cy, r]) => {
      const grad = ctx.createRadialGradient(cx * s, cy * s, r * s * 0.15, cx * s, cy * s, r * s);
      grad.addColorStop(0, 'rgba(255,255,255,0.88)');
      grad.addColorStop(0.65, 'rgba(220,220,220,0.65)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx * s, cy * s, r * s, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalCompositeOperation = 'source-over';
    return configureDataTexture(new THREE.CanvasTexture(c), maxAnisotropy, 1, 1, true) as THREE.CanvasTexture;
  }

  private createNormalMapFromCanvas(
    heightCanvas: HTMLCanvasElement,
    strength: number,
    maxAnisotropy: number,
    repeatX = 1,
    repeatY = 1
  ): THREE.CanvasTexture {
    const w = heightCanvas.width;
    const h = heightCanvas.height;
    const srcCtx = heightCanvas.getContext('2d')!;
    const src = srcCtx.getImageData(0, 0, w, h).data;

    const out = document.createElement('canvas');
    out.width = w;
    out.height = h;
    const outCtx = out.getContext('2d')!;
    const dst = outCtx.createImageData(w, h);
    const d = dst.data;
    const sNorm = strength * (1 / 255);

    for (let y = 0; y < h; y++) {
      const ym = ((y === 0 ? h - 1 : y - 1)) * w;
      const y0 = y * w;
      const yp = ((y + 1 === h ? 0 : y + 1)) * w;
      for (let x = 0; x < w; x++) {
        const xm = x === 0 ? w - 1 : x - 1;
        const xp = x + 1 === w ? 0 : x + 1;
        const tl = src[(ym + xm) << 2];
        const t = src[(ym + x) << 2];
        const tr = src[(ym + xp) << 2];
        const l = src[(y0 + xm) << 2];
        const r = src[(y0 + xp) << 2];
        const bl = src[(yp + xm) << 2];
        const b = src[(yp + x) << 2];
        const br = src[(yp + xp) << 2];

        const dx = (tr + (r << 1) + br - (tl + (l << 1) + bl)) * sNorm;
        const dy = (bl + (b << 1) + br - (tl + (t << 1) + tr)) * sNorm;
        const invLen = 1 / Math.sqrt(dx * dx + dy * dy + 1.0);

        const idx = (y0 + x) << 2;
        d[idx] = ((-dx * invLen * 0.5 + 0.5) * 255 + 0.5) | 0;
        d[idx + 1] = ((-dy * invLen * 0.5 + 0.5) * 255 + 0.5) | 0;
        d[idx + 2] = ((invLen * 0.5 + 0.5) * 255 + 0.5) | 0;
        d[idx + 3] = 255;
      }
    }
    outCtx.putImageData(dst, 0, 0);
    return configureDataTexture(new THREE.CanvasTexture(out), maxAnisotropy, repeatX, repeatY) as THREE.CanvasTexture;
  }

  private createGroundRoughnessTex(maxAnisotropy: number): THREE.CanvasTexture {
    const s = 256;
    const c = document.createElement('canvas');
    c.width = s;
    c.height = s;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#e0e0e0';
    ctx.fillRect(0, 0, s, s);
    let seed = 11923;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 180; i++) {
      const px = rand() * s;
      const py = rand() * s;
      const pr = 10 + rand() * 28;
      const v = Math.round(188 + rand() * 62);
      const g = ctx.createRadialGradient(px, py, 1, px, py, pr);
      g.addColorStop(0, `rgba(${v},${v},${v},0.45)`);
      g.addColorStop(1, 'rgba(224,224,224,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }
    return configureDataTexture(new THREE.CanvasTexture(c), maxAnisotropy, 24, 24) as THREE.CanvasTexture;
  }

  private createAsphaltRoughnessTex(maxAnisotropy: number): THREE.CanvasTexture {
    const s = 256;
    const c = document.createElement('canvas');
    c.width = s;
    c.height = s;
    const ctx = c.getContext('2d', { willReadFrequently: true })!;
    ctx.fillStyle = '#dcdcdc';
    ctx.fillRect(0, 0, s, s);
    // Slightly smoother polished wheel tracks reflect glancing sunlight realistically
    ctx.fillStyle = 'rgba(165,165,165,0.42)';
    ctx.fillRect(s * 0.2, 0, s * 0.16, s);
    ctx.fillRect(s * 0.64, 0, s * 0.16, s);
    let seed = 61317;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const rImg = ctx.getImageData(0, 0, s, s);
    const rData = rImg.data;
    for (let i = 0; i < 4500; i++) {
      const x = (rand() * (s - 2)) | 0;
      const y = (rand() * (s - 2)) | 0;
      const v = (165 + rand() * 88) | 0;
      for (let dy = 0; dy < 2; dy++) {
        for (let dx = 0; dx < 2; dx++) {
          const idx = ((y + dy) * s + (x + dx)) * 4;
          rData[idx] = v;
          rData[idx + 1] = v;
          rData[idx + 2] = v;
        }
      }
    }
    ctx.putImageData(rImg, 0, 0);
    return configureDataTexture(new THREE.CanvasTexture(c), maxAnisotropy, 1, 10) as THREE.CanvasTexture;
  }

  private createConcreteRoughnessTex(maxAnisotropy: number): THREE.CanvasTexture {
    const s = 256;
    const c = document.createElement('canvas');
    c.width = s;
    c.height = s;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#d4d4d4';
    ctx.fillRect(0, 0, s, s);
    let seed = 48127;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 240; i++) {
      const v = Math.round(160 + rand() * 88);
      ctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
      ctx.beginPath();
      ctx.arc(rand() * s, rand() * s, 6 + rand() * 20, 0, Math.PI * 2);
      ctx.fill();
    }
    return configureDataTexture(new THREE.CanvasTexture(c), maxAnisotropy, 4, 6) as THREE.CanvasTexture;
  }

  private createWarnexPbrMaps(maxAnisotropy: number): {
    normalTex: THREE.CanvasTexture;
    roughnessTex: THREE.CanvasTexture;
  } {
    const s = 256;
    const heightC = document.createElement('canvas');
    heightC.width = s;
    heightC.height = s;
    const hCtx = heightC.getContext('2d', { willReadFrequently: true })!;
    hCtx.fillStyle = '#787878';
    hCtx.fillRect(0, 0, s, s);

    const roughC = document.createElement('canvas');
    roughC.width = s;
    roughC.height = s;
    const rCtx = roughC.getContext('2d', { willReadFrequently: true })!;
    rCtx.fillStyle = '#b8b8b8';
    rCtx.fillRect(0, 0, s, s);

    let seed = 33719;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    // Pebbled Warnex polyurethane droplets (direct ImageData stamps)
    const hImg = hCtx.getImageData(0, 0, s, s);
    const rImg = rCtx.getImageData(0, 0, s, s);
    const hData = hImg.data;
    const rData = rImg.data;
    for (let i = 0; i < 4200; i++) {
      const px = (rand() * (s - 4)) | 0;
      const py = (rand() * (s - 4)) | 0;
      const sz = rand() > 0.5 ? 3 : 2;
      const hVal = (90 + rand() * 155) | 0;
      const rVal = hVal > 180 ? ((108 + rand() * 45) | 0) : ((180 + rand() * 62) | 0);
      for (let dy = 0; dy < sz; dy++) {
        for (let dx = 0; dx < sz; dx++) {
          const idx = ((py + dy) * s + (px + dx)) * 4;
          hData[idx] = hVal;
          hData[idx + 1] = hVal;
          hData[idx + 2] = hVal;
          rData[idx] = rVal;
          rData[idx + 1] = rVal;
          rData[idx + 2] = rVal;
        }
      }
    }
    hCtx.putImageData(hImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);

    return {
      normalTex: this.createNormalMapFromCanvas(heightC, 2.4, maxAnisotropy, 2, 2),
      roughnessTex: configureDataTexture(new THREE.CanvasTexture(roughC), maxAnisotropy, 2, 2) as THREE.CanvasTexture,
    };
  }

  private createBrushedMetalNormalTex(maxAnisotropy: number): THREE.CanvasTexture {
    const s = 256;
    const c = document.createElement('canvas');
    c.width = s;
    c.height = s;
    const ctx = c.getContext('2d', { willReadFrequently: true })!;
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, s, s);
    let seed = 77311;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let y = 0; y < s; y++) {
      const v = Math.round(108 + rand() * 40);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(0, y, s, 1);
    }
    return this.createNormalMapFromCanvas(c, 1.4, maxAnisotropy, 3, 3);
  }

  private createTreeBranchCardTex(maxAnisotropy: number): THREE.CanvasTexture {
    const s = 512;
    const c = document.createElement('canvas');
    c.width = s;
    c.height = s;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, s, s);

    let seed = 94813;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    // Dark woody twigs radiating from center-bottom of branch card
    ctx.strokeStyle = '#3a2b1d';
    ctx.lineCap = 'round';
    const twigs = [
      [256, 460, 256, 130, 8],
      [256, 360, 128, 220, 5],
      [256, 340, 392, 210, 5],
      [256, 250, 148, 120, 4],
      [256, 240, 370, 122, 4],
      [182, 286, 86, 300, 3.5],
      [330, 278, 424, 294, 3.5],
    ];
    twigs.forEach(([x1, y1, x2, y2, lw]) => {
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo((x1 + x2) * 0.5 + (rand() - 0.5) * 28, (y1 + y2) * 0.5, x2, y2);
      ctx.stroke();
    });

    // Layered organic tropical mango / banyan leaf clusters with deep shadow core & sunlit leaf tips
    const drawLeaf = (cx: number, cy: number, len: number, wid: number, ang: number, col: string, veinCol: string) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(-len * 0.5, 0);
      ctx.quadraticCurveTo(0, -wid, len * 0.5, 0);
      ctx.quadraticCurveTo(0, wid, -len * 0.5, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = veinCol;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-len * 0.42, 0);
      ctx.lineTo(len * 0.4, 0);
      ctx.stroke();
      ctx.restore();
    };

    // Pass 1: Deep interior shadowed leaves
    const deepGreens = ['#162611', '#1c3116', '#213a19'];
    for (let i = 0; i < 160; i++) {
      const a = rand() * Math.PI * 2;
      const dist = Math.sqrt(rand()) * 176;
      const lx = 256 + Math.cos(a) * dist * 1.08;
      const ly = 248 + Math.sin(a) * dist * 0.94;
      drawLeaf(
        lx,
        ly,
        24 + rand() * 24,
        7 + rand() * 7,
        a + (rand() - 0.5) * 1.4,
        deepGreens[Math.floor(rand() * deepGreens.length)],
        'rgba(10,18,8,0.4)'
      );
    }

    // Pass 2: Natural olive mid-canopy foliage
    const midGreens = ['#28441e', '#325124', '#3b5c29', '#2d4a20'];
    for (let i = 0; i < 210; i++) {
      const a = rand() * Math.PI * 2;
      const dist = Math.sqrt(rand()) * 196;
      const lx = 256 + Math.cos(a) * dist * 1.06;
      const ly = 242 + Math.sin(a) * dist * 0.96;
      drawLeaf(
        lx,
        ly,
        22 + rand() * 22,
        6 + rand() * 6,
        a + (rand() - 0.5) * 1.2,
        midGreens[Math.floor(rand() * midGreens.length)],
        'rgba(120,152,78,0.22)'
      );
    }

    // Pass 3: Sun-kissed outer leaf tips + translucent backlit emerald-lime glow (GTA 6 Leonida foliage feel)
    const sunGreens = ['#4f7633', '#628a3d', '#496e2f', '#729944', '#82a64c'];
    for (let i = 0; i < 145; i++) {
      const a = rand() * Math.PI * 2;
      const dist = Math.sqrt(rand()) * 190;
      const lx = 256 + Math.cos(a) * dist;
      const ly = 208 + Math.sin(a) * dist * 0.86;
      drawLeaf(
        lx,
        ly,
        18 + rand() * 19,
        5 + rand() * 5.2,
        a + (rand() - 0.5) * 1.1,
        sunGreens[Math.floor(rand() * sunGreens.length)],
        'rgba(198,226,128,0.34)'
      );
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(8, maxAnisotropy);
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  }

  private createPalmFrondTex(maxAnisotropy: number): THREE.CanvasTexture {
    const s = 512;
    const c = document.createElement('canvas');
    c.width = s;
    c.height = s;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, s, s);

    let seed = 77341;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    // Woody tapered central rachis/petiole from bottom (y=508) to apex (y=18)
    const rachisGrad = ctx.createLinearGradient(0, 508, 0, 18);
    rachisGrad.addColorStop(0, '#5a6328');
    rachisGrad.addColorStop(0.28, '#657c2d');
    rachisGrad.addColorStop(0.75, '#729132');
    rachisGrad.addColorStop(1, '#82a539');
    ctx.fillStyle = rachisGrad;
    ctx.beginPath();
    ctx.moveTo(247, 508);
    ctx.lineTo(265, 508);
    ctx.quadraticCurveTo(259, 256, 257.2, 18);
    ctx.lineTo(254.8, 18);
    ctx.quadraticCurveTo(253, 256, 247, 508);
    ctx.closePath();
    ctx.fill();

    // Central dark groove shadow on petiole
    ctx.strokeStyle = 'rgba(26, 36, 12, 0.42)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(256, 504);
    ctx.lineTo(256, 22);
    ctx.stroke();

    // 44 pairs of tapering tropical coconut leaflets radiating along the rachis
    const baseDark = ['#1e3514', '#264219', '#2b4a1c'];
    const midLeaf = ['#345a21', '#3f6926', '#4a762b', '#3a6223'];
    const sunlitLeaf = ['#5b8632', '#6e9a39', '#7da842'];

    const pairs = 44;
    for (let i = 0; i < pairs; i++) {
      const t = i / (pairs - 1); // 0 = base near trunk, 1 = tip
      const yBase = 442 - t * 422;
      // Envelope: shorter near petiole base, longest at t ~ 0.35-0.65, tapering at tip
      const env = Math.sin(Math.pow(t, 0.72) * Math.PI * 0.94) * (1 - t * 0.25);
      const leafletLen = 46 + env * 195 + (rand() - 0.5) * 14;
      const leafletWid = 4.2 + env * 4.8;

      [-1, 1].forEach((side) => {
        const angleUp = -0.34 - t * 0.42 + (rand() - 0.5) * 0.08;
        const dx = side * Math.cos(angleUp) * leafletLen;
        const dy = Math.sin(angleUp) * leafletLen + t * 8;
        const tipX = 256 + dx;
        const tipY = yBase + dy;

        const midX = 256 + dx * 0.48;
        const midY = yBase + dy * 0.42 - 8 * env;

        const baseCol =
          t > 0.72 || rand() > 0.65
            ? sunlitLeaf[Math.floor(rand() * sunlitLeaf.length)]
            : rand() > 0.28
            ? midLeaf[Math.floor(rand() * midLeaf.length)]
            : baseDark[Math.floor(rand() * baseDark.length)];

        // Shadow under-leaflet for depth
        ctx.fillStyle = 'rgba(12, 22, 8, 0.32)';
        ctx.beginPath();
        ctx.moveTo(256 + side * 2, yBase + 2);
        ctx.quadraticCurveTo(midX, midY + 3 - leafletWid, tipX, tipY + 4);
        ctx.quadraticCurveTo(midX, midY + 4 + leafletWid * 0.7, 256 + side * 2, yBase + 5);
        ctx.closePath();
        ctx.fill();

        // Main glossy tapering coconut leaflet
        const lg = ctx.createLinearGradient(256, yBase, tipX, tipY);
        lg.addColorStop(0, baseDark[Math.floor(rand() * baseDark.length)]);
        lg.addColorStop(0.38, baseCol);
        lg.addColorStop(1, sunlitLeaf[Math.floor(rand() * sunlitLeaf.length)]);
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.moveTo(256 + side * 2, yBase - leafletWid * 0.35);
        ctx.quadraticCurveTo(midX, midY - leafletWid, tipX, tipY);
        ctx.quadraticCurveTo(midX, midY + leafletWid * 0.72, 256 + side * 2, yBase + leafletWid * 0.5);
        ctx.closePath();
        ctx.fill();

        // Pale central leaflet rib highlight
        ctx.strokeStyle = 'rgba(195, 224, 118, 0.28)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(256 + side * 3, yBase);
        ctx.quadraticCurveTo(midX, midY - 1.2, tipX, tipY);
        ctx.stroke();
      });
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(8, maxAnisotropy);
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  }

  private createPalmBarkTex(maxAnisotropy: number): THREE.CanvasTexture {
    const w = 256;
    const h = 512;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;

    // Sun-bleached coastal taupe-brown palm trunk base
    const baseGrad = ctx.createLinearGradient(0, 0, w, 0);
    baseGrad.addColorStop(0, '#5a4d41');
    baseGrad.addColorStop(0.5, '#726354');
    baseGrad.addColorStop(1, '#584b3f');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, w, h);

    let seed = 41923;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    // Vertical coarse fibrous coconut trunk grain
    for (let i = 0; i < 320; i++) {
      const fx = rand() * w;
      const fy = rand() * h;
      ctx.fillStyle =
        rand() > 0.5 ? 'rgba(34, 27, 21, 0.28)' : 'rgba(138, 125, 110, 0.22)';
      ctx.fillRect(fx, fy, 1.5 + rand() * 2.5, 16 + rand() * 44);
    }

    // Iconic horizontal leaf-scar rings along the coconut trunk
    const rings = 18;
    for (let r = 0; r < rings; r++) {
      const ry = (r / rings) * h + 10;
      const wave = (rand() - 0.5) * 4;
      // Dark crevice below ring lip
      ctx.strokeStyle = 'rgba(24, 19, 15, 0.62)';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(0, ry + 3);
      ctx.quadraticCurveTo(w * 0.5, ry + 6 + wave, w, ry + 3);
      ctx.stroke();

      // Sun-bleached ash-gray scar ridge
      ctx.strokeStyle = 'rgba(164, 152, 138, 0.45)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, ry);
      ctx.quadraticCurveTo(w * 0.5, ry + 3 + wave, w, ry);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 3);
    return configureColorTexture(tex, maxAnisotropy) as THREE.CanvasTexture;
  }

  private createContactShadowTex(maxAnisotropy: number): THREE.CanvasTexture {
    const s = 256;
    const c = document.createElement('canvas');
    c.width = s;
    c.height = s;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(s * 0.5, s * 0.5, s * 0.08, s * 0.5, s * 0.5, s * 0.48);
    g.addColorStop(0, 'rgba(6, 10, 8, 0.72)');
    g.addColorStop(0.55, 'rgba(8, 12, 10, 0.36)');
    g.addColorStop(0.85, 'rgba(8, 12, 10, 0.1)');
    g.addColorStop(1, 'rgba(8, 12, 10, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = Math.min(4, maxAnisotropy);
    tex.needsUpdate = true;
    return tex;
  }

  private createBpaParkingAsphaltTex(maxAnisotropy: number): THREE.CanvasTexture {
    const w = 1024;
    const h = 2048;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;

    // Dark textured asphalt / concrete parking surface (world x: -22.7..-15.3, z: -12.8..+2.8)
    ctx.fillStyle = '#29303b';
    ctx.fillRect(0, 0, w, h);

    let seed = 88421;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 6500; i++) {
      const shade = Math.round(32 + rand() * 32);
      ctx.fillStyle = `rgb(${shade},${shade + 4},${shade + 10})`;
      ctx.fillRect(rand() * w, rand() * h, 2 + rand() * 4, 2 + rand() * 4);
    }

    const toPxX = (wx: number) => ((wx - -22.7) / 7.4) * w;
    const toPxY = (wz: number) => ((wz - -12.8) / 15.6) * h;

    // Subtle concrete apron border along West entrance (x = -22.7 .. -22.2)
    ctx.fillStyle = '#3b4454';
    ctx.fillRect(0, 0, toPxX(-22.2), h);

    // Bay 1: PARKIR TRUK SOUND (z: -11.8 .. -6.2) - Heavy Yellow Markings
    const bay1Top = toPxY(-11.8);
    const bay1Bot = toPxY(-6.2);
    const bayRight = toPxX(-15.75);
    const bayLeft = toPxX(-22.2);

    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 14;
    ctx.strokeRect(bayLeft, bay1Top, bayRight - bayLeft, bay1Bot - bay1Top);

    // Safety yellow diagonal hazard hatch behind truck bumper
    ctx.save();
    ctx.beginPath();
    ctx.rect(toPxX(-16.35), bay1Top + 12, toPxX(-15.75) - toPxX(-16.35), bay1Bot - bay1Top - 24);
    ctx.clip();
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
    ctx.lineWidth = 18;
    for (let y = bay1Top - 200; y < bay1Bot + 200; y += 52) {
      ctx.beginPath();
      ctx.moveTo(toPxX(-16.4), y);
      ctx.lineTo(toPxX(-15.7), y + 90);
      ctx.stroke();
    }
    ctx.restore();

    // Floor label for Truck Bay
    ctx.save();
    ctx.translate(toPxX(-21.35), toPxY(-9.0));
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = 'rgba(250, 204, 21, 0.85)';
    ctx.font = 'bold 42px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('P TRUK SOUND BPA', 0, 14);
    ctx.restore();

    // Bay 2: PARKIR MOBIL BPA (z: -6.2 .. -2.4) - Crisp White & Cyan Markings
    const bay2Top = toPxY(-6.2);
    const bay2Bot = toPxY(-2.4);
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 12;
    ctx.strokeRect(bayLeft, bay2Top, bayRight - bayLeft, bay2Bot - bay2Top);

    ctx.save();
    ctx.translate(toPxX(-21.35), toPxY(-4.3));
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.9)';
    ctx.font = 'bold 40px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('P MOBIL BPA', 0, 14);
    ctx.restore();

    // Bay 3: PARKIR MOTOR KRU (z: -2.4 .. +2.4) - 6 White Angled Motorcycle Stalls
    const bay3Top = toPxY(-2.4);
    const bay3Bot = toPxY(2.4);
    ctx.fillStyle = '#232933';
    ctx.fillRect(bayLeft, bay3Top, bayRight - bayLeft, bay3Bot - bay3Top);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 12;
    ctx.strokeRect(bayLeft, bay3Top, bayRight - bayLeft, bay3Bot - bay3Top);

    // 6 Individual Motorcycle Stall Dividers
    const motoZList = [-1.55, -0.85, -0.15, 0.55, 1.25, 1.95];
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 7;
    motoZList.forEach((mz) => {
      const py = toPxY(mz - 0.35);
      ctx.beginPath();
      ctx.moveTo(toPxX(-20.4), py);
      ctx.lineTo(toPxX(-17.1), py + 24);
      ctx.stroke();
    });
    const lastPy = toPxY(2.3);
    ctx.beginPath();
    ctx.moveTo(toPxX(-20.4), lastPy);
    ctx.lineTo(toPxX(-17.1), lastPy + 24);
    ctx.stroke();

    ctx.save();
    ctx.translate(toPxX(-21.25), toPxY(0.15));
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = 'rgba(248, 250, 252, 0.9)';
    ctx.font = 'bold 42px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PARKIR MOTOR KRU BPA', 0, 14);
    ctx.restore();

    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy) as THREE.CanvasTexture;
  }

  private createBpaParkingSignTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 768;
    c.height = 384;
    const ctx = c.getContext('2d')!;

    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, 768, 384);

    // Left Blue "P" Parking Badge
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(24, 28, 176, 328);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 6;
    ctx.strokeRect(24, 28, 176, 328);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 175px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('P', 112, 232);

    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('BPA AREA', 112, 315);

    // Right Info Panel (padded inside 226..740)
    ctx.fillStyle = '#ffffff';
    drawFittedCanvasText(ctx, 'PARKIRAN GUDANG BPA', 226, 92, 510, 44, '900', 'sans-serif', 'left', 'middle');

    ctx.fillStyle = '#38bdf8';
    drawFittedCanvasText(ctx, 'TRUK SOUND  ·  MOBIL  ·  MOTOR', 226, 152, 510, 29, 'bold', 'sans-serif', 'left', 'middle');

    ctx.fillStyle = '#cbd5e1';
    drawFittedCanvasText(ctx, 'KHUSUS ARMADA & KRU BANGTO PRO AUDIO', 226, 218, 510, 23, 'bold', 'monospace', 'left', 'middle');

    ctx.fillStyle = '#facc15';
    ctx.fillRect(226, 260, 504, 6);

    ctx.fillStyle = '#94a3b8';
    drawFittedCanvasText(ctx, 'MASUK MUNDUR · JAGA JALUR BONGKAR MUAT', 226, 314, 510, 21, 'bold', 'sans-serif', 'left', 'middle');

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 756, 372);

    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy) as THREE.CanvasTexture;
  }

  private createBpaCarLiveryTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d')!;

    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 512, 256);

    // Cyan-Blue racing stripe along lower door panel
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(0, 148, 512, 54);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 202, 512, 54);

    ctx.fillStyle = '#0f172a';
    drawFittedCanvasText(ctx, 'BPA PRO AUDIO', 256, 82, 464, 42, 'italic 900', 'sans-serif', 'center', 'middle');

    ctx.fillStyle = '#0284c7';
    drawFittedCanvasText(ctx, 'OFFICIAL CREW & SOUND SUPPORT', 256, 124, 464, 21, 'bold', 'sans-serif', 'center', 'middle');

    ctx.fillStyle = '#ffffff';
    drawFittedCanvasText(ctx, 'BANGTO SOUND SYSTEM · B 125 BPA', 256, 175, 464, 25, 'bold', 'monospace', 'center', 'middle');

    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy) as THREE.CanvasTexture;
  }

  private createHumanFaceOverlayTex(
    isFemale: boolean,
    isMatureMale: boolean,
    maxAnisotropy: number
  ): THREE.CanvasTexture {
    // Crisp 1024x1024 GTA 6-grade facial detail map (drawn in 512 logical coordinate space at 2x supersampling)
    const logicalSize = 512;
    const c = document.createElement('canvas');
    c.width = logicalSize * 2;
    c.height = logicalSize * 2;
    const ctx = c.getContext('2d')!;
    ctx.scale(2, 2);
    ctx.clearRect(0, 0, logicalSize, logicalSize);

    // 1. Photorealistic anatomical ambient occlusion & subsurface scattering warmth
    const foreheadGlow = ctx.createRadialGradient(256, 134, 12, 256, 138, 136);
    foreheadGlow.addColorStop(0, 'rgba(255, 244, 228, 0.22)');
    foreheadGlow.addColorStop(0.65, 'rgba(255, 236, 218, 0.08)');
    foreheadGlow.addColorStop(1, 'rgba(255, 240, 224, 0)');
    ctx.fillStyle = foreheadGlow;
    ctx.fillRect(88, 32, 336, 190);

    // Sculpted temple hollows, cheekbone underside & jawline contour shadow
    const jawShadow = ctx.createRadialGradient(256, 256, 118, 256, 268, 242);
    jawShadow.addColorStop(0, 'rgba(72, 38, 22, 0)');
    jawShadow.addColorStop(0.7, 'rgba(72, 38, 22, 0.1)');
    jawShadow.addColorStop(1, 'rgba(46, 22, 12, 0.3)');
    ctx.fillStyle = jawShadow;
    ctx.fillRect(0, 0, logicalSize, logicalSize);

    // Subtle brow-bone shadow & warm living cheek flush + cheekbone oil specular
    [162, 350].forEach((cx) => {
      const sign = cx < 256 ? -1 : 1;
      const blush = ctx.createRadialGradient(cx, 294, 8, cx, 294, 62);
      blush.addColorStop(0, isFemale ? 'rgba(232, 102, 116, 0.3)' : 'rgba(182, 88, 64, 0.18)');
      blush.addColorStop(0.55, isFemale ? 'rgba(222, 106, 112, 0.13)' : 'rgba(168, 86, 62, 0.07)');
      blush.addColorStop(1, 'rgba(220, 106, 112, 0)');
      ctx.fillStyle = blush;
      ctx.beginPath();
      ctx.arc(cx, 294, 62, 0, Math.PI * 2);
      ctx.fill();

      // Zygomatic cheekbone sunlit specular highlight
      const cheekSpec = ctx.createRadialGradient(cx - sign * 8, 272, 3, cx, 272, 34);
      cheekSpec.addColorStop(0, 'rgba(255, 248, 236, 0.24)');
      cheekSpec.addColorStop(1, 'rgba(255, 245, 232, 0)');
      ctx.fillStyle = cheekSpec;
      ctx.beginPath();
      ctx.arc(cx, 272, 34, 0, Math.PI * 2);
      ctx.fill();

      // Subtle hollow under cheekbone (gives real sculpted adult facial structure)
      const hollow = ctx.createRadialGradient(cx + sign * 18, 336, 4, cx + sign * 18, 336, 42);
      hollow.addColorStop(0, isFemale ? 'rgba(84, 46, 30, 0.11)' : 'rgba(72, 38, 22, 0.17)');
      hollow.addColorStop(1, 'rgba(72, 38, 22, 0)');
      ctx.fillStyle = hollow;
      ctx.beginPath();
      ctx.ellipse(cx + sign * 18, 336, 36, 22, sign * 0.42, 0, Math.PI * 2);
      ctx.fill();

      // Natural faint nasolabial fold crease (stronger on mature faces)
      ctx.strokeStyle = isMatureMale
        ? 'rgba(70, 36, 20, 0.28)'
        : isFemale
          ? 'rgba(82, 44, 28, 0.08)'
          : 'rgba(74, 38, 22, 0.14)';
      ctx.lineWidth = isMatureMale ? 2.6 : 1.7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(256 + sign * 24, 316);
      ctx.quadraticCurveTo(256 + sign * 42, 344, 256 + sign * 46, 376);
      ctx.stroke();
    });

    // Subtle facial micro-pores & natural skin freckles across nose bridge & cheeks
    for (let p = 0; p < 220; p++) {
      const px = 148 + ((p * 79 + 23) % 216);
      const py = 240 + ((p * 113 + 41) % 136);
      ctx.fillStyle = p % 4 === 0 ? 'rgba(110, 60, 36, 0.08)' : 'rgba(255, 244, 232, 0.07)';
      ctx.fillRect(px, py, 1.1, 1.1);
    }

    // 2. Sculpted Nose Shading (side planes, bridge oil highlight, soft nostril alae & philtrum)
    const noseBridgeHi = ctx.createLinearGradient(256, 210, 256, 314);
    noseBridgeHi.addColorStop(0, 'rgba(255, 246, 234, 0.16)');
    noseBridgeHi.addColorStop(0.7, 'rgba(255, 246, 234, 0.28)');
    noseBridgeHi.addColorStop(1, 'rgba(255, 244, 230, 0)');
    ctx.fillStyle = noseBridgeHi;
    ctx.beginPath();
    ctx.ellipse(256, 264, 7.5, 38, 0, 0, Math.PI * 2);
    ctx.fill();

    // Nose tip highlight dot
    const tipHi = ctx.createRadialGradient(256, 304, 1, 256, 304, 12);
    tipHi.addColorStop(0, 'rgba(255, 248, 238, 0.26)');
    tipHi.addColorStop(1, 'rgba(255, 248, 238, 0)');
    ctx.fillStyle = tipHi;
    ctx.beginPath();
    ctx.arc(256, 304, 12, 0, Math.PI * 2);
    ctx.fill();

    // Soft side-of-nose & under-nose AO shadow
    [-16, 16].forEach((dx) => {
      const sideGrad = ctx.createRadialGradient(256 + dx, 278, 2, 256 + dx, 278, 22);
      sideGrad.addColorStop(0, 'rgba(72, 38, 20, 0.25)');
      sideGrad.addColorStop(1, 'rgba(78, 42, 24, 0)');
      ctx.fillStyle = sideGrad;
      ctx.beginPath();
      ctx.ellipse(256 + dx, 278, 12, 34, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    // Realistic nostrils & subtle alar crease
    [-11.5, 11.5].forEach((nx) => {
      ctx.fillStyle = 'rgba(42, 18, 11, 0.52)';
      ctx.beginPath();
      ctx.ellipse(256 + nx, 316, 6.2, 3.4, nx < 0 ? 0.26 : -0.26, 0, Math.PI * 2);
      ctx.fill();
    });
    // Philtrum dimple + Cupid's bow ridge highlight
    ctx.fillStyle = 'rgba(84, 44, 26, 0.18)';
    ctx.beginPath();
    ctx.ellipse(256, 336, 6.2, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // 3. GTA 6 Photorealistic Eyes (deep socket AO, double eyelid fold, fibrous amber-brown iris, limbal ring, feathered lashes)
    [186, 326].forEach((ex, idx) => {
      const sign = idx === 0 ? -1 : 1;

      // Soft orbital socket shading + subtle lower tear-trough contour
      const socketGrad = ctx.createRadialGradient(ex, 229, 12, ex, 230, 48);
      socketGrad.addColorStop(0, 'rgba(68, 36, 20, 0.28)');
      socketGrad.addColorStop(0.68, 'rgba(74, 40, 24, 0.1)');
      socketGrad.addColorStop(1, 'rgba(74, 40, 24, 0)');
      ctx.fillStyle = socketGrad;
      ctx.beginPath();
      ctx.ellipse(ex, 230, 46, 30, 0, 0, Math.PI * 2);
      ctx.fill();

      // Upper eyelid crease (natural Indonesian double-lid contour)
      ctx.strokeStyle = 'rgba(60, 30, 16, 0.56)';
      ctx.lineWidth = isFemale ? 2.8 : 3.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - 29, 222);
      ctx.quadraticCurveTo(ex, 202, ex + 29, 221);
      ctx.stroke();

      // Natural almond eye clipping path
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(ex - 27, 233);
      ctx.quadraticCurveTo(ex, 214 - (isFemale ? 2.2 : 0.4), ex + 27, 232);
      ctx.quadraticCurveTo(ex, 248 + (isFemale ? 1.8 : 0.4), ex - 27, 233);
      ctx.closePath();
      ctx.clip();

      // Natural warm sclera with top-lid cast shadow & subtle corner depth
      const scleraGrad = ctx.createLinearGradient(ex, 214, ex, 248);
      scleraGrad.addColorStop(0, '#bfc7d1');
      scleraGrad.addColorStop(0.24, '#f2efe9');
      scleraGrad.addColorStop(0.84, '#f7f4ee');
      scleraGrad.addColorStop(1, '#d8d0c7');
      ctx.fillStyle = scleraGrad;
      ctx.fillRect(ex - 32, 210, 64, 42);

      // Tear duct caruncle at inner corner
      const innerX = ex - sign * 23.5;
      ctx.fillStyle = 'rgba(208, 114, 108, 0.62)';
      ctx.beginPath();
      ctx.arc(innerX, 233, 5.2, 0, Math.PI * 2);
      ctx.fill();

      // Deep dark-brown Indonesian iris with crisp limbal ring
      const irisR = isFemale ? 13.5 : 12.6;
      const irisGrad = ctx.createRadialGradient(ex, 233, 3, ex, 232, irisR);
      irisGrad.addColorStop(0, '#120805');
      irisGrad.addColorStop(0.42, '#432515');
      irisGrad.addColorStop(0.76, '#2b160c');
      irisGrad.addColorStop(0.92, '#140a06');
      irisGrad.addColorStop(1, '#0c0604');
      ctx.fillStyle = irisGrad;
      ctx.beginPath();
      ctx.arc(ex, 232, irisR, 0, Math.PI * 2);
      ctx.fill();

      // Radiating organic iris stroma fibers (24 micro-filaments for photographic close-up realism!)
      ctx.strokeStyle = 'rgba(154, 96, 52, 0.32)';
      ctx.lineWidth = 0.85;
      for (let f = 0; f < 24; f++) {
        const ang = (f / 24) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(ex + Math.cos(ang) * 5.6, 232 + Math.sin(ang) * 5.6);
        ctx.lineTo(ex + Math.cos(ang) * (irisR - 1.5), 232 + Math.sin(ang) * (irisR - 1.5));
        ctx.stroke();
      }

      // Warm amber lower-iris caustic bounce light
      ctx.fillStyle = 'rgba(168, 104, 56, 0.36)';
      ctx.beginPath();
      ctx.arc(ex + 1.2, 236.5, irisR * 0.48, 0, Math.PI * 2);
      ctx.fill();

      // Deep black pupil
      ctx.fillStyle = '#050507';
      ctx.beginPath();
      ctx.arc(ex, 232, 5.6, 0, Math.PI * 2);
      ctx.fill();

      // Crisp dual HDR sky/window corneal catchlights
      ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
      ctx.beginPath();
      ctx.ellipse(ex - 4.0, 227.2, 2.9, 2.2, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(224, 244, 255, 0.65)';
      ctx.beginPath();
      ctx.arc(ex + 4.0, 236.0, 1.35, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // Upper lash line + feathered individual eyelash strokes
      ctx.strokeStyle = '#120b08';
      ctx.lineWidth = isFemale ? 4.8 : 3.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - 27, 233);
      ctx.quadraticCurveTo(ex, 213.5 - (isFemale ? 2.2 : 0.4), ex + 27 + sign * (isFemale ? 4.5 : 1.2), 231);
      ctx.stroke();

      // Fine individual upper eyelashes along outer half
      ctx.lineWidth = isFemale ? 1.35 : 0.95;
      for (let l = 0; l < 11; l++) {
        const lt = l / 10;
        const lx = ex - 22 + lt * 46;
        const ly = 231 - Math.sin(lt * Math.PI) * 14;
        const lashLen = (isFemale ? 6.5 : 3.8) * (0.55 + lt * 0.55);
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(lx + sign * (2.2 + lt * 2.5), ly - lashLen);
        ctx.stroke();
      }

      // Soft lower lash & waterline shadow
      ctx.strokeStyle = 'rgba(54, 30, 18, 0.4)';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(ex - 22, 235);
      ctx.quadraticCurveTo(ex, 247, ex + 23, 234);
      ctx.stroke();

      // Hyper-detailed individual eyebrow hairs (30 feathered strokes)
      ctx.strokeStyle = isMatureMale ? '#201915' : '#180f0b';
      ctx.lineCap = 'round';
      const browCount = 30;
      for (let b = 0; b < browCount; b++) {
        const t = b / (browCount - 1);
        const bx = ex - sign * 31 + sign * (t * 64);
        const arch = Math.sin(t * Math.PI) * (isFemale ? 13.5 : 9.5);
        const by = 196 - arch + t * (isFemale ? 3.2 : 2.2);
        ctx.lineWidth = (isFemale ? 1.65 : 2.4) * (1 - Math.abs(t - 0.36) * 0.55);
        ctx.beginPath();
        ctx.moveTo(bx - sign * 1.8, by + 3.4);
        ctx.lineTo(bx + sign * 5.2, by - (isFemale ? 3.4 : 4.4));
        ctx.stroke();
      }
    });

    // 4. Optional Mature Indonesian Mustache & Fine Stubble Micro-Hairs
    if (isMatureMale) {
      const stubbleGrad = ctx.createRadialGradient(256, 398, 16, 256, 398, 92);
      stubbleGrad.addColorStop(0, 'rgba(24, 18, 14, 0.2)');
      stubbleGrad.addColorStop(0.75, 'rgba(24, 18, 14, 0.08)');
      stubbleGrad.addColorStop(1, 'rgba(24, 18, 14, 0)');
      ctx.fillStyle = stubbleGrad;
      ctx.beginPath();
      ctx.ellipse(256, 396, 86, 58, 0, 0, Math.PI * 2);
      ctx.fill();

      // Fine stubble stipple dots around jaw & chin
      ctx.fillStyle = 'rgba(22, 16, 12, 0.34)';
      for (let sIdx = 0; sIdx < 160; sIdx++) {
        const sa = ((sIdx * 137) % 360) * (Math.PI / 180);
        const sr = Math.sqrt((sIdx % 37) / 37);
        const sx = 256 + Math.cos(sa) * 76 * sr;
        const sy = 406 + Math.sin(sa) * 42 * sr;
        if (sy > 378 && sy < 448) ctx.fillRect(sx, sy, 1.1, 1.4);
      }

      // Groomed Indonesian mustache hair strokes
      ctx.strokeStyle = 'rgba(22, 16, 12, 0.86)';
      ctx.lineCap = 'round';
      for (let m = -24; m <= 24; m++) {
        const mx = 256 + m * 1.65;
        const drop = Math.abs(m) * 0.42;
        ctx.lineWidth = Math.abs(m) < 16 ? 1.85 : 1.35;
        ctx.beginPath();
        ctx.moveTo(mx, 344 + drop * 0.45);
        ctx.lineTo(mx + (m >= 0 ? 3.2 : -3.2), 356 + drop);
        ctx.stroke();
      }
    }

    // 5. Realistic Sculpted Lips (Cupid's bow, lip vertical micro-creases, natural moisture sheen)
    ctx.fillStyle = isFemale ? 'rgba(186, 66, 80, 0.9)' : 'rgba(142, 72, 62, 0.76)';
    ctx.beginPath();
    ctx.moveTo(217, 369);
    ctx.quadraticCurveTo(238, 353, 256, 361);
    ctx.quadraticCurveTo(274, 353, 295, 369);
    ctx.quadraticCurveTo(256, 374.5, 217, 369);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = isFemale ? 'rgba(210, 88, 102, 0.86)' : 'rgba(160, 88, 78, 0.7)';
    ctx.beginPath();
    ctx.moveTo(219, 369);
    ctx.quadraticCurveTo(256, 375, 293, 369);
    ctx.quadraticCurveTo(256, 394, 219, 369);
    ctx.closePath();
    ctx.fill();

    // Fine vertical lip texture creases
    ctx.strokeStyle = isFemale ? 'rgba(130, 38, 50, 0.22)' : 'rgba(92, 42, 34, 0.22)';
    ctx.lineWidth = 0.8;
    for (let lp = -6; lp <= 6; lp++) {
      const lx = 256 + lp * 4.5;
      ctx.beginPath();
      ctx.moveTo(lx, 372);
      ctx.lineTo(lx + lp * 0.15, 383 - Math.abs(lp) * 0.5);
      ctx.stroke();
    }

    // Soft natural moisture sheen on lower lip
    ctx.fillStyle = isFemale ? 'rgba(255, 238, 240, 0.42)' : 'rgba(255, 236, 228, 0.2)';
    ctx.beginPath();
    ctx.ellipse(256, 379, 14.5, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Mouth parting line & soft smile corners
    ctx.strokeStyle = 'rgba(62, 22, 16, 0.74)';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(215, 368);
    ctx.quadraticCurveTo(256, 376, 297, 368);
    ctx.stroke();

    // Subtle under-lip chin dimple shadow
    const chinShadow = ctx.createRadialGradient(256, 398, 2, 256, 398, 26);
    chinShadow.addColorStop(0, 'rgba(68, 34, 18, 0.26)');
    chinShadow.addColorStop(1, 'rgba(72, 38, 22, 0)');
    ctx.fillStyle = chinShadow;
    ctx.beginPath();
    ctx.ellipse(256, 398, 26, 10.5, 0, 0, Math.PI * 2);
    ctx.fill();

    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy) as THREE.CanvasTexture;
  }

  private createHumanSkinMicroTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#fcf6f0';
    ctx.fillRect(0, 0, 512, 512);

    // Rich organic subsurface warm rose/amber mottling (prevents flat CGI plastic look)
    for (let i = 0; i < 140; i++) {
      const x = (i * 113 + 19) % 512;
      const y = (i * 197 + 43) % 512;
      const r = 18 + (i % 7) * 9;
      const g = ctx.createRadialGradient(x, y, 2, x, y, r);
      g.addColorStop(
        0,
        i % 3 === 0
          ? 'rgba(232, 190, 174, 0.14)'
          : i % 3 === 1
            ? 'rgba(255, 240, 224, 0.14)'
            : 'rgba(218, 188, 172, 0.1)'
      );
      g.addColorStop(1, 'rgba(255, 240, 230, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // High-density micro-pore grain
    for (let p = 0; p < 2400; p++) {
      const px = (p * 73 + 17) % 512;
      const py = (p * 149 + 31) % 512;
      ctx.fillStyle = p % 3 === 0 ? 'rgba(176, 134, 114, 0.085)' : 'rgba(255, 250, 245, 0.08)';
      ctx.fillRect(px, py, 1.5, 1.5);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    return configureColorTexture(tex, maxAnisotropy) as THREE.CanvasTexture;
  }

  private createHumanSkinBumpTex(maxAnisotropy: number): THREE.CanvasTexture {
    const s = 256;
    const c = document.createElement('canvas');
    c.width = s;
    c.height = s;
    const ctx = c.getContext('2d')!;
    const img = ctx.createImageData(s, s);
    const d = img.data;
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        // Organic cellular skin micro-pore relief
        const h1 = Math.sin(x * 0.65 + Math.cos(y * 0.45)) * Math.cos(y * 0.65);
        const h2 = Math.sin((x * 1.9 + y * 1.3)) * 0.35;
        const v = Math.max(90, Math.min(168, Math.round(128 + (h1 * 18 + h2 * 14))));
        const idx = (y * s + x) << 2;
        d[idx] = v;
        d[idx + 1] = v;
        d[idx + 2] = v;
        d[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return configureDataTexture(new THREE.CanvasTexture(c), maxAnisotropy, 5, 5) as THREE.CanvasTexture;
  }

  private createHumanHairStrandTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#c4c0bc';
    ctx.fillRect(0, 0, 512, 512);

    // Fine vertical silky hair strands with natural clump variation & root depth
    for (let x = 0; x < 512; x += 2) {
      const v = 148 + Math.floor(Math.sin(x * 0.25) * 34 + Math.cos(x * 0.91) * 28 + Math.sin(x * 2.1) * 14);
      ctx.strokeStyle = `rgb(${v},${v - 2},${v - 4})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x + Math.sin(x * 0.14) * 5, 170, x - Math.cos(x * 0.11) * 5, 340, x, 512);
      ctx.stroke();
    }
    // Dual anisotropic-style crown sheen ribbons (realistic glossy GTA 6 hair highlight)
    const sheen = ctx.createLinearGradient(0, 110, 0, 320);
    sheen.addColorStop(0, 'rgba(255,255,255,0)');
    sheen.addColorStop(0.38, 'rgba(255,252,248,0.28)');
    sheen.addColorStop(0.55, 'rgba(255,250,245,0.08)');
    sheen.addColorStop(0.76, 'rgba(255,248,242,0.18)');
    sheen.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 110, 512, 210);

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 2);
    return configureColorTexture(tex, maxAnisotropy) as THREE.CanvasTexture;
  }

  private createHumanHairBumpTex(maxAnisotropy: number): THREE.CanvasTexture {
    const s = 256;
    const c = document.createElement('canvas');
    c.width = s;
    c.height = s;
    const ctx = c.getContext('2d')!;
    const img = ctx.createImageData(s, s);
    const d = img.data;
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const wave = x + Math.sin(y * 0.06) * 2.2;
        const strand = Math.sin(wave * 1.4) * 32 + Math.cos(wave * 3.1) * 18;
        const v = Math.max(60, Math.min(200, Math.round(128 + strand)));
        const idx = (y * s + x) << 2;
        d[idx] = v;
        d[idx + 1] = v;
        d[idx + 2] = v;
        d[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return configureDataTexture(new THREE.CanvasTexture(c), maxAnisotropy, 4, 2) as THREE.CanvasTexture;
  }

  private createFabricCottonTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#efefef';
    ctx.fillRect(0, 0, 512, 512);

    // Realistic organic cloth drape folds & micro-wrinkle shading
    for (let i = 0; i < 10; i++) {
      const fx = i * 52 + 18;
      const fold = ctx.createLinearGradient(fx - 22, 0, fx + 22, 0);
      fold.addColorStop(0, 'rgba(0,0,0,0)');
      fold.addColorStop(0.5, i % 2 === 0 ? 'rgba(0,0,0,0.095)' : 'rgba(255,255,255,0.14)');
      fold.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = fold;
      ctx.fillRect(fx - 22, 0, 44, 512);
    }
    // Subtle diagonal torso fabric tension creases
    for (let w = 0; w < 6; w++) {
      ctx.strokeStyle = w % 2 === 0 ? 'rgba(0,0,0,0.045)' : 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, 60 + w * 78);
      ctx.quadraticCurveTo(256, 86 + w * 78, 512, 46 + w * 78);
      ctx.stroke();
    }
    // Fine cotton jersey micro-weave crosshatch
    ctx.fillStyle = 'rgba(0,0,0,0.042)';
    for (let y = 0; y < 512; y += 4) ctx.fillRect(0, y, 512, 1);
    for (let x = 0; x < 512; x += 4) ctx.fillRect(x, 0, 1, 512);

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    return configureColorTexture(tex, maxAnisotropy) as THREE.CanvasTexture;
  }

  private createFabricDenimTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#e4e7ec';
    ctx.fillRect(0, 0, 512, 512);

    // Authentic diagonal denim twill weave + slub threads
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.085)';
    ctx.lineWidth = 1.4;
    for (let i = -512; i < 1024; i += 6) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 512, 512);
      ctx.stroke();
    }
    // Natural thigh/knee whisker wash fade & side seam shadow
    const fade = ctx.createLinearGradient(0, 0, 512, 0);
    fade.addColorStop(0, 'rgba(0,0,0,0.16)');
    fade.addColorStop(0.22, 'rgba(0,0,0,0.04)');
    fade.addColorStop(0.5, 'rgba(255,255,255,0.16)');
    fade.addColorStop(0.78, 'rgba(0,0,0,0.04)');
    fade.addColorStop(1, 'rgba(0,0,0,0.16)');
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle double-stitched outer seam line
    ctx.strokeStyle = 'rgba(245, 200, 120, 0.25)';
    ctx.setLineDash([4, 3]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(10, 512);
    ctx.stroke();
    ctx.setLineDash([]);

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    return configureColorTexture(tex, maxAnisotropy) as THREE.CanvasTexture;
  }

  private createFabricBatikTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    // Rich deep Javanese Sogan Batik base (unmistakably formal dark-mahogany & gold batik)
    ctx.fillStyle = '#3b1e0d';
    ctx.fillRect(0, 0, 256, 256);

    // Alternating deep indigo-chocolate diagonal Parang bands
    ctx.strokeStyle = '#1f0e06';
    ctx.lineWidth = 14;
    for (let i = -256; i < 512; i += 44) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 256, 256);
      ctx.stroke();
    }

    // Crisp golden-ochre Parang flame lines
    ctx.strokeStyle = '#d99b32';
    ctx.lineWidth = 3.2;
    for (let i = -256; i < 512; i += 44) {
      ctx.beginPath();
      ctx.moveTo(i + 9, 0);
      ctx.lineTo(i + 265, 256);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(i - 9, 0);
      ctx.lineTo(i + 247, 256);
      ctx.stroke();
    }

    // Intricate Kawung floral diamond rosettes + cream isen-isen dots
    for (let y = 16; y < 256; y += 32) {
      for (let x = 16; x < 256; x += 32) {
        ctx.fillStyle = '#c98827';
        ctx.beginPath();
        ctx.arc(x, y, 6.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#1a0b04';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.fillStyle = '#faeccb';
        ctx.beginPath();
        ctx.arc(x, y, 2.3, 0, Math.PI * 2);
        ctx.fill();
        // Tiny surrounding batik cecek dots
        ctx.fillStyle = '#f3d492';
        for (let d = 0; d < 4; d++) {
          const ang = (d * Math.PI) / 2 + Math.PI / 4;
          ctx.beginPath();
          ctx.arc(x + Math.cos(ang) * 9.5, y + Math.sin(ang) * 9.5, 1.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2.4, 2.4);
    return configureColorTexture(tex, maxAnisotropy) as THREE.CanvasTexture;
  }

  private createFabricSarungTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    // Neutral light base for Indonesian Wadimor/Atlas plaid woven sarung
    ctx.fillStyle = '#e6eae8';
    ctx.fillRect(0, 0, 256, 256);

    // Horizontal & vertical woven plaid stripes
    const stripes = [
      { pos: 0, w: 22, col: 'rgba(15, 23, 42, 0.34)' },
      { pos: 30, w: 8, col: 'rgba(234, 179, 8, 0.45)' },
      { pos: 64, w: 36, col: 'rgba(15, 23, 42, 0.22)' },
      { pos: 120, w: 14, col: 'rgba(255, 255, 255, 0.42)' },
      { pos: 148, w: 24, col: 'rgba(15, 23, 42, 0.32)' },
      { pos: 196, w: 10, col: 'rgba(234, 179, 8, 0.38)' },
      { pos: 224, w: 16, col: 'rgba(255, 255, 255, 0.34)' },
    ];
    stripes.forEach((s) => {
      ctx.fillStyle = s.col;
      ctx.fillRect(0, s.pos, 256, s.w);
      ctx.fillRect(s.pos, 0, s.w, 256);
    });
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 2);
    return configureColorTexture(tex, maxAnisotropy) as THREE.CanvasTexture;
  }

  private createFabricHijabTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#f2f2f2';
    ctx.fillRect(0, 0, 256, 256);

    // Soft flowing chiffon/voal vertical folds
    for (let i = 0; i < 8; i++) {
      const fx = i * 32 + 16;
      const g = ctx.createLinearGradient(fx - 15, 0, fx + 15, 0);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(0.5, i % 2 === 0 ? 'rgba(0,0,0,0.09)' : 'rgba(255,255,255,0.14)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(fx - 15, 0, 30, 256);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    return configureColorTexture(tex, maxAnisotropy) as THREE.CanvasTexture;
  }

  private createFabricBumpTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    const img = ctx.createImageData(128, 128);
    const d = img.data;
    for (let y = 0; y < 128; y++) {
      for (let x = 0; x < 128; x++) {
        const checker = (((x >> 1) + (y >> 1)) & 1) === 0 ? 154 : 104;
        const idx = (y * 128 + x) << 2;
        d[idx] = checker;
        d[idx + 1] = checker;
        d[idx + 2] = checker;
        d[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    return configureDataTexture(tex, maxAnisotropy, 6, 6) as THREE.CanvasTexture;
  }

  private createBpaCrewShirtTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#0369a1';
    ctx.fillRect(0, 0, 512, 512);

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 360, 512, 152);

    // Front & Back "BPA CREW" badge
    [128, 384].forEach((cx) => {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'italic 900 32px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('BPA', cx, 195);
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText('CREW', cx, 225);
    });

    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy) as THREE.CanvasTexture;
  }

  private drawDnbLogoPlate(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    wBadge: number,
    hBadge: number
  ): void {
    const x = cx - wBadge * 0.5;
    const y = cy - hBadge * 0.5;
    ctx.fillStyle = '#0e1116';
    ctx.fillRect(x, y, wBadge, hBadge);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, wBadge, hBadge);
    // Signature d&b orange hairline accent
    ctx.fillStyle = '#f97316';
    ctx.fillRect(x + 2, y + hBadge - Math.max(3, hBadge * 0.14), wBadge - 4, Math.max(2, hBadge * 0.1));
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 ${Math.round(hBadge * 0.54)}px Inter, Arial, sans-serif`;
    ctx.fillText('d&b', cx, cy - hBadge * 0.06);
  }

  private createDnbSubTex(maxAnisotropy: number): THREE.CanvasTexture {
    const w = 768;
    const h = 420;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;

    // Signature d&b anthracite grey-black 2K PCP cabinet bezel
    ctx.fillStyle = '#1b1f25';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#333b47';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);

    // Recessed acoustic grille cavity
    ctx.fillStyle = '#0d1015';
    ctx.fillRect(18, 18, w - 36, h - 36);

    // Dual 21"/18" infra-subwoofer driver cones visible behind acoustic foam/grille
    [w * 0.27, w * 0.73].forEach((wx) => {
      const grad = ctx.createRadialGradient(wx, h * 0.5, 22, wx, h * 0.5, 146);
      grad.addColorStop(0, '#07080c');
      grad.addColorStop(0.32, '#1a1e26');
      grad.addColorStop(0.84, '#11151b');
      grad.addColorStop(1, '#0a0c10');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(wx, h * 0.5, 146, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    });

    // Center flared cardioid / reflex horn ports
    ctx.fillStyle = '#050608';
    ctx.fillRect(w * 0.455, 28, w * 0.09, h - 56);
    ctx.fillStyle = '#1f2530';
    ctx.fillRect(w * 0.494, 28, w * 0.012, h - 56);

    // Fine hexagonal steel acoustic mesh
    this.drawPerforatedSteelMesh(ctx, 18, 18, w - 36, h - 36, 7);

    // Side structural frame ribs
    ctx.fillStyle = '#252b35';
    ctx.fillRect(16, 16, 12, h - 32);
    ctx.fillRect(w - 28, 16, 12, h - 32);

    // Authentic "d&b" badge & "SL-SUB" stencil plate
    this.drawDnbLogoPlate(ctx, 70, 56, 68, 38);
    ctx.fillStyle = '#cbd5e1';
    ctx.textAlign = 'right';
    ctx.font = '700 18px Inter, Arial, sans-serif';
    ctx.fillText('d&b audiotechnik · SL-SUB', w - 36, h - 30);

    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy, false) as THREE.CanvasTexture;
  }

  private createDnbLineArrayTex(maxAnisotropy: number): THREE.CanvasTexture {
    const w = 768;
    const h = 256;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;

    // Signature d&b anthracite housing
    ctx.fillStyle = '#1d2229';
    ctx.fillRect(0, 0, w, h);

    // Acoustic chamber
    ctx.fillStyle = '#0c0f14';
    ctx.fillRect(22, 14, w - 44, h - 28);

    // Dual outer 14" LF drivers + dual 10" cardioid MF + central planar HF waveguide
    [w * 0.22, w * 0.78].forEach((wx) => {
      const grad = ctx.createRadialGradient(wx, h * 0.5, 16, wx, h * 0.5, 92);
      grad.addColorStop(0, '#07080c');
      grad.addColorStop(0.42, '#181c24');
      grad.addColorStop(1, '#090b0f');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(wx, h * 0.5, 92, 0, Math.PI * 2);
      ctx.fill();
    });

    // Center HF ribbon waveguide slit & dual vertical phase plugs
    ctx.fillStyle = '#06080b';
    ctx.fillRect(w * 0.42, 22, w * 0.16, h - 44);
    ctx.fillStyle = '#2b3240';
    ctx.fillRect(w * 0.486, 24, w * 0.028, h - 48);

    this.drawPerforatedSteelMesh(ctx, 22, 14, w - 44, h - 28, 7);

    // Rigging aluminum side cheeks
    ctx.fillStyle = '#2a313d';
    ctx.fillRect(0, 0, 26, h);
    ctx.fillRect(w - 26, 0, 26, h);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(22, 14, w - 44, h - 28);

    // Dual d&b GSL8 badges
    this.drawDnbLogoPlate(ctx, 74, h * 0.5, 64, 36);
    this.drawDnbLogoPlate(ctx, w - 74, h * 0.5, 64, 36);
    ctx.fillStyle = '#cbd5e1';
    ctx.textAlign = 'center';
    ctx.font = '700 15px Inter, Arial, sans-serif';
    ctx.fillText('GSL8 · d&b audiotechnik', w * 0.5, h - 22);

    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy, false) as THREE.CanvasTexture;
  }

  private createDnbAmpRackTex(maxAnisotropy: number): THREE.CanvasTexture {
    const w = 512;
    const h = 768;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;

    // Touring rack matte black interior
    ctx.fillStyle = '#101318';
    ctx.fillRect(0, 0, w, h);

    // Silver brushed rack rails
    ctx.fillStyle = '#475569';
    ctx.fillRect(0, 0, 22, h);
    ctx.fillRect(w - 22, 0, 22, h);

    // Top unit: DS10 Audio Network Bridge (Dante/AES)
    ctx.fillStyle = '#1c222b';
    ctx.fillRect(24, 18, w - 48, 86);
    ctx.fillStyle = '#22c55e';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(64 + i * 24, 62, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 18px Inter, Arial, sans-serif';
    ctx.fillText('d&b DS10 NETWORK', 228, 68);

    // 3x d&b D80 4-Channel High-Power DSP Amplifiers
    [122, 336, 550].forEach((uy, idx) => {
      ctx.fillStyle = '#1e242d';
      ctx.fillRect(24, uy, w - 48, 194);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.strokeRect(24, uy, w - 48, 194);

      // Intake grille louvers left
      ctx.fillStyle = '#090b0f';
      ctx.fillRect(42, uy + 24, 140, 146);
      for (let gx = 48; gx < 176; gx += 12) {
        ctx.fillStyle = '#1a202c';
        ctx.fillRect(gx, uy + 28, 6, 138);
      }

      // Signature d&b D80 Color OLED Touchscreen
      ctx.fillStyle = '#04070d';
      ctx.fillRect(198, uy + 26, 192, 118);
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 2;
      ctx.strokeRect(198, uy + 26, 192, 118);

      ctx.fillStyle = '#fb923c';
      ctx.font = 'bold 16px monospace';
      ctx.fillText(`D80 #${idx + 1} · 4x4kW`, 210, uy + 52);
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 13px monospace';
      ctx.fillText(idx === 2 ? 'CH1-4: SL-SUB' : 'CH1-4: GSL8 TOP', 210, uy + 76);
      ctx.fillStyle = '#22c55e';
      ctx.fillText('ONLINE · 230V OK', 210, uy + 100);

      // Signal bars on OLED
      for (let b = 0; b < 4; b++) {
        ctx.fillStyle = b === 3 ? '#f59e0b' : '#22c55e';
        ctx.fillRect(212 + b * 42, uy + 114, 34, 16);
      }

      // Rotary Jog Wheel + Power Switch right
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(438, uy + 82, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(438, uy + 148, 8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '900 14px Inter, Arial, sans-serif';
      ctx.fillText('d&b audiotechnik', 198, uy + 174);
    });

    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy, false) as THREE.CanvasTexture;
  }

  private createBpaStudioWallTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    // Architectural standing-seam dark metallic acoustic cladding + concrete masonry plinth
    ctx.fillStyle = '#1b2434';
    ctx.fillRect(0, 0, 1024, 512);
    for (let x = 0; x < 1024; x += 32) {
      const ribGrad = ctx.createLinearGradient(x, 0, x + 32, 0);
      ribGrad.addColorStop(0, '#2a374c');
      ribGrad.addColorStop(0.18, '#233044');
      ribGrad.addColorStop(0.55, '#182233');
      ribGrad.addColorStop(0.85, '#111827');
      ribGrad.addColorStop(1, '#2f3d54');
      ctx.fillStyle = ribGrad;
      ctx.fillRect(x, 0, 32, 350);
    }
    // Horizontal panel seams & metallic fasteners
    for (let y = 84; y < 326; y += 84) {
      ctx.fillStyle = 'rgba(8, 12, 20, 0.55)';
      ctx.fillRect(0, y, 1024, 3);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
      ctx.fillRect(0, y + 3, 1024, 2);
      for (let x = 8; x < 1024; x += 32) {
        ctx.fillStyle = '#64748b';
        ctx.beginPath();
        ctx.arc(x, y - 6, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Signature BPA electric cyan & amber studio architectural trim
    const cyanGrad = ctx.createLinearGradient(0, 326, 0, 344);
    cyanGrad.addColorStop(0, '#0ea5e9');
    cyanGrad.addColorStop(1, '#0369a1');
    ctx.fillStyle = cyanGrad;
    ctx.fillRect(0, 326, 1024, 18);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, 344, 1024, 6);
    // Lower dark anthracite concrete masonry dado with realistic stone speckle
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 350, 1024, 162);
    for (let i = 0; i < 900; i++) {
      const sx = (i * 137 + 19) % 1024;
      const sy = 352 + ((i * 73 + 11) % 158);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(148, 163, 184, 0.08)' : 'rgba(2, 6, 23, 0.25)';
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    for (let y = 368; y < 512; y += 36) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(1024, y);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.repeat.set(3, 1);
    return configureColorTexture(tex, maxAnisotropy) as THREE.CanvasTexture;
  }

  private createBpaStudioBannerTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#050811';
    ctx.fillRect(0, 0, 1024, 256);

    const grad = ctx.createLinearGradient(0, 0, 1024, 0);
    grad.addColorStop(0, '#0284c7');
    grad.addColorStop(0.28, '#0f172a');
    grad.addColorStop(0.72, '#0f172a');
    grad.addColorStop(1, '#b45309');
    ctx.fillStyle = grad;
    ctx.fillRect(6, 6, 1012, 244);

    // Acoustic waveform bars emblem on left
    const barHeights = [46, 84, 128, 164, 112, 150, 92, 54];
    barHeights.forEach((bh, i) => {
      ctx.fillStyle = i % 2 === 0 ? '#38bdf8' : '#fbbf24';
      ctx.fillRect(42 + i * 20, 128 - bh / 2, 12, bh);
    });

    ctx.fillStyle = '#ffffff';
    drawFittedCanvasText(ctx, 'STUDIO SOUND BPA', 228, 80, 756, 66, 'italic 900', 'sans-serif', 'left', 'middle');
    ctx.fillStyle = '#38bdf8';
    drawFittedCanvasText(ctx, 'BANGTO PRO AUDIO · INDOOR CHECK SOUND & LIVE STAGE', 230, 146, 754, 30, 'bold', 'sans-serif', 'left', 'middle');
    ctx.fillStyle = '#fbbf24';
    drawFittedCanvasText(ctx, 'ACOUSTIC HALL · MACKIE 32.8 · LINE ARRAY & HOREG SYSTEM', 232, 198, 750, 21, 'bold', 'monospace', 'left', 'middle');

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 1016, 248);
    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy) as THREE.CanvasTexture;
  }

  private createStudioAcousticPanelTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    // Felt charcoal acoustic backing
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 512, 512);

    // Left half: Warm vertical Oak QRD acoustic wood slats with natural grain lines over dark felt
    for (let x = 14; x < 246; x += 22) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.fillRect(x + 12, 16, 4, 480);
      const slatGrad = ctx.createLinearGradient(x, 0, x + 13, 0);
      slatGrad.addColorStop(0, '#78350f');
      slatGrad.addColorStop(0.45, '#d97706');
      slatGrad.addColorStop(1, '#5c280a');
      ctx.fillStyle = slatGrad;
      ctx.fillRect(x, 16, 13, 480);
      ctx.fillStyle = 'rgba(255, 232, 195, 0.14)';
      ctx.fillRect(x + 4, 16, 2, 480);
    }

    // Right half: Studio perforated ribbed charcoal acoustic foam modules
    ctx.fillStyle = '#1b2331';
    ctx.fillRect(262, 16, 234, 480);
    for (let y = 26; y < 486; y += 26) {
      const wedgeGrad = ctx.createLinearGradient(0, y, 0, y + 22);
      wedgeGrad.addColorStop(0, '#475569');
      wedgeGrad.addColorStop(0.45, '#1e293b');
      wedgeGrad.addColorStop(1, '#0b111d');
      ctx.fillStyle = wedgeGrad;
      ctx.fillRect(272, y, 214, 22);
    }

    // Brushed aluminum divider frame
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 504, 504);

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 1);
    return configureColorTexture(tex, maxAnisotropy) as THREE.CanvasTexture;
  }

  private createStudioFloorTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    // Satin dark metallic-flake epoxy studio floor concrete with subtle trowel mottling & joint chamfers
    ctx.fillStyle = '#232833';
    ctx.fillRect(0, 0, 512, 512);

    let seed = 42819;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 64; i++) {
      const px = rand() * 512;
      const py = rand() * 512;
      const pr = 20 + rand() * 54;
      const g = ctx.createRadialGradient(px, py, 2, px, py, pr);
      g.addColorStop(0, rand() > 0.5 ? 'rgba(56, 70, 92, 0.24)' : 'rgba(13, 19, 32, 0.28)');
      g.addColorStop(1, 'rgba(36, 41, 51, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }
    // Fine metallic quartz epoxy aggregate flecks
    for (let f = 0; f < 1400; f++) {
      const fx = rand() * 512;
      const fy = rand() * 512;
      ctx.fillStyle =
        f % 5 === 0
          ? 'rgba(186, 230, 253, 0.14)'
          : f % 2 === 0
            ? 'rgba(148, 163, 184, 0.12)'
            : 'rgba(9, 13, 22, 0.24)';
      ctx.fillRect(fx, fy, 1.4, 1.4);
    }

    // Clean 128px square chamfered expansion joint grid
    ctx.strokeStyle = 'rgba(9, 13, 22, 0.78)';
    ctx.lineWidth = 3;
    for (let g = 0; g <= 512; g += 128) {
      ctx.beginPath();
      ctx.moveTo(g, 0);
      ctx.lineTo(g, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, g);
      ctx.lineTo(512, g);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.1)';
    ctx.lineWidth = 1;
    for (let g = 2; g <= 512; g += 128) {
      ctx.beginPath();
      ctx.moveTo(g, 0);
      ctx.lineTo(g, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, g);
      ctx.lineTo(512, g);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(6, 6);
    return configureColorTexture(tex, maxAnisotropy) as THREE.CanvasTexture;
  }

  private createStudioOnAirTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, 512, 128);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(14, 16, 124, 96);
    ctx.fillStyle = '#ffffff';
    drawFittedCanvasText(ctx, 'ON AIR', 76, 64, 108, 34, '900', 'sans-serif', 'center', 'middle');
    ctx.fillStyle = '#38bdf8';
    drawFittedCanvasText(ctx, 'SOUNDCHECK STUDIO', 322, 46, 330, 30, '900', 'sans-serif', 'center', 'middle');
    ctx.fillStyle = '#fbbf24';
    drawFittedCanvasText(ctx, 'BANGTO PRO AUDIO · BPA V20', 322, 88, 330, 18, 'bold', 'monospace', 'center', 'middle');
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 504, 120);
    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy) as THREE.CanvasTexture;
  }

  private createDmxConsoleScreenTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#070b14';
    ctx.fillRect(0, 0, 512, 256);

    // Top GrandMA3 / DMX header
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, 512, 32);
    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('BPA GRAND-DMX 3 · UNIVERSE 1-4 ACTIVE', 12, 21);
    ctx.fillStyle = '#10b981';
    ctx.fillText('512 CH · SYNC', 392, 21);

    // Fixture Beam Grid
    const beamColors = ['#38bdf8', '#f59e0b', '#e879f9', '#22c55e', '#ef4444', '#60a5fa'];
    for (let i = 0; i < 6; i++) {
      const bx = 14 + i * 81;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(bx, 42, 74, 82);
      ctx.strokeStyle = beamColors[i];
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, 42, 74, 82);

      // Mini beam circle
      ctx.fillStyle = beamColors[i];
      ctx.beginPath();
      ctx.arc(bx + 37, 74, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 10px monospace';
      ctx.fillText(`BEAM 0${i + 1}`, bx + 11, 112);
    }

    // Cue List & Color Picker Strips
    const cues = [
      { label: 'CUE 1: AUTO MUSIK', col: '#0ea5e9' },
      { label: 'CUE 2: PELANGI', col: '#d946ef' },
      { label: 'CUE 3: STROBO', col: '#ef4444' },
      { label: 'CUE 4: WARM CONCERT', col: '#f59e0b' },
    ];
    cues.forEach((cue, idx) => {
      const cx = 14 + (idx % 2) * 246;
      const cy = 136 + Math.floor(idx / 2) * 52;
      ctx.fillStyle = '#111827';
      ctx.fillRect(cx, cy, 236, 42);
      ctx.fillStyle = cue.col;
      ctx.fillRect(cx, cy, 8, 42);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 13px monospace';
      ctx.fillText(cue.label, cx + 18, cy + 26);
    });

    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy) as THREE.CanvasTexture;
  }

  private createVideoSwitcherScreenTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#050811';
    ctx.fillRect(0, 0, 512, 256);

    const panels = [
      { x: 8, y: 8, w: 244, h: 116, title: 'PGM · ON AIR', border: '#ef4444', bg: '#1e1b4b', sub: 'STAGE WIDE + LED' },
      { x: 260, y: 8, w: 244, h: 116, title: 'PVW · PREVIEW', border: '#10b981', bg: '#0f2922', sub: 'CAM 2 GIMBAL' },
      { x: 8, y: 132, w: 160, h: 116, title: 'CAM 1 TRIPOD', border: '#38bdf8', bg: '#0c1e35', sub: '1080p60 SDI' },
      { x: 176, y: 132, w: 160, h: 116, title: 'CAM 2 GIMBAL', border: '#38bdf8', bg: '#172033', sub: 'WIRELESS HD' },
      { x: 344, y: 132, w: 160, h: 116, title: 'LED VIDEO IN', border: '#f59e0b', bg: '#231607', sub: '9m × 3m WALL' },
    ];
    panels.forEach((p) => {
      ctx.fillStyle = p.bg;
      ctx.fillRect(p.x, p.y, p.w, p.h);
      // Simulated stage horizon & beams inside camera feed
      ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
      ctx.fillRect(p.x + p.w * 0.2, p.y + p.h * 0.28, p.w * 0.6, p.h * 0.28);
      ctx.fillStyle = 'rgba(251, 191, 36, 0.35)';
      ctx.fillRect(p.x + p.w * 0.12, p.y + p.h * 0.62, p.w * 0.76, 8);

      ctx.strokeStyle = p.border;
      ctx.lineWidth = 3;
      ctx.strokeRect(p.x + 1.5, p.y + 1.5, p.w - 3, p.h - 3);

      ctx.fillStyle = 'rgba(2, 6, 23, 0.85)';
      ctx.fillRect(p.x + 4, p.y + p.h - 24, p.w - 8, 20);
      ctx.fillStyle = p.border;
      ctx.font = 'bold 11px monospace';
      ctx.fillText(p.title, p.x + 8, p.y + p.h - 10);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = 'bold 10px monospace';
      ctx.fillText(p.sub, p.x + 8, p.y + 18);
    });

    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy) as THREE.CanvasTexture;
  }

  private createStudioSwitchboardTex(maxAnisotropy: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#181c24';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 496, 496);

    // Header
    ctx.fillStyle = '#090d16';
    ctx.fillRect(20, 20, 472, 74);
    ctx.fillStyle = '#fbbf24';
    ctx.font = '900 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PANEL SAKLAR STUDIO BPA', 256, 52);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 15px monospace';
    ctx.fillText('LAMPU · ON AIR · VIDEOTRON · DMX · HAZE', 256, 80);

    // 5 Switch Rows Labels
    const rows = [
      '1. LAMPU KERJA STUDIO',
      '2. LAMPU SIGN ON-AIR',
      '3. POWER VIDEOTRON 9×3M',
      '4. POWER CONSOLE DMX',
      '5. MESIN HAZE PANGGUNG',
    ];
    ctx.textAlign = 'left';
    rows.forEach((label, idx) => {
      const y = 122 + idx * 72;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(28, y, 456, 56);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.strokeRect(28, y, 456, 56);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 18px monospace';
      ctx.fillText(label, 46, y + 34);
    });

    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy) as THREE.CanvasTexture;
  }
}