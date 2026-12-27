"use client";

import { useEffect, useRef } from "react";
import { Rotate3D } from "lucide-react";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

type Palette = {
  tile: number;
  glyph: number;
  track: number;
  fill: number;
  lime: number;
  peach: number;
  lavender: number;
  ring: number;
  star: number;
  beadA: number;
  beadB: number;
  pedestal: number;
  rim: number;
  shadowOpacity: number;
};

type ColorKey = Exclude<keyof Palette, "shadowOpacity">;

const PALETTES: Record<"light" | "dark", Palette> = {
  light: {
    tile: 0x4b5e1f,
    glyph: 0xfbfcf2,
    track: 0x334312,
    fill: 0xcbdd74,
    lime: 0xd6e3a6,
    peach: 0xf5d6bf,
    lavender: 0xb9abd0,
    ring: 0xb8c85e,
    star: 0xf2c552,
    beadA: 0xeeab7e,
    beadB: 0x4059a6,
    pedestal: 0xf1eee3,
    rim: 0xb8c85e,
    shadowOpacity: 0.16,
  },
  dark: {
    tile: 0x8fa948,
    glyph: 0x131b08,
    track: 0x44541c,
    fill: 0xf3f4dc,
    lime: 0xc3d67f,
    peach: 0xecb992,
    lavender: 0x9d8fc2,
    ring: 0xd3e08e,
    star: 0xf4ce63,
    beadA: 0xf0b58c,
    beadB: 0x7f97e6,
    pedestal: 0x1d271e,
    rim: 0x95aa55,
    shadowOpacity: 0.5,
  },
};

const COLOR_KEYS: ColorKey[] = [
  "tile",
  "glyph",
  "track",
  "fill",
  "lime",
  "peach",
  "lavender",
  "ring",
  "star",
  "beadA",
  "beadB",
  "pedestal",
  "rim",
];

const ARIA_LABEL =
  "Interactive 3D illustration: a stack of lesson cards with a play button and progress bar, circled by an orbit ring and a floating star. Drag, or use the arrow keys, to spin it.";

const DECK_BASE_Y = 0.03;

function currentTheme(): "light" | "dark" {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function roundedRectShape(width: number, height: number, radius: number) {
  const x = -width / 2;
  const y = -height / 2;
  const r = Math.min(radius, width / 2, height / 2);
  const shape = new THREE.Shape();

  shape.moveTo(x + r, y);
  shape.lineTo(x + width - r, y);
  shape.absarc(x + width - r, y + r, r, -Math.PI / 2, 0, false);
  shape.lineTo(x + width, y + height - r);
  shape.absarc(x + width - r, y + height - r, r, 0, Math.PI / 2, false);
  shape.lineTo(x + r, y + height);
  shape.absarc(x + r, y + height - r, r, Math.PI / 2, Math.PI, false);
  shape.lineTo(x, y + r);
  shape.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);

  return shape;
}

/** Extruded rounded slab (a rounded rectangle with soft, beveled edges). */
function roundedTileGeometry(width: number, height: number, radius: number, thickness: number, bevel: number) {
  const shape = roundedRectShape(width - bevel * 2, height - bevel * 2, Math.max(radius - bevel, 0.02));
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(thickness - bevel * 2, 0.01),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 5,
    curveSegments: 12,
  });
  geometry.center();
  return geometry;
}

/** Turns any counter-clockwise polygon into a shape with softly rounded corners. */
function roundedPolygonShape(points: THREE.Vector2[], cornerRadius: number) {
  const shape = new THREE.Shape();
  const count = points.length;
  const corners = points.map((current, index) => {
    const previous = points[(index - 1 + count) % count];
    const next = points[(index + 1) % count];
    const toPrevious = new THREE.Vector2().subVectors(previous, current);
    const toNext = new THREE.Vector2().subVectors(next, current);
    const lengthPrevious = toPrevious.length();
    const lengthNext = toNext.length();
    toPrevious.normalize();
    toNext.normalize();
    const angle = Math.acos(THREE.MathUtils.clamp(toPrevious.dot(toNext), -1, 1));
    const tangent = Math.min(cornerRadius / Math.tan(angle / 2), lengthPrevious * 0.45, lengthNext * 0.45);
    return {
      vertex: current,
      incoming: current.clone().addScaledVector(toPrevious, tangent),
      outgoing: current.clone().addScaledVector(toNext, tangent),
    };
  });

  const first = corners[0];
  shape.moveTo(first.outgoing.x, first.outgoing.y);
  for (let index = 1; index <= count; index += 1) {
    const corner = corners[index % count];
    shape.lineTo(corner.incoming.x, corner.incoming.y);
    shape.quadraticCurveTo(corner.vertex.x, corner.vertex.y, corner.outgoing.x, corner.outgoing.y);
  }
  shape.closePath();
  return shape;
}

