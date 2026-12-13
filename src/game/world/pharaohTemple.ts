import * as THREE from 'three';
import type { WorldMapData } from '../mapData';
import type { ProceduralTexturePack } from '../textures';
import {
  getCachedMapaccGlbAsset,
  instantiateGlbProp,
  onMapaccGlbReady,
  preloadMapaccGlbModel,
} from './pharaohModels';
import type { TrackDisposableFn, WalkablePlatform, WorldCollider } from './types';

export interface PharaohTempleController {
  update: (dt: number, sceneryClock: number, freezeScenery: boolean, playerPos?: THREE.Vector3) => void;
}

interface BrazierVisual {
  x: number;
  y: number;
  z: number;
  flameOuter: THREE.Mesh;
  flameInner: THREE.Mesh;
  phase: number;
  baseScaleY: number;
}

function createTempleMosaicFloorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#a89678';
  ctx.fillRect(0, 0, 512, 512);

  // Outer sandstone border bands
  ctx.fillStyle = '#8b795e';
  ctx.fillRect(0, 0, 48, 512);
  ctx.fillRect(464, 0, 48, 512);

  ctx.strokeStyle = '#4e4131';
  ctx.lineWidth = 4;
  ctx.strokeRect(48, 0, 416, 512);

  // Checkered diamond/square mosaic center runner
  const cols = 8;
  const rows = 8;
  const innerX = 56;
  const innerW = 400;
  const cellW = innerW / cols;
  const cellH = 512 / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = innerX + c * cellW;
      const y = r * cellH;
      const isDark = (r + c) % 2 === 0;
      ctx.fillStyle = isDark ? '#786851' : '#c6b494';
      ctx.fillRect(x + 1.5, y + 1.5, cellW - 3, cellH - 3);
      ctx.strokeStyle = 'rgba(42, 34, 24, 0.55)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1.5, y + 1.5, cellW - 3, cellH - 3);
    }
  }

  // Central ornamental sandstone medallions
  for (const cy of [128, 384]) {
    ctx.save();
    ctx.translate(256, cy);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#9b8361';
    ctx.fillRect(-38, -38, 76, 76);
    ctx.strokeStyle = '#3f3324';
    ctx.lineWidth = 4;
    ctx.strokeRect(-38, -38, 76, 76);
    ctx.fillStyle = '#d6c3a1';
    ctx.fillRect(-20, -20, 40, 40);
    ctx.restore();
  }

  // Subtle stone grain speckle
  let seed = 7331;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 1800; i++) {
    const px = rand() * 512;
    const py = rand() * 512;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,244,220,0.08)' : 'rgba(35,28,20,0.1)';
    ctx.fillRect(px, py, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 9);
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function createTapestryTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#6f553b';
  ctx.fillRect(0, 0, 256, 512);

  // Gold side trim
  ctx.fillStyle = '#b48a46';
  ctx.fillRect(14, 14, 228, 484);
  ctx.fillStyle = '#5c4630';
  ctx.fillRect(28, 28, 200, 456);

  // Inner geometric lotus/sun motif
  ctx.strokeStyle = '#d6b26a';
  ctx.lineWidth = 4;
  ctx.strokeRect(42, 46, 172, 412);

  ctx.fillStyle = '#d6b26a';
  ctx.beginPath();
  ctx.arc(128, 170, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5c4630';
  ctx.beginPath();
  ctx.arc(128, 170, 28, 0, Math.PI * 2);
  ctx.fill();

  for (let y = 255; y <= 415; y += 38) {
    ctx.fillStyle = '#b99352';
    ctx.fillRect(64, y, 128, 12);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function buildPharaohTemple(
  scene: THREE.Scene,
  textures: ProceduralTexturePack,
  mapData: WorldMapData,
  colliders: WorldCollider[],
  platforms: WalkablePlatform[],
  track: TrackDisposableFn,
): PharaohTempleController {
  if (mapData.biome !== 'pharaoh_temple') {
    return {
      update: () => {},
    };
  }

  const root = new THREE.Group();
  root.name = 'PharaohTempleHall';
  scene.add(root);

  const registerWallColliders = (
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    radius = 1.1,
    step = 1.75,
  ) => {
    const dist = Math.hypot(x2 - x1, z2 - z1);
    const count = Math.max(1, Math.ceil(dist / step));
    for (let i = 0; i <= count; i++) {
      const f = i / count;
      colliders.push({
        x: x1 + (x2 - x1) * f,
        z: z1 + (z2 - z1) * f,
        radius,
      });
    }
  };

  // --- Shared PBR Sandstone, Wood, Brass & Flame Materials ---
  const floorTex = track(textures.castleStoneColor.clone());
  floorTex.wrapS = THREE.RepeatWrapping;
  floorTex.wrapT = THREE.RepeatWrapping;
  floorTex.repeat.set(14, 20);
  floorTex.needsUpdate = true;

  const floorBumpTex = track(textures.castleStoneBump.clone());
  floorBumpTex.wrapS = THREE.RepeatWrapping;
  floorBumpTex.wrapT = THREE.RepeatWrapping;
  floorBumpTex.repeat.set(14, 20);
  floorBumpTex.needsUpdate = true;

  const wallTex = track(textures.castleStoneColor.clone());
  wallTex.wrapS = THREE.RepeatWrapping;
  wallTex.wrapT = THREE.RepeatWrapping;
  wallTex.repeat.set(4, 2);
  wallTex.needsUpdate = true;

  const floorStoneMat = track(
    new THREE.MeshStandardMaterial({
      map: floorTex,
      bumpMap: floorBumpTex,
      bumpScale: 0.22,
      color: 0xb7a688,
      roughness: 0.86,
      metalness: 0.04,
    }),
  );

  const mosaicRunnerTex = track(createTempleMosaicFloorTexture());
  const mosaicRunnerMat = track(
    new THREE.MeshStandardMaterial({
      map: mosaicRunnerTex,
      bumpMap: textures.castleStoneBump,
      bumpScale: 0.16,
      color: 0xd5c5a7,
      roughness: 0.82,
      metalness: 0.05,
    }),
  );

  const wallStoneMat = track(
    new THREE.MeshStandardMaterial({
      map: wallTex,
      bumpMap: textures.castleStoneBump,
      bumpScale: 0.28,
      color: 0xc5b496,
      roughness: 0.85,
      metalness: 0.05,
    }),
  );

  const trimStoneMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.castleStoneColor,
      bumpMap: textures.castleStoneBump,
      bumpScale: 0.24,
      color: 0x9e8c6e,
      roughness: 0.82,
      metalness: 0.06,
    }),
  );

  const statueStoneMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.stoneRockColor,
      bumpMap: textures.stoneRockBump,
      bumpScale: 0.26,
      color: 0xbda987,
      roughness: 0.78,
      metalness: 0.08,
    }),
  );

  const darkWoodMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.barkColor,
      bumpMap: textures.barkBump,
      bumpScale: 0.24,
      color: 0x6b4a30,
      roughness: 0.82,
      metalness: 0.05,
    }),
  );

  const terracottaMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x9b5a3a,
      roughness: 0.78,
      metalness: 0.04,
    }),
  );

  const bronzeIronMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3b3026,
      roughness: 0.45,
      metalness: 0.76,
    }),
  );

  const goldMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xdcb45a,
      emissive: 0x6b4810,
      emissiveIntensity: 0.28,
      roughness: 0.28,
      metalness: 0.84,
    }),
  );

  const parchmentMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe6d6b5,
      roughness: 0.88,
    }),
  );

  const tapestryTex = track(createTapestryTexture());
  const tapestryMat = track(
    new THREE.MeshStandardMaterial({
      map: tapestryTex,
      roughness: 0.9,
      side: THREE.DoubleSide,
    }),
  );

  const flameOuterMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffb347,
      emissive: 0xf97316,
      emissiveIntensity: 2.3,
      roughness: 0.2,
    }),
  );

  const flameInnerMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xfef3c7,
    }),
  );

  const blindWindowMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x16120e,
      roughness: 0.95,
    }),
  );

  // --- 1. Temple Stone Floors & Central Mosaic Nave Runner ---
  const mainFloor = new THREE.Mesh(track(new THREE.BoxGeometry(53.0, 0.4, 82.0)), floorStoneMat);
  mainFloor.position.set(0, -0.18, 1.5);
  mainFloor.receiveShadow = true;
  root.add(mainFloor);

  for (const side of [-1, 1]) {
    const wingFloor = new THREE.Mesh(track(new THREE.BoxGeometry(10.0, 0.4, 54.0)), floorStoneMat);
    wingFloor.position.set(side * 31.0, -0.18, 5.0);
    wingFloor.receiveShadow = true;
    root.add(wingFloor);
  }

  const naveRunner = new THREE.Mesh(track(new THREE.PlaneGeometry(5.6, 63.0)), mosaicRunnerMat);
  naveRunner.rotation.x = -Math.PI / 2;
  naveRunner.position.set(0, 0.032, 5.5);
  naveRunner.receiveShadow = true;
  root.add(naveRunner);

  // Cross-aisle mosaic strip in front of sanctuary steps
  const crossRunner = new THREE.Mesh(track(new THREE.PlaneGeometry(36.0, 3.6)), mosaicRunnerMat);
  crossRunner.rotation.x = -Math.PI / 2;
  crossRunner.rotation.z = Math.PI / 2;
  crossRunner.position.set(0, 0.031, -24.0);
  crossRunner.receiveShadow = true;
  root.add(crossRunner);

  // --- 2. Outer Perimeter Walls & North Sanctuary Niche ---
  const addWallSegment = (
    cx: number,
    cz: number,
    w: number,
    h: number,
    d: number,
    addColliders = true,
  ) => {
    const wall = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), wallStoneMat);
    wall.position.set(cx, h * 0.5, cz);
    wall.castShadow = true;
    wall.receiveShadow = true;
    root.add(wall);

    const coping = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.35, 0.42, d + 0.35)), trimStoneMat);
    coping.position.set(cx, h + 0.21, cz);
    coping.castShadow = true;
    coping.receiveShadow = true;
    root.add(coping);

    const plinth = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.24, 0.55, d + 0.24)), trimStoneMat);
    plinth.position.set(cx, 0.275, cz);
    plinth.receiveShadow = true;
    root.add(plinth);

    if (addColliders) {
      if (w >= d) {
        registerWallColliders(cx - w * 0.5 + 0.5, cz, cx + w * 0.5 - 0.5, cz, Math.max(0.95, d * 0.55));
      } else {
        registerWallColliders(cx, cz - d * 0.5 + 0.5, cx, cz + d * 0.5 - 0.5, Math.max(0.95, w * 0.55));
      }
    }
  };

  // North walls flanking central Sanctuary Niche
  addWallSegment(-17.0, -38.8, 19.0, 8.4, 1.5);
  addWallSegment(17.0, -38.8, 19.0, 8.4, 1.5);
  // Sanctuary Back Niche (stepped slightly north at z = -40.2)
  addWallSegment(0, -40.2, 16.5, 9.8, 1.5);
  addWallSegment(-7.8, -39.5, 1.4, 9.8, 2.2);
  addWallSegment(7.8, -39.5, 1.4, 9.8, 2.2);

  // Decorative arched blind windows along upper North wall
  for (const wx of [-19.5, -12.5, 12.5, 19.5]) {
    const winBacking = new THREE.Mesh(track(new THREE.BoxGeometry(2.1, 2.5, 0.22)), blindWindowMat);
    winBacking.position.set(wx, 5.4, -38.0);
    const winArch = new THREE.Mesh(
      track(new THREE.CylinderGeometry(1.05, 1.05, 0.24, 12, 1, false, 0, Math.PI)),
      blindWindowMat,
    );
    winArch.rotation.z = Math.PI / 2;
    winArch.rotation.y = Math.PI / 2;
    winArch.position.set(wx, 6.65, -38.0);
    const winFrame = new THREE.Mesh(track(new THREE.BoxGeometry(2.45, 0.24, 0.35)), trimStoneMat);
    winFrame.position.set(wx, 4.1, -37.98);
    root.add(winBacking, winArch, winFrame);
  }

  // South Rear Wall enclosing Return Portal Alcove
  addWallSegment(-15.5, 42.3, 22.0, 7.6, 1.5);
  addWallSegment(15.5, 42.3, 22.0, 7.6, 1.5);
  addWallSegment(0, 42.8, 10.4, 8.4, 1.5);

  // Outer North-Side & South-Side perimeter segments at x = ±26.5
  for (const side of [-1, 1]) {
    addWallSegment(side * 26.5, -30.5, 1.5, 8.2, 17.0);
    addWallSegment(side * 26.5, 37.3, 1.5, 7.8, 10.6);

    // Side Wing Outer Enclosures (x = ±35.5, z = -22..+32)
    addWallSegment(side * 35.5, 5.0, 1.5, 7.8, 54.0);
    addWallSegment(side * 31.0, -22.0, 9.6, 7.8, 1.5);
    addWallSegment(side * 31.0, 32.0, 9.6, 7.8, 1.5);

    // Arched dividing wall inside each wing at z = 5.0 (leaving wide open central archway)
    addWallSegment(side * 27.8, 5.0, 2.4, 7.8, 1.3);
    addWallSegment(side * 34.2, 5.0, 2.4, 7.8, 1.3);
    const wingLintel = new THREE.Mesh(track(new THREE.BoxGeometry(4.4, 2.2, 1.3)), wallStoneMat);
    wingLintel.position.set(side * 31.0, 6.7, 5.0);
    wingLintel.castShadow = true;
    root.add(wingLintel);

    // Connecting arched entrance walls between main hall and wing rooms at x = ±26.5
    addWallSegment(side * 26.5, -18.5, 1.4, 8.0, 6.5);
    addWallSegment(side * 26.5, 2.0, 1.4, 8.0, 14.0);
    addWallSegment(side * 26.5, 27.5, 1.4, 8.0, 9.0);
    for (const archZ of [-10.0, 16.0]) {
      const topSpan = new THREE.Mesh(track(new THREE.BoxGeometry(1.4, 2.3, 11.2)), wallStoneMat);
      topSpan.position.set(side * 26.5, 6.85, archZ);
      topSpan.castShadow = true;
      root.add(topSpan);
    }
  }

  // --- 3. Two-Tier Cloister Gallery Arcades (West x = -20.8 & East x = +20.8) ---
  const archSpanGeo = track(new THREE.BoxGeometry(1.25, 1.15, 7.2));
  const balustradePostGeo = track(new THREE.BoxGeometry(0.24, 0.95, 0.24));
  const pierGeo = track(new THREE.BoxGeometry(1.5, 8.2, 2.1));

  for (const side of [-1, 1]) {
    const gx = side * 20.8;
    const pierZs = [-30, -20, -10, 0, 10, 20, 30];
    for (let i = 0; i < pierZs.length; i++) {
      const pz = pierZs[i];
      const pier = new THREE.Mesh(pierGeo, wallStoneMat);
      pier.position.set(gx, 4.1, pz);
      pier.castShadow = true;
      pier.receiveShadow = true;
      root.add(pier);

      const cap = new THREE.Mesh(track(new THREE.BoxGeometry(1.8, 0.42, 2.4)), trimStoneMat);
      cap.position.set(gx, 8.3, pz);
      root.add(cap);
      colliders.push({ x: gx, z: pz, radius: 1.1 });

      // Upper mezzanine gallery span & balustrade between piers
      if (i < pierZs.length - 1) {
        const midZ = (pz + pierZs[i + 1]) * 0.5;
        const mezzanineDeck = new THREE.Mesh(
          track(new THREE.BoxGeometry(5.6, 0.45, 9.8)),
          trimStoneMat,
        );
        mezzanineDeck.position.set(side * 23.4, 4.35, midZ);
        mezzanineDeck.castShadow = true;
        mezzanineDeck.receiveShadow = true;
        root.add(mezzanineDeck);

        const topBeam = new THREE.Mesh(archSpanGeo, wallStoneMat);
        topBeam.position.set(gx, 7.7, midZ);
        topBeam.castShadow = true;
        root.add(topBeam);

        const railTop = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.18, 7.9)), trimStoneMat);
        railTop.position.set(gx, 5.48, midZ);
        root.add(railTop);

        for (let b = -3; b <= 3; b++) {
          const bal = new THREE.Mesh(balustradePostGeo, trimStoneMat);
          bal.position.set(gx, 4.98, midZ + b * 1.05);
          root.add(bal);
        }
      }
    }
  }

  // --- 4. Double Colonnade of Tall Carved Sandstone Pillars & Overhead Stone Arches ---
  const pillarBaseGeo = track(new THREE.BoxGeometry(1.75, 0.58, 1.75));
  const pillarShaftGeo = track(new THREE.BoxGeometry(1.22, 6.8, 1.22));
  const pillarFriezeGeo = track(new THREE.BoxGeometry(1.36, 0.64, 1.36));
  const pillarCapGeo = track(new THREE.BoxGeometry(1.85, 0.52, 1.85));

  const colonnadeXs = [-14.0, -7.2, 7.2, 14.0];
  const colonnadeZs = [-20, -10, 0, 10, 20, 30];

  for (const px of colonnadeXs) {
    for (const pz of colonnadeZs) {
      const pBase = new THREE.Mesh(pillarBaseGeo, trimStoneMat);
      pBase.position.set(px, 0.29, pz);
      pBase.receiveShadow = true;
      pBase.castShadow = true;

      const pShaft = new THREE.Mesh(pillarShaftGeo, wallStoneMat);
      pShaft.position.set(px, 3.95, pz);
      pShaft.castShadow = true;
      pShaft.receiveShadow = true;

      const pFrieze = new THREE.Mesh(pillarFriezeGeo, trimStoneMat);
      pFrieze.position.set(px, 6.8, pz);

      const pCap = new THREE.Mesh(pillarCapGeo, trimStoneMat);
      pCap.position.set(px, 7.62, pz);
      pCap.castShadow = true;

      root.add(pBase, pShaft, pFrieze, pCap);
      colliders.push({ x: px, z: pz, radius: 1.02 });
    }
  }

  // Overhead cross-arches spanning between inner & outer colonnade rows (exactly like reference image)
  const archCrossBeamGeo = track(new THREE.BoxGeometry(6.8, 0.88, 1.25));
  const archCornerBracketGeo = track(new THREE.BoxGeometry(1.4, 1.4, 1.15));
  for (const pz of colonnadeZs) {
    for (const side of [-1, 1]) {
      const midX = side * 10.6;
      const beam = new THREE.Mesh(archCrossBeamGeo, wallStoneMat);
      beam.position.set(midX, 8.18, pz);
      beam.castShadow = true;
      root.add(beam);

      for (const bSide of [-1, 1]) {
        const corbel = new THREE.Mesh(archCornerBracketGeo, trimStoneMat);
        corbel.position.set(midX + bSide * 2.55, 7.38, pz);
        corbel.rotation.z = bSide * 0.48;
        root.add(corbel);
      }
    }
  }

  // Longitudinal upper architrave beams along inner & outer colonnades
  for (const px of colonnadeXs) {
    const longBeam = new THREE.Mesh(track(new THREE.BoxGeometry(1.12, 0.72, 51.4)), trimStoneMat);
    longBeam.position.set(px, 8.24, 5.0);
    longBeam.castShadow = true;
    root.add(longBeam);
  }

  // --- 5. Nave Wooden Benches/Pews, Scribe Tables & Standing Candelabra ---
  const seatGeo = track(new THREE.BoxGeometry(2.65, 0.14, 0.62));
  const backGeo = track(new THREE.BoxGeometry(2.65, 0.54, 0.12));
  const legGeo = track(new THREE.BoxGeometry(0.16, 0.56, 0.56));

  const addBench = (bx: number, bz: number, rotY = 0) => {
    const bg = new THREE.Group();
    bg.position.set(bx, 0, bz);
    bg.rotation.y = rotY;
    const seat = new THREE.Mesh(seatGeo, darkWoodMat);
    seat.position.set(0, 0.52, 0);
    seat.castShadow = true;
    seat.receiveShadow = true;
    const back = new THREE.Mesh(backGeo, darkWoodMat);
    back.position.set(0, 0.84, 0.24);
    back.castShadow = true;
    for (const sx of [-1.18, 1.18]) {
      const leg = new THREE.Mesh(legGeo, darkWoodMat);
      leg.position.set(sx, 0.28, 0);
      leg.castShadow = true;
      bg.add(leg);
    }
    bg.add(seat, back);
    root.add(bg);
    colliders.push({ x: bx - 0.55, z: bz, radius: 0.55 });
    colliders.push({ x: bx + 0.55, z: bz, radius: 0.55 });
  };

  for (const side of [-1, 1]) {
    for (const bz of [-18.0, -14.2, -10.4, -6.6, 8.0, 11.8, 15.6, 19.4]) {
      addBench(side * 4.55, bz, 0);
    }
  }

  const addScribeTable = (tx: number, tz: number, rotY = 0) => {
    const tg = new THREE.Group();
    tg.position.set(tx, 0, tz);
    tg.rotation.y = rotY;
    const top = new THREE.Mesh(track(new THREE.BoxGeometry(2.2, 0.14, 1.1)), darkWoodMat);
    top.position.y = 0.86;
    top.castShadow = true;
    top.receiveShadow = true;
    tg.add(top);
    for (const lx of [-0.9, 0.9]) {
      for (const lz of [-0.4, 0.4]) {
        const leg = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.82, 0.14)), darkWoodMat);
        leg.position.set(lx, 0.41, lz);
        leg.castShadow = true;
        tg.add(leg);
      }
    }
    const scroll = new THREE.Mesh(track(new THREE.BoxGeometry(0.68, 0.04, 0.48)), parchmentMat);
    scroll.position.set(-0.25, 0.95, 0.05);
    scroll.rotation.y = 0.18;
    const candleBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.12, 0.16, 0.08, 8)), goldMat);
    candleBase.position.set(0.55, 0.97, -0.1);
    const candleStick = new THREE.Mesh(track(new THREE.CylinderGeometry(0.04, 0.05, 0.24, 6)), parchmentMat);
    candleStick.position.set(0.55, 1.12, -0.1);
    const candleTip = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.06, 0)), flameInnerMat);
    candleTip.position.set(0.55, 1.29, -0.1);
    tg.add(scroll, candleBase, candleStick, candleTip);
    root.add(tg);
    colliders.push({ x: tx, z: tz, radius: 0.95 });
  };

  for (const side of [-1, 1]) {
    addScribeTable(side * 4.65, -21.8, 0);
    addScribeTable(side * 4.65, 4.0, 0);
    addScribeTable(side * 30.8, -14.0, side * Math.PI * 0.5);
    addScribeTable(side * 30.8, 12.5, side * Math.PI * 0.5);
  }

  // --- 6. North Sanctuary Raised Dais, Stairs, Altar, Banners & Monumental Seated Pharaoh Statue ---
  // Walkable 2-Step Sandstone Stairs
  const stair1 = new THREE.Mesh(track(new THREE.BoxGeometry(8.6, 0.36, 1.25)), trimStoneMat);
  stair1.position.set(0, 0.14, -26.8);
  stair1.receiveShadow = true;
  root.add(stair1);
  platforms.push({
    kind: 'box',
    x: 0,
    z: -26.8,
    halfW: 4.3,
    halfD: 0.68,
    cosYaw: 1,
    sinYaw: 0,
    topY: 0.32,
  });

  const stair2 = new THREE.Mesh(track(new THREE.BoxGeometry(7.8, 0.62, 1.25)), trimStoneMat);
  stair2.position.set(0, 0.25, -28.0);
  stair2.receiveShadow = true;
  root.add(stair2);
  platforms.push({
    kind: 'box',
    x: 0,
    z: -28.0,
    halfW: 3.9,
    halfD: 0.68,
    cosYaw: 1,
    sinYaw: 0,
    topY: 0.56,
  });

  // Main Sanctuary Dais Platform (topY = 0.68)
  const daisFloor = new THREE.Mesh(track(new THREE.BoxGeometry(15.2, 0.72, 10.6)), wallStoneMat);
  daisFloor.position.set(0, 0.32, -33.7);
  daisFloor.receiveShadow = true;
  root.add(daisFloor);
  platforms.push({
    kind: 'box',
    x: 0,
    z: -33.7,
    halfW: 7.55,
    halfD: 5.3,
    cosYaw: 1,
    sinYaw: 0,
    topY: 0.68,
  });

  // Low stone sanctuary flank curbs / side rails (x = ±6.4, z = -28.8..-38.4)
  for (const side of [-1, 1]) {
    const sideCurb = new THREE.Mesh(track(new THREE.BoxGeometry(0.55, 0.65, 9.6)), trimStoneMat);
    sideCurb.position.set(side * 7.2, 0.98, -33.6);
    root.add(sideCurb);
    registerWallColliders(side * 7.2, -29.0, side * 7.2, -38.4, 0.7, 1.5);
  }

  // Central Sanctuary Stone Altar Table (z = -31.5)
  const altarGroup = new THREE.Group();
  altarGroup.position.set(0, 0.68, -31.5);
  const altarBase = new THREE.Mesh(track(new THREE.BoxGeometry(3.2, 0.26, 1.65)), trimStoneMat);
  altarBase.position.y = 0.13;
  const altarBody = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 0.85, 1.25)), wallStoneMat);
  altarBody.position.y = 0.68;
  altarBody.castShadow = true;
  const altarTop = new THREE.Mesh(track(new THREE.BoxGeometry(3.35, 0.22, 1.75)), trimStoneMat);
  altarTop.position.y = 1.2;
  altarTop.castShadow = true;
  const altarCloth = new THREE.Mesh(track(new THREE.BoxGeometry(1.15, 0.92, 1.82)), tapestryMat);
  altarCloth.position.y = 0.82;
  const chalice = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.1, 0.34, 10)), goldMat);
  chalice.position.set(0, 1.48, 0);
  const altarScroll = new THREE.Mesh(track(new THREE.BoxGeometry(0.6, 0.04, 0.42)), parchmentMat);
  altarScroll.position.set(-0.75, 1.33, 0.1);
  for (const cx of [0.9, -1.1]) {
    const stick = new THREE.Mesh(track(new THREE.CylinderGeometry(0.05, 0.08, 0.32, 6)), goldMat);
    stick.position.set(cx, 1.47, -0.2);
    const tip = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.07, 0)), flameInnerMat);
    tip.position.set(cx, 1.68, -0.2);
    altarGroup.add(stick, tip);
  }
  altarGroup.add(altarBase, altarBody, altarTop, altarCloth, chalice, altarScroll);
  root.add(altarGroup);
  colliders.push({ x: -0.9, z: -31.5, radius: 1.0 });
  colliders.push({ x: 0.9, z: -31.5, radius: 1.0 });

  // Twin Hanging Tapestry Banners inside North Sanctuary Niche
  for (const side of [-1, 1]) {
    const bannerRod = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.08, 2.3, 8)), bronzeIronMat);
    bannerRod.rotation.z = Math.PI / 2;
    bannerRod.position.set(side * 5.1, 6.2, -38.9);
    const banner = new THREE.Mesh(track(new THREE.PlaneGeometry(1.85, 3.8)), tapestryMat);
    banner.position.set(side * 5.1, 4.3, -38.9);
    root.add(bannerRod, banner);
  }

  // Monumental Seated Pharaoh Statue on Stepped Sanctuary Throne Plinth (z = -36.5)
  const statueGroup = new THREE.Group();
  statueGroup.position.set(0, 0.68, -36.6);

  const statuePlinth1 = new THREE.Mesh(track(new THREE.BoxGeometry(3.8, 0.65, 2.9)), trimStoneMat);
  statuePlinth1.position.y = 0.325;
  statuePlinth1.castShadow = true;
  statuePlinth1.receiveShadow = true;
  const statuePlinth2 = new THREE.Mesh(track(new THREE.BoxGeometry(3.1, 0.72, 2.35)), statueStoneMat);
  statuePlinth2.position.y = 1.01;
  statuePlinth2.castShadow = true;
  const throneSeat = new THREE.Mesh(track(new THREE.BoxGeometry(2.35, 1.45, 1.85)), trimStoneMat);
  throneSeat.position.set(0, 2.08, -0.15);
  throneSeat.castShadow = true;
  const throneBack = new THREE.Mesh(track(new THREE.BoxGeometry(2.45, 3.85, 0.55)), trimStoneMat);
  throneBack.position.set(0, 3.45, -0.9);
  throneBack.castShadow = true;

  // Seated Legs, Knees & Torso
  for (const side of [-1, 1]) {
    const thigh = new THREE.Mesh(track(new THREE.BoxGeometry(0.68, 0.68, 1.35)), statueStoneMat);
    thigh.position.set(side * 0.5, 2.65, 0.38);
    thigh.castShadow = true;
    const shin = new THREE.Mesh(track(new THREE.BoxGeometry(0.58, 1.25, 0.58)), statueStoneMat);
    shin.position.set(side * 0.5, 2.0, 0.85);
    shin.castShadow = true;
    const foot = new THREE.Mesh(track(new THREE.BoxGeometry(0.62, 0.3, 0.85)), statueStoneMat);
    foot.position.set(side * 0.5, 1.5, 0.98);
    const armUpper = new THREE.Mesh(track(new THREE.BoxGeometry(0.52, 1.18, 0.52)), statueStoneMat);
    armUpper.position.set(side * 1.05, 3.85, 0.05);
    armUpper.rotation.z = side * 0.14;
    armUpper.castShadow = true;
    const forearm = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.44, 1.05)), statueStoneMat);
    forearm.position.set(side * 0.65, 3.3, 0.55);
    forearm.rotation.y = side * 0.55;
    forearm.castShadow = true;
    statueGroup.add(thigh, shin, foot, armUpper, forearm);
  }
  const torso = new THREE.Mesh(track(new THREE.CylinderGeometry(0.95, 0.78, 1.85, 8)), statueStoneMat);
  torso.scale.set(1.18, 1.0, 0.76);
  torso.position.set(0, 3.82, -0.1);
  torso.castShadow = true;
  const collar = new THREE.Mesh(track(new THREE.TorusGeometry(0.75, 0.16, 8, 16)), goldMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 4.56, 0.05);

  // Carved Head, Royal Nemes Headdress & Solar Crown
  const head = new THREE.Mesh(track(new THREE.SphereGeometry(0.62, 14, 12)), statueStoneMat);
  head.scale.set(0.9, 1.12, 0.95);
  head.position.set(0, 5.25, 0.06);
  head.castShadow = true;
  const nemesHood = new THREE.Mesh(track(new THREE.ConeGeometry(1.18, 1.48, 6)), statueStoneMat);
  nemesHood.position.set(0, 5.18, -0.08);
  nemesHood.scale.set(1.05, 1.0, 0.78);
  const crownBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.45, 0.55, 0.45, 10)), goldMat);
  crownBase.position.set(0, 5.88, 0.08);
  const sunDisc = new THREE.Mesh(track(new THREE.SphereGeometry(0.42, 12, 10)), goldMat);
  sunDisc.scale.set(1.0, 1.0, 0.48);
  sunDisc.position.set(0, 6.45, 0.08);
  const beard = new THREE.Mesh(track(new THREE.CylinderGeometry(0.1, 0.14, 0.55, 6)), goldMat);
  beard.position.set(0, 4.68, 0.55);

  statueGroup.add(
    statuePlinth1,
    statuePlinth2,
    throneSeat,
    throneBack,
    torso,
    collar,
    head,
    nemesHood,
    crownBase,
    sunDisc,
    beard,
  );
  root.add(statueGroup);
  colliders.push({ x: 0, z: -36.5, radius: 2.35 });

  // --- 7. Glowing Fire Braziers, Standing Candelabra, Wall Torches, Amphora Jars & Treasure Chests ---
  const braziers: BrazierVisual[] = [];
  const lightSites: Array<{ x: number; y: number; z: number; range: number; baseIntensity: number }> = [
    { x: 0, y: 4.8, z: -31.8, range: 26, baseIntensity: 18 },
  ];

  const addStoneBrazier = (bx: number, by: number, bz: number, scale = 1.0, addCollider = true) => {
    const bg = new THREE.Group();
    bg.position.set(bx, by, bz);
    bg.scale.setScalar(scale);

    const ped = new THREE.Mesh(track(new THREE.CylinderGeometry(0.32, 0.5, 1.15, 8)), trimStoneMat);
    ped.position.y = 0.575;
    ped.castShadow = true;
    const bowl = new THREE.Mesh(track(new THREE.CylinderGeometry(0.56, 0.24, 0.36, 10)), bronzeIronMat);
    bowl.position.y = 1.28;
    bowl.castShadow = true;
    const flameOuter = new THREE.Mesh(track(new THREE.ConeGeometry(0.32, 0.85, 7)), flameOuterMat);
    flameOuter.position.y = 1.82;
    const flameInner = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.18, 0)), flameInnerMat);
    flameInner.scale.set(0.8, 1.5, 0.8);
    flameInner.position.y = 1.72;

    bg.add(ped, bowl, flameOuter, flameInner);
    root.add(bg);

    if (addCollider) {
      colliders.push({ x: bx, z: bz, radius: 0.68 * scale });
    }
    const phase = bx * 0.41 + bz * 0.37;
    braziers.push({
      x: bx,
      y: by + 1.85 * scale,
      z: bz,
      flameOuter,
      flameInner,
      phase,
      baseScaleY: 1.0,
    });
    lightSites.push({
      x: bx,
      y: by + 2.35 * scale,
      z: bz,
      range: 16,
      baseIntensity: 13.5,
    });
  };

  // Sanctuary Dais 4 Corner Braziers
  for (const side of [-1, 1]) {
    addStoneBrazier(side * 5.6, 0.68, -29.2, 1.05);
    addStoneBrazier(side * 5.6, 0.68, -34.2, 1.05);
  }

  // Nave & Colonnade Aisle Fire Braziers
  for (const side of [-1, 1]) {
    for (const bz of [-22, -12, -2, 8, 18, 28]) {
      addStoneBrazier(side * 10.6, 0, bz, 0.96);
    }
    for (const bz of [-16, 4, 24]) {
      addStoneBrazier(side * 17.6, 0, bz, 0.96);
    }
    // Flanking South Return Portal Gateway & Outer South Sanctuary Corners
    addStoneBrazier(side * 4.4, 0, 36.2, 1.02);
    addStoneBrazier(side * 15.8, 0, 36.6, 1.0);
    // Flanking mapacc-v1.glb Relics in North Sanctuary & Side Wing Shrines
    addStoneBrazier(side * 8.4, 0, -35.2, 0.95);
    addStoneBrazier(side * 14.4, 0, -35.2, 0.95);
    addStoneBrazier(side * 29.2, 0, -11.2, 0.95);
    addStoneBrazier(side * 29.2, 0, -4.8, 0.95);
    addStoneBrazier(side * 29.2, 0, 16.4, 0.95);
    addStoneBrazier(side * 29.2, 0, 22.6, 0.95);
  }

  // Standing Iron Candelabra along Nave
  const addCandelabrum = (cx: number, cz: number) => {
    const cg = new THREE.Group();
    cg.position.set(cx, 0, cz);
    const base = new THREE.Mesh(track(new THREE.CylinderGeometry(0.28, 0.42, 0.16, 6)), bronzeIronMat);
    base.position.y = 0.08;
    const stem = new THREE.Mesh(track(new THREE.CylinderGeometry(0.05, 0.09, 1.85, 6)), bronzeIronMat);
    stem.position.y = 1.0;
    const bar = new THREE.Mesh(track(new THREE.BoxGeometry(0.76, 0.06, 0.08)), bronzeIronMat);
    bar.position.y = 1.88;
    cg.add(base, stem, bar);
    for (const ox of [-0.32, 0, 0.32]) {
      const candle = new THREE.Mesh(track(new THREE.CylinderGeometry(0.035, 0.04, 0.24, 6)), parchmentMat);
      candle.position.set(ox, 2.02, 0);
      const flame = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.055, 0)), flameInnerMat);
      flame.position.set(ox, 2.18, 0);
      cg.add(candle, flame);
    }
    root.add(cg);
    colliders.push({ x: cx, z: cz, radius: 0.42 });
  };

  for (const side of [-1, 1]) {
    for (const cz of [-19.5, -7.8, 6.2, 18.2]) {
      addCandelabrum(side * 3.15, cz);
    }
  }

  // Wall Torch Sconces along Cloister Galleries & Wing Chambers
  const torchBracketGeo = track(new THREE.BoxGeometry(0.12, 0.12, 0.45));
  const torchStickGeo = track(new THREE.CylinderGeometry(0.06, 0.04, 0.55, 6));
  const addWallTorch = (tx: number, ty: number, tz: number, dirX: number, dirZ: number) => {
    const tg = new THREE.Group();
    tg.position.set(tx, ty, tz);
    tg.rotation.y = Math.atan2(dirX, dirZ);
    const bracket = new THREE.Mesh(torchBracketGeo, bronzeIronMat);
    bracket.position.set(0, 0, 0.2);
    const stick = new THREE.Mesh(torchStickGeo, darkWoodMat);
    stick.position.set(0, 0.22, 0.38);
    stick.rotation.x = 0.25;
    const flameOuter = new THREE.Mesh(track(new THREE.ConeGeometry(0.16, 0.42, 6)), flameOuterMat);
    flameOuter.position.set(0, 0.62, 0.45);
    const flameInner = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.09, 0)), flameInnerMat);
    flameInner.position.set(0, 0.56, 0.45);
    tg.add(bracket, stick, flameOuter, flameInner);
    root.add(tg);
    braziers.push({
      x: tx + dirX * 0.45,
      y: ty + 0.62,
      z: tz + dirZ * 0.45,
      flameOuter,
      flameInner,
      phase: tx + tz,
      baseScaleY: 1.0,
    });
    lightSites.push({
      x: tx + dirX * 0.75,
      y: ty + 0.75,
      z: tz + dirZ * 0.75,
      range: 22,
      baseIntensity: 18,
    });
  };

  for (const side of [-1, 1]) {
    for (const tz of [-24, -12, 0, 12, 24]) {
      addWallTorch(side * 20.0, 2.8, tz, -side, 0);
      addWallTorch(side * 34.6, 2.8, tz, -side, 0);
    }
    for (const tx of [-15, -10, 10, 15]) {
      addWallTorch(tx, 3.1, -37.9, 0, 1);
      addWallTorch(tx, 3.1, 41.45, 0, -1);
    }
  }

  // Terracotta Amphora Jars & Iron-Banded Wooden Treasure Chests
  const amphoraProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.2, 0.02),
    new THREE.Vector2(0.36, 0.36),
    new THREE.Vector2(0.32, 0.68),
    new THREE.Vector2(0.15, 0.88),
    new THREE.Vector2(0.21, 1.02),
    new THREE.Vector2(0.16, 1.04),
  ];
  const amphoraGeo = track(new THREE.LatheGeometry(amphoraProfile, 12));

  const addAmphoraCluster = (ax: number, az: number, count = 2) => {
    for (let i = 0; i < count; i++) {
      const ox = i === 0 ? 0 : (i % 2 === 0 ? -0.52 : 0.52);
      const oz = i === 0 ? 0 : 0.35;
      const jar = new THREE.Mesh(amphoraGeo, terracottaMat);
      const sc = i === 0 ? 1.05 : 0.82;
      jar.position.set(ax + ox, 0, az + oz);
      jar.scale.setScalar(sc);
      jar.castShadow = true;
      jar.receiveShadow = true;
      root.add(jar);
    }
    colliders.push({ x: ax, z: az, radius: 0.68 });
  };

  const addTreasureChest = (cx: number, cz: number, rotY = 0) => {
    const cg = new THREE.Group();
    cg.position.set(cx, 0, cz);
    cg.rotation.y = rotY;
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(1.45, 0.68, 0.92)), darkWoodMat);
    body.position.y = 0.34;
    body.castShadow = true;
    const lid = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.46, 0.46, 1.45, 10, 1, false, 0, Math.PI)),
      darkWoodMat,
    );
    lid.rotation.z = Math.PI / 2;
    lid.position.y = 0.68;
    lid.castShadow = true;
    for (const bx of [-0.52, 0, 0.52]) {
      const band = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.72, 0.96)), bronzeIronMat);
      band.position.set(bx, 0.36, 0);
      cg.add(band);
    }
    const clasp = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.22, 0.08)), goldMat);
    clasp.position.set(0, 0.66, 0.48);
    cg.add(body, lid, clasp);
    root.add(cg);
    colliders.push({ x: cx, z: cz, radius: 0.85 });
  };

  for (const side of [-1, 1]) {
    addAmphoraCluster(side * 15.6, -20.5, 3);
    addAmphoraCluster(side * 15.6, 10.5, 2);
    addAmphoraCluster(side * 33.4, -18.5, 3);
    addAmphoraCluster(side * 33.4, 27.5, 3);
    addTreasureChest(side * 18.2, -8.5, -side * Math.PI * 0.5);
    addTreasureChest(side * 18.2, 16.5, -side * Math.PI * 0.5);
    addTreasureChest(side * 33.2, -3.5, -side * Math.PI * 0.5);
    addTreasureChest(side * 33.2, 19.5, -side * Math.PI * 0.5);
  }

  // --- 8. Mount Carved Architectural Props & Relics from mapacc-v1.glb ---
  const accPlacements: Array<{
    x: number;
    z: number;
    rotY: number;
    scale: number;
    pedestalW: number;
    pedestalH: number;
    pedestalD: number;
    colliderRadius: number;
  }> = [
    // Flanking the North Sanctuary Niche
    {
      x: -11.4,
      z: -36.0,
      rotY: 0,
      scale: 3.4,
      pedestalW: 5.2,
      pedestalH: 0.45,
      pedestalD: 1.7,
      colliderRadius: 2.0,
    },
    {
      x: 11.4,
      z: -36.0,
      rotY: 0,
      scale: 3.4,
      pedestalW: 5.2,
      pedestalH: 0.45,
      pedestalD: 1.7,
      colliderRadius: 2.0,
    },
    // West & East Side Wing Sanctum Monuments
    {
      x: -31.8,
      z: -8.0,
      rotY: Math.PI * 0.5,
      scale: 2.8,
      pedestalW: 4.4,
      pedestalH: 0.42,
      pedestalD: 1.5,
      colliderRadius: 1.7,
    },
    {
      x: 31.8,
      z: -8.0,
      rotY: -Math.PI * 0.5,
      scale: 2.8,
      pedestalW: 4.4,
      pedestalH: 0.42,
      pedestalD: 1.5,
      colliderRadius: 1.7,
    },
    // South-West & South-East Wing Relics
    {
      x: -31.8,
      z: 19.5,
      rotY: Math.PI * 0.5,
      scale: 2.4,
      pedestalW: 3.8,
      pedestalH: 0.38,
      pedestalD: 1.4,
      colliderRadius: 1.5,
    },
    {
      x: 31.8,
      z: 19.5,
      rotY: -Math.PI * 0.5,
      scale: 2.4,
      pedestalW: 3.8,
      pedestalH: 0.38,
      pedestalD: 1.4,
      colliderRadius: 1.5,
    },
  ];

  const accAnchors: THREE.Group[] = [];
  for (const cfg of accPlacements) {
    const anchor = new THREE.Group();
    anchor.position.set(cfg.x, 0, cfg.z);
    anchor.rotation.y = cfg.rotY;
    root.add(anchor);

    const plinth = new THREE.Mesh(
      track(new THREE.BoxGeometry(cfg.pedestalW, cfg.pedestalH, cfg.pedestalD)),
      trimStoneMat,
    );
    plinth.position.y = cfg.pedestalH * 0.5;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    anchor.add(plinth);
    colliders.push({ x: cfg.x, z: cfg.z, radius: cfg.colliderRadius });
    accAnchors.push(anchor);
  }

  let accMounted = false;
  let disposed = false;
  let unsubAccReady: (() => void) | null = null;
  const mountMapaccProps = () => {
    if (disposed || accMounted) return;
    const asset = getCachedMapaccGlbAsset();
    if (!asset) return;
    accMounted = true;
    for (let i = 0; i < accPlacements.length; i++) {
      const cfg = accPlacements[i];
      const propGroup = instantiateGlbProp(asset, track, {
        tintHex: 0xefe0c2,
        roughness: 0.72,
        metalness: 0.08,
        envMapIntensity: 1.05,
        emissiveHex: 0x3b2a16,
        emissiveIntensity: 0.14,
        castShadow: true,
        receiveShadow: true,
      });
      propGroup.position.y = cfg.pedestalH;
      propGroup.scale.setScalar(cfg.scale);
      accAnchors[i].add(propGroup);
    }
  };

  if (getCachedMapaccGlbAsset()) {
    mountMapaccProps();
  } else {
    void preloadMapaccGlbModel();
    unsubAccReady = onMapaccGlbReady(() => {
      mountMapaccProps();
    });
  }

  // --- 9. Pooled Warm Torch PointLights (fast shader budget, rich ambient glow) ---
  const sanctuaryLight = new THREE.PointLight(0xffb454, 24, 34, 1.4);
  sanctuaryLight.position.set(0, 5.2, -32.2);
  sanctuaryLight.castShadow = false;
  root.add(sanctuaryLight);

  const pooledLights: Array<{ light: THREE.PointLight; baseIntensity: number }> = [];
  for (let i = 0; i < 8; i++) {
    const l = new THREE.PointLight(0xffa94d, 18, 24, 1.55);
    l.castShadow = false;
    l.position.set(0, 2.6, -24 + i * 8);
    root.add(l);
    pooledLights.push({ light: l, baseIntensity: 18 });
  }

  // Pre-allocated sort buffer so update() allocates zero objects per frame
  const siteScores = new Float32Array(lightSites.length);
  const topIndices = new Int16Array(pooledLights.length);

  track({
    dispose: () => {
      disposed = true;
      unsubAccReady?.();
      unsubAccReady = null;
      scene.remove(root);
    },
  });

  return {
    update: (_dt: number, sceneryClock: number, freezeScenery: boolean, playerPos?: THREE.Vector3) => {
      if (!freezeScenery) {
        for (let i = 0; i < braziers.length; i++) {
          const b = braziers[i];
          const flicker = 0.88 + Math.sin(sceneryClock * 9.5 + b.phase) * 0.14 + Math.cos(sceneryClock * 15.2 + b.phase * 1.7) * 0.08;
          b.flameOuter.scale.set(0.95 + (1 - flicker) * 0.18, b.baseScaleY * flicker, 0.95 + (1 - flicker) * 0.18);
          b.flameInner.scale.setScalar(0.88 + flicker * 0.16);
        }
        sanctuaryLight.intensity = 17.5 + Math.sin(sceneryClock * 6.2) * 1.6;
      }

      if (playerPos && lightSites.length > 1) {
        const px = playerPos.x;
        const pz = playerPos.z;
        for (let s = 1; s < lightSites.length; s++) {
          const dx = lightSites[s].x - px;
          const dz = lightSites[s].z - pz;
          siteScores[s] = dx * dx + dz * dz;
        }
        for (let k = 0; k < pooledLights.length; k++) {
          let bestIdx = -1;
          let bestDist = Infinity;
          for (let s = 1; s < lightSites.length; s++) {
            let alreadyPicked = false;
            for (let prev = 0; prev < k; prev++) {
              if (topIndices[prev] === s) {
                alreadyPicked = true;
                break;
              }
            }
            if (!alreadyPicked && siteScores[s] < bestDist) {
              bestDist = siteScores[s];
              bestIdx = s;
            }
          }
          if (bestIdx >= 0) {
            topIndices[k] = bestIdx;
            const site = lightSites[bestIdx];
            const pl = pooledLights[k];
            pl.light.position.set(site.x, site.y, site.z);
            pl.light.distance = site.range;
            pl.baseIntensity = site.baseIntensity;
            pl.light.intensity = site.baseIntensity * (0.93 + Math.sin(sceneryClock * 8.4 + k * 1.7) * 0.07);
          }
        }
      }
    },
  };
}