function roundedPolygonGeometry(
  points: THREE.Vector2[],
  cornerRadius: number,
  thickness: number,
  bevel: number,
) {
  const shape = roundedPolygonShape(points, Math.max(cornerRadius - bevel, 0.01));
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(thickness - bevel * 2, 0.01),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 5,
    curveSegments: 8,
  });
  geometry.center();
  return geometry;
}

function playTrianglePoints(width: number, height: number) {
  const halfHeight = height / 2;
  const halfWidth = width / 2;
  // Optical centering: pull the left edge slightly in so the triangle sits right of geometric centre.
  const shift = width * 0.08;
  return [
    new THREE.Vector2(halfWidth - shift, 0),
    new THREE.Vector2(-halfWidth - shift, halfHeight),
    new THREE.Vector2(-halfWidth - shift, -halfHeight),
  ];
}

function starPoints(outerRadius: number, innerRadius: number) {
  const points: THREE.Vector2[] = [];
  for (let index = 0; index < 10; index += 1) {
    const radius = index % 2 === 0 ? outerRadius : innerRadius;
    const angle = Math.PI / 2 + (index * Math.PI) / 5;
    points.push(new THREE.Vector2(Math.cos(angle) * radius, Math.sin(angle) * radius));
  }
  return points;
}

function physicalMaterial(color: number, options: Partial<THREE.MeshPhysicalMaterialParameters> = {}) {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.36,
    metalness: 0,
    clearcoat: 0.55,
    clearcoatRoughness: 0.3,
    envMapIntensity: 0.9,
    ...options,
  });
}

export default function HeroSceneCanvas() {
  const hostRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    const mount = mountRef.current;
    if (!host || !mount) return;
    const stage = host;

    let cleanup: (() => void) | undefined;

    try {
      const renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setClearColor(0x000000, 0);
      renderer.toneMapping = THREE.NeutralToneMapping;
      renderer.toneMappingExposure = 1.02;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;

      const canvas = renderer.domElement;
      canvas.style.display = "block";
      canvas.style.width = "100%";
      canvas.style.height = "100%";
      canvas.setAttribute("aria-hidden", "true");
      mount.appendChild(canvas);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);

      // Studio reflections come from a tiny procedural room, generated locally (no network assets).
      const pmrem = new THREE.PMREMGenerator(renderer);
      const room = new RoomEnvironment();
      const environment = pmrem.fromScene(room, 0.04);
      room.dispose();
      pmrem.dispose();
      scene.environment = environment.texture;
      scene.environmentIntensity = 0.62;

      // ── Lights ────────────────────────────────────────────────────────────
      const hemisphere = new THREE.HemisphereLight(0xffffff, 0x77725f, 0.45);
      scene.add(hemisphere);

      const keyLight = new THREE.DirectionalLight(0xfff4e2, 2.35);
      keyLight.position.set(4.6, 8.0, 6.8);
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 24;
      keyLight.shadow.camera.left = -4.6;
      keyLight.shadow.camera.right = 4.6;
      keyLight.shadow.camera.top = 4.6;
      keyLight.shadow.camera.bottom = -4.6;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.03;
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0xdde8ff, 1.25);
      rimLight.position.set(-5.5, 3.5, -4.5);
      scene.add(rimLight);

      const fillLight = new THREE.DirectionalLight(0xffe6cf, 0.55);
      fillLight.position.set(-4.5, -2.5, 5.5);
      scene.add(fillLight);

      // ── Materials & theme binding ─────────────────────────────────────────
      const initialTheme = currentTheme();
      const initialPalette = PALETTES[initialTheme];
      const targetColors = {} as Record<ColorKey, THREE.Color>;
      for (const key of COLOR_KEYS) targetColors[key] = new THREE.Color(initialPalette[key]);
      let targetShadowOpacity = initialPalette.shadowOpacity;

      const bindings: Array<{ material: THREE.MeshPhysicalMaterial; key: ColorKey }> = [];
      const bind = (material: THREE.MeshPhysicalMaterial, key: ColorKey) => {
        material.color.set(initialPalette[key]);
        bindings.push({ material, key });
        return material;
      };

      const tileMat = bind(physicalMaterial(initialPalette.tile, { roughness: 0.3, clearcoat: 0.7 }), "tile");
      const glyphMat = bind(physicalMaterial(initialPalette.glyph, { roughness: 0.42, clearcoat: 0.3 }), "glyph");
      const trackMat = bind(physicalMaterial(initialPalette.track, { roughness: 0.55, clearcoat: 0.1 }), "track");
      const fillMat = bind(physicalMaterial(initialPalette.fill, { roughness: 0.3, clearcoat: 0.75 }), "fill");
      const limeMat = bind(physicalMaterial(initialPalette.lime, { roughness: 0.36 }), "lime");
      const peachMat = bind(physicalMaterial(initialPalette.peach, { roughness: 0.36 }), "peach");
      const lavenderMat = bind(physicalMaterial(initialPalette.lavender, { roughness: 0.38 }), "lavender");
      const ringMat = bind(physicalMaterial(initialPalette.ring, { roughness: 0.24, clearcoat: 0.85 }), "ring");
      const starMat = bind(physicalMaterial(initialPalette.star, { roughness: 0.2, clearcoat: 0.95, clearcoatRoughness: 0.18 }), "star");
      const beadAMat = bind(physicalMaterial(initialPalette.beadA, { roughness: 0.28, clearcoat: 0.75 }), "beadA");
      const beadBMat = bind(physicalMaterial(initialPalette.beadB, { roughness: 0.28, clearcoat: 0.75 }), "beadB");
      const pedestalMat = bind(physicalMaterial(initialPalette.pedestal, { roughness: 0.62, clearcoat: 0.18, clearcoatRoughness: 0.6 }), "pedestal");
      const rimMat = bind(physicalMaterial(initialPalette.rim, { roughness: 0.28, clearcoat: 0.8 }), "rim");

      const shadowMat = new THREE.ShadowMaterial({
        color: 0x0b1109,
        opacity: initialPalette.shadowOpacity,
        transparent: true,
      });
      const materials = new Set<THREE.Material>([
        tileMat,
        glyphMat,
        trackMat,
        fillMat,
        limeMat,
        peachMat,
        lavenderMat,
        ringMat,
        starMat,
        beadAMat,
        beadBMat,
        pedestalMat,
        rimMat,
        shadowMat,
      ]);

      // ── Shared geometry ───────────────────────────────────────────────────
      const frontTileGeo = roundedTileGeometry(2.28, 2.28, 0.5, 0.34, 0.065);
      const backTileGeo = roundedTileGeometry(2.14, 2.14, 0.46, 0.24, 0.055);
      const glyphGeo = roundedPolygonGeometry(playTrianglePoints(0.92, 1.14), 0.13, 0.19, 0.045);
      const trackGeo = roundedTileGeometry(1.52, 0.14, 0.07, 0.06, 0.018);
      const fillGeo = roundedTileGeometry(0.95, 0.14, 0.07, 0.078, 0.02);
      const ringGeo = new THREE.TorusGeometry(2.02, 0.03, 16, 160);
      const beadGeo = new THREE.SphereGeometry(1, 32, 24);
      const starGeo = roundedPolygonGeometry(starPoints(1, 0.47), 0.12, 0.2, 0.05);
      const inlayGeo = new THREE.TorusGeometry(1.36, 0.022, 12, 128);
      const pedestalGeo = new THREE.LatheGeometry(
        [
          new THREE.Vector2(0, -0.15),
          new THREE.Vector2(1.57, -0.15),
          new THREE.Vector2(1.65, -0.1),
          new THREE.Vector2(1.65, 0.06),
          new THREE.Vector2(1.57, 0.13),
          new THREE.Vector2(0, 0.13),
        ],
        96,
      );
      const groundGeo = new THREE.PlaneGeometry(16, 16);

      const geometries = new Set<THREE.BufferGeometry>([
        frontTileGeo,
        backTileGeo,
        glyphGeo,
        trackGeo,
        fillGeo,
        ringGeo,
        beadGeo,
        starGeo,
        inlayGeo,
        pedestalGeo,
        groundGeo,
      ]);

      // ── Stage ─────────────────────────────────────────────────────────────
      const root = new THREE.Group();
      scene.add(root);

      // Soft contact shadow on the page underneath the pedestal.
      const ground = new THREE.Mesh(groundGeo, shadowMat);
      ground.rotation.x = -Math.PI / 2;
      ground.position.y = -1.8;
      ground.receiveShadow = true;
      scene.add(ground);

      // Ceramic pedestal puck.
      const pedestal = new THREE.Mesh(pedestalGeo, pedestalMat);
      pedestal.position.y = -1.62;
      pedestal.castShadow = true;
      pedestal.receiveShadow = true;
      root.add(pedestal);

      const inlay = new THREE.Mesh(inlayGeo, rimMat);
      inlay.rotation.x = Math.PI / 2;
      inlay.position.y = -1.481;
      inlay.receiveShadow = true;
      root.add(inlay);

      // Fan of lesson cards; the olive play tile sits in front.
      const deck = new THREE.Group();
      deck.position.set(0.1, DECK_BASE_Y, 0);
      root.add(deck);

      const backCards: Array<{ mat: THREE.Material; x: number; y: number; z: number; rz: number; ry: number }> = [
        { mat: lavenderMat, x: -0.56, y: 0.42, z: -0.72, rz: 0.095, ry: 0.07 },
        { mat: peachMat, x: -0.32, y: 0.27, z: -0.38, rz: 0.06, ry: 0.035 },
        { mat: limeMat, x: -0.08, y: 0.13, z: -0.04, rz: 0.025, ry: 0 },
      ];
      for (const card of backCards) {
        const mesh = new THREE.Mesh(backTileGeo, card.mat);
        mesh.position.set(card.x, card.y, card.z);
        mesh.rotation.set(0, card.ry, card.rz);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        deck.add(mesh);
      }

      const frontTile = new THREE.Group();
      frontTile.position.set(0.24, 0, 0.3);
      frontTile.rotation.set(0, 0, -0.035);
      deck.add(frontTile);

      const frontCard = new THREE.Mesh(frontTileGeo, tileMat);
      frontCard.castShadow = true;
      frontCard.receiveShadow = true;
      frontTile.add(frontCard);

      const frontFaceZ = 0.34 / 2;

      const playGlyph = new THREE.Mesh(glyphGeo, glyphMat);
      playGlyph.position.set(0.045, 0.16, frontFaceZ + 0.19 / 2 - 0.02);
      playGlyph.castShadow = true;
      frontTile.add(playGlyph);

      const progressTrack = new THREE.Mesh(trackGeo, trackMat);
      progressTrack.position.set(0, -0.82, frontFaceZ + 0.016);
      frontTile.add(progressTrack);

      const progressFill = new THREE.Mesh(fillGeo, fillMat);
      progressFill.position.set(-(1.52 - 0.95) / 2, -0.82, frontFaceZ + 0.018);
      progressFill.castShadow = true;
      frontTile.add(progressFill);

      // Orbit ring with two travelling beads.
      const ringGroup = new THREE.Group();
      ringGroup.position.set(0, 0.06, 0);
      ringGroup.rotation.set(1.14, 0.08, -0.38);
      root.add(ringGroup);

      // The ring and floating accents stay shadow-free so the ground keeps only the clean card shadow.
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ringGroup.add(ring);

      const beadA = new THREE.Mesh(beadGeo, beadAMat);
      beadA.scale.setScalar(0.155);
      ringGroup.add(beadA);

      const beadB = new THREE.Mesh(beadGeo, beadBMat);
      beadB.scale.setScalar(0.115);
      ringGroup.add(beadB);

      // Floating star (the "finished course" trophy) and two small accents.
      const star = new THREE.Mesh(starGeo, starMat);
      star.scale.setScalar(0.37);
      root.add(star);

      const accentBlue = new THREE.Mesh(beadGeo, beadBMat);
      accentBlue.scale.setScalar(0.15);
      root.add(accentBlue);

      const accentPeach = new THREE.Mesh(beadGeo, beadAMat);
      accentPeach.scale.setScalar(0.105);
      root.add(accentPeach);

      // ── Interaction & animation state ─────────────────────────────────────
      const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
      let reduced = motionQuery.matches;
      let visible = true;
      let looping = false;
      let elapsed = 0;

      let userYaw = -0.36;
      let yawInertia = 0;
      let pitchTarget = 0;
      let pitchCurrent = 0;
      let hoverX = 0;
      let hoverY = 0;
      let hoverTargetX = 0;
      let hoverTargetY = 0;

      let dragging = false;
      let activePointer: number | null = null;
      let lastPointerX = 0;
      let lastPointerY = 0;
      let lastPointerTime = 0;

      const timer = new THREE.Timer();
      timer.connect(document);

      const RADIUS = 2.02;

      function pose(time: number) {
        const sway = Math.sin(time * 0.32 + 0.3) * 0.22;
        deck.position.y = DECK_BASE_Y + Math.sin(time * 1.05) * 0.055;
        deck.rotation.set(
          pitchCurrent + Math.sin(time * 0.62) * 0.02,
          userYaw + sway,
          Math.sin(time * 0.44) * 0.018,
        );

        ringGroup.rotation.z = -0.38 + Math.sin(time * 0.28 + 1) * 0.035;
        ringGroup.rotation.x = 1.14 + Math.sin(time * 0.36) * 0.025;

        const angleA = time * 0.5 + 0.35;
        const angleB = angleA + Math.PI * 0.92;
        beadA.position.set(Math.cos(angleA) * RADIUS, Math.sin(angleA) * RADIUS, 0);
        beadB.position.set(Math.cos(angleB) * RADIUS, Math.sin(angleB) * RADIUS, 0);

        star.position.set(1.72, 1.56 + Math.sin(time * 1.35 + 0.6) * 0.065, 0.55);
        star.rotation.set(0.06, -0.28 + Math.sin(time * 0.55) * 0.32, 0.12 + Math.sin(time * 0.42) * 0.07);

        accentBlue.position.set(-1.64, 1.36 + Math.sin(time * 1.15 + 1.5) * 0.06, 0.2);
        accentPeach.position.set(-1.38, -0.92 + Math.sin(time * 1.28 + 2.6) * 0.05, 0.95);

        root.rotation.x = hoverY * 0.032;
        root.rotation.z = -hoverX * 0.028;
      }

      function applyColors(alpha: number) {
        for (const binding of bindings) {
          binding.material.color.lerp(targetColors[binding.key], alpha);
        }
        shadowMat.opacity += (targetShadowOpacity - shadowMat.opacity) * alpha;
      }

      function updateTheme() {
        const palette = PALETTES[currentTheme()];
        for (const key of COLOR_KEYS) targetColors[key].set(palette[key]);
        targetShadowOpacity = palette.shadowOpacity;
        if (reduced) {
          applyColors(1);
          pose(0);
          renderOnce();
        }
      }

      function renderOnce() {
        if (!visible) return;
        renderer.render(scene, camera);
      }

      function frame() {
        timer.update();
        const dt = Math.min(timer.getDelta(), 0.05);
        if (document.hidden) return;

        elapsed += dt;
        const smoothing = 1 - Math.exp(-dt * 9);
        pitchCurrent += (pitchTarget - pitchCurrent) * smoothing;
        hoverX += (hoverTargetX - hoverX) * (1 - Math.exp(-dt * 5));
        hoverY += (hoverTargetY - hoverY) * (1 - Math.exp(-dt * 5));

        if (!dragging) {
          userYaw += yawInertia * dt;
          yawInertia *= Math.exp(-dt * 3.4);
          if (Math.abs(yawInertia) < 0.001) yawInertia = 0;
        }

        applyColors(1 - Math.exp(-dt * 7));
        pose(elapsed);
        renderOnce();
      }

      function syncLoop() {
        const shouldRun = visible && !reduced;
        if (shouldRun && !looping) {
          timer.reset();
          looping = true;
          renderer.setAnimationLoop(frame);
        } else if (!shouldRun && looping) {
          looping = false;
          renderer.setAnimationLoop(null);
        }
        if (!shouldRun) {
          pitchCurrent = pitchTarget;
          hoverX = 0;
          hoverY = 0;
          userYaw += yawInertia * 0.12;
          yawInertia = 0;
          applyColors(1);
          pose(0);
          renderOnce();
        }
      }

      function fitCamera(width: number, height: number) {
        const aspect = width / height;
        camera.aspect = aspect;
        const verticalFov = THREE.MathUtils.degToRad(camera.fov);
        const visibleHeight = Math.max(4.95, 5.5 / Math.max(aspect, 0.35));
        const distance = visibleHeight / (2 * Math.tan(verticalFov / 2));
        camera.position.set(0, 0.5, distance);
        camera.lookAt(0, -0.07, 0);
        camera.updateProjectionMatrix();
      }

      function resize() {
        const width = stage.clientWidth;
        const height = stage.clientHeight;
        if (width < 2 || height < 2) return;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(width, height, false);
        fitCamera(width, height);
        if (reduced) renderOnce();
      }

      // ── Events ────────────────────────────────────────────────────────────
      const onPointerDown = (event: PointerEvent) => {
        if (event.pointerType === "mouse" && event.button !== 0) return;
        dragging = true;
        activePointer = event.pointerId;
        lastPointerX = event.clientX;
        lastPointerY = event.clientY;
        lastPointerTime = performance.now();
        yawInertia = 0;
        host.dataset.dragging = "true";
        try {
          host.setPointerCapture(event.pointerId);
        } catch {
          /* pointer capture is best-effort */
        }
      };

      const onPointerMove = (event: PointerEvent) => {
        if (dragging && event.pointerId === activePointer) {
          const now = performance.now();
          const dx = event.clientX - lastPointerX;
          const dy = event.clientY - lastPointerY;
          const stepTime = Math.max((now - lastPointerTime) / 1000, 0.008);
          const yawStep = dx * 0.0085;
          userYaw += yawStep;
          yawInertia = THREE.MathUtils.clamp(yawInertia * 0.6 + (yawStep / stepTime) * 0.4, -7, 7);
          pitchTarget = THREE.MathUtils.clamp(pitchTarget + dy * 0.0038, -0.32, 0.42);
          lastPointerX = event.clientX;
          lastPointerY = event.clientY;
          lastPointerTime = now;
          if (reduced) {
            pitchCurrent = pitchTarget;
            yawInertia = 0;
            pose(0);
            renderOnce();
          }
          return;
        }

        if (event.pointerType === "mouse" && !dragging) {
          const rect = host.getBoundingClientRect();
          hoverTargetX = THREE.MathUtils.clamp(((event.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
          hoverTargetY = THREE.MathUtils.clamp(((event.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
        }
      };

      const endDrag = (event?: PointerEvent) => {
        if (!dragging) return;
        if (event && activePointer !== null && event.pointerId !== activePointer) return;
        dragging = false;
        activePointer = null;
        host.dataset.dragging = "false";
        if (host.hasPointerCapture?.(event?.pointerId ?? -1)) {
          try {
            host.releasePointerCapture(event?.pointerId ?? -1);
          } catch {
            /* ignore */
          }
        }
        if (reduced) {
          yawInertia = 0;
          pose(0);
          renderOnce();
        }
      };

      const onPointerLeave = () => {
        hoverTargetX = 0;
        hoverTargetY = 0;
      };

      const onKeyDown = (event: KeyboardEvent) => {
        if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home"].includes(event.key)) return;
        event.preventDefault();
        if (event.key === "ArrowLeft") userYaw -= 0.32;
        else if (event.key === "ArrowRight") userYaw += 0.32;
        else if (event.key === "ArrowUp") pitchTarget = THREE.MathUtils.clamp(pitchTarget - 0.12, -0.32, 0.42);
        else if (event.key === "ArrowDown") pitchTarget = THREE.MathUtils.clamp(pitchTarget + 0.12, -0.32, 0.42);
        else {
          userYaw = -0.36;
          pitchTarget = 0;
          yawInertia = 0;
        }
        if (reduced) {
          pitchCurrent = pitchTarget;
          pose(0);
          renderOnce();
        }
      };

      const onMotionChange = (event: MediaQueryListEvent) => {
        reduced = event.matches;
        syncLoop();
      };

      host.addEventListener("pointerdown", onPointerDown);
      host.addEventListener("pointermove", onPointerMove);
      host.addEventListener("pointerup", endDrag);
      host.addEventListener("pointercancel", endDrag);
      host.addEventListener("pointerleave", onPointerLeave);
      host.addEventListener("keydown", onKeyDown);
      motionQuery.addEventListener("change", onMotionChange);

      const resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(host);

      const intersectionObserver = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          visible = Boolean(entry?.isIntersecting);
          syncLoop();
        },
        { threshold: 0.01 },
      );
      intersectionObserver.observe(host);

      const themeObserver = new MutationObserver(updateTheme);
      themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

      // First paint.
      resize();
      pose(0);
      applyColors(1);
      renderOnce();
      syncLoop();
      // Drive the reveal through a data attribute (CSS handles opacity + fallback),
      // so mounting the scene never triggers a cascading React re-render.
      stage.dataset.state = "ready";

      cleanup = () => {
        renderer.setAnimationLoop(null);
        looping = false;
        resizeObserver.disconnect();
        intersectionObserver.disconnect();
        themeObserver.disconnect();
        motionQuery.removeEventListener("change", onMotionChange);
        host.removeEventListener("pointerdown", onPointerDown);
        host.removeEventListener("pointermove", onPointerMove);
        host.removeEventListener("pointerup", endDrag);
        host.removeEventListener("pointercancel", endDrag);
        host.removeEventListener("pointerleave", onPointerLeave);
        host.removeEventListener("keydown", onKeyDown);
        timer.dispose();
        for (const geometry of geometries) geometry.dispose();
        for (const material of materials) material.dispose();
        environment.dispose();
        renderer.dispose();
        renderer.forceContextLoss();
        canvas.remove();
      };
    } catch (error) {
      console.warn("PlayToCourse: 3D hero fell back to its static version.", error);
      stage.dataset.state = "fallback";
      stage.tabIndex = -1;
    }

    return () => cleanup?.();
  }, []);

  return (
    <div className="absolute inset-0 flex flex-col">
      <div
        ref={hostRef}
        role="img"
        aria-label={ARIA_LABEL}
        tabIndex={0}
        data-state="loading"
        data-dragging="false"
        className="hero-3d-stage group peer relative min-h-0 w-full flex-1 rounded-[32px] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-paper"
      >
        <div
          ref={mountRef}
          aria-hidden="true"
          className="h-full w-full opacity-0 transition-opacity duration-700 group-data-[state=ready]:opacity-100"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 hidden items-center justify-center group-data-[state=fallback]:flex"
        >
          <div className="relative h-[68%] w-[56%] max-w-[220px]">
            <span className="absolute left-[4%] top-[4%] h-[76%] w-[72%] -rotate-[7deg] rounded-[22%] border border-black/5 bg-lavender shadow-soft" />
            <span className="absolute left-[13%] top-[10%] h-[76%] w-[72%] -rotate-[3deg] rounded-[22%] border border-black/5 bg-peach shadow-soft" />
            <span className="absolute left-[22%] top-[16%] h-[76%] w-[72%] rotate-[1deg] rounded-[22%] border border-black/5 bg-lime shadow-soft" />
            <span className="absolute left-[31%] top-[22%] flex h-[76%] w-[72%] items-center justify-center rounded-[22%] bg-brand shadow-lift">
              <span className="block h-0 w-0 translate-x-[8%] border-y-[16px] border-l-[26px] border-y-transparent border-l-on-brand" />
              <span className="absolute bottom-[12%] left-[16%] right-[16%] h-[5%] overflow-hidden rounded-full bg-black/25">
                <span className="block h-full w-[62%] rounded-full bg-lime" />
              </span>
            </span>
          </div>
        </div>
      </div>

      <p className="pointer-events-none flex h-6 shrink-0 items-center justify-center peer-data-[state=fallback]:hidden">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-line/70 bg-card/65 px-2.5 py-1 text-[0.68rem] font-medium text-ink-mute backdrop-blur-sm">
          <Rotate3D className="h-3.5 w-3.5" aria-hidden />
          Drag to spin
        </span>
      </p>
    </div>
  );
}
