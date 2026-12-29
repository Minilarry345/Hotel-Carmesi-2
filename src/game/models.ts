import * as THREE from 'three';
import { HotelTextures } from './textures';

export interface MonsterRig {
  group: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  jaw: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftForearm: THREE.Group;
  rightForearm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftShin: THREE.Group;
  rightShin: THREE.Group;
  heart: THREE.Mesh;
  halo: THREE.Mesh;
  dorsalSpines: THREE.Mesh[];
  eyeLight: THREE.PointLight;
  cloakParts: THREE.Mesh[];
  veinMat: THREE.MeshStandardMaterial;
  eyeMat: THREE.MeshStandardMaterial;
  throatMat: THREE.MeshStandardMaterial;
}

/** Build the terrifying elongated crimson hotel stalker ("El Huésped Escarlata"). */
export function createCrimsonMonster(tex: HotelTextures, accentColor: number): MonsterRig {
  const group = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0x18090b,
    roughness: 0.72,
    metalness: 0.16,
    normalMap: tex.stone.normalMap,
    normalScale: new THREE.Vector2(1.05, 1.05),
  });

  const tendonMat = new THREE.MeshStandardMaterial({
    color: 0x3b080e,
    roughness: 0.56,
    metalness: 0.2,
  });

  const boneMat = new THREE.MeshStandardMaterial({
    color: 0xd8cbb8,
    roughness: 0.36,
    metalness: 0.08,
    normalMap: tex.stone.normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
  });

  const veinMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 2.8,
    roughness: 0.2,
    metalness: 0.18,
  });

  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0xffd0d6,
    emissive: 0xff1428,
    emissiveIntensity: 4.2,
    roughness: 0.08,
    metalness: 0.1,
  });

  const throatMat = new THREE.MeshStandardMaterial({
    color: 0x1c0204,
    emissive: 0xb00616,
    emissiveIntensity: 1.6,
    roughness: 0.35,
  });

  const cloakMat = new THREE.MeshStandardMaterial({
    color: 0x260408,
    emissive: 0x4a0309,
    emissiveIntensity: 0.45,
    roughness: 0.9,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });

  // Grounding contact shadow + subtle crimson aura pool
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 2.1),
    new THREE.MeshBasicMaterial({ map: tex.contactShadow, transparent: true, opacity: 0.85, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  group.add(shadow);

  const pool = new THREE.Mesh(
    new THREE.RingGeometry(0.18, 0.92, 24),
    new THREE.MeshBasicMaterial({
      color: 0x8f0b18,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = 0.026;
  group.add(pool);

  // Sculpted pelvis with hip bone crests
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.17, 0.3, 12), skinMat);
  pelvis.position.y = 1.1;
  group.add(pelvis);

  [-1, 1].forEach((side) => {
    const hipBone = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.024, 6, 12, Math.PI * 1.1), boneMat);
    hipBone.position.set(side * 0.16, 1.14, 0.04);
    hipBone.rotation.set(0.4, side * 0.8, side * 0.5);
    group.add(hipBone);
  });

  // Articulated digitigrade stalking legs (hip -> thigh -> knee pivot -> shin -> raptorial claws)
  const makeLeg = (side: number): { leg: THREE.Group; shin: THREE.Group } => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.21, 1.06, 0);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.064, 0.6, 10), skinMat);
    thigh.position.set(0, -0.27, 0.03);
    thigh.rotation.x = -0.18;
    leg.add(thigh);

    const thighTendon = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.015, 0.56, 6), tendonMat);
    thighTendon.position.set(side * 0.055, -0.27, 0.08);
    thighTendon.rotation.x = -0.18;
    leg.add(thighTendon);

    const kneeCap = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.13, 6), boneMat);
    kneeCap.position.set(0, -0.54, 0.12);
    kneeCap.rotation.x = Math.PI * 0.42;
    leg.add(kneeCap);

    const shin = new THREE.Group();
    shin.position.set(0, -0.55, 0.08);
    leg.add(shin);

    const lowerBone = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.038, 0.54, 8), skinMat);
    lowerBone.position.set(0, -0.25, -0.07);
    lowerBone.rotation.x = 0.24;
    shin.add(lowerBone);

    const ankleVein = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.01, 0.5, 6), veinMat);
    ankleVein.position.set(side * 0.032, -0.25, -0.04);
    ankleVein.rotation.x = 0.24;
    shin.add(ankleVein);

    // Three-taloned raptorial foot
    const footBase = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.24), skinMat);
    footBase.position.set(0, -0.5, -0.04);
    shin.add(footBase);

    for (let t = -1; t <= 1; t++) {
      const toe = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.22, 5), boneMat);
      toe.position.set(t * 0.052, -0.51, 0.12);
      toe.rotation.x = Math.PI * 0.48;
      toe.rotation.z = -t * 0.12;
      shin.add(toe);
    }

    return { leg, shin };
  };
  const leftLegBuilt = makeLeg(-1);
  const rightLegBuilt = makeLeg(1);
  const leftLeg = leftLegBuilt.leg;
  const rightLeg = rightLegBuilt.leg;
  const leftShin = leftLegBuilt.shin;
  const rightShin = rightLegBuilt.shin;
  group.add(leftLeg, rightLeg);

  // Elongated hunched torso
  const torso = new THREE.Group();
  torso.position.y = 1.18;
  group.add(torso);

  const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.18, 0.96, 12), skinMat);
  spine.position.set(0, 0.48, 0.07);
  spine.rotation.x = 0.22;
  torso.add(spine);

  // Exposed pulsing crimson heart inside ribcage
  const heart = new THREE.Mesh(new THREE.OctahedronGeometry(0.17, 1), veinMat);
  heart.scale.set(0.95, 1.48, 0.72);
  heart.position.set(0, 0.56, 0.22);
  torso.add(heart);

  // Sternum collar plate
  const sternum = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.48, 0.06), boneMat);
  sternum.position.set(0, 0.62, 0.28);
  sternum.rotation.x = 0.22;
  torso.add(sternum);

  // 5-tier curved ivory ribs wrapping around the glowing heart
  for (let i = 0; i < 5; i++) {
    const rib = new THREE.Mesh(
      new THREE.TorusGeometry(0.265 - i * 0.02, 0.023, 6, 16, Math.PI * 1.52),
      boneMat
    );
    rib.rotation.x = Math.PI / 2 + 0.22;
    rib.rotation.z = Math.PI * 0.76;
    rib.position.set(0, 0.8 - i * 0.115, 0.12);
    torso.add(rib);
  }

  // Sculpted spinal vertebrae + 6 dorsal crimson crystal spines curving down her back
  const dorsalSpines: THREE.Mesh[] = [];
  for (let v = 0; v < 6; v++) {
    const vy = 0.18 + v * 0.145;
    const vz = -0.14 + v * 0.022;
    const vert = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.1), boneMat);
    vert.position.set(0, vy, vz);
    vert.rotation.x = 0.2;
    torso.add(vert);

    const shardLen = 0.24 + (v === 4 ? 0.22 : (5 - Math.abs(v - 3)) * 0.04);
    const shard = new THREE.Mesh(new THREE.ConeGeometry(0.026, shardLen, 5), veinMat);
    shard.position.set(0, vy + 0.04, vz - shardLen * 0.36);
    shard.rotation.x = -Math.PI * 0.36;
    torso.add(shard);
    dorsalSpines.push(shard);
  }

  // Broad hunched shoulders with bone pauldrons, spikes, and arterial veins
  [-1, 1].forEach((side) => {
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), skinMat);
    shoulder.scale.set(1.28, 0.96, 1.05);
    shoulder.position.set(side * 0.38, 0.89, 0.13);
    torso.add(shoulder);

    const pauldron = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.028, 6, 12, Math.PI), boneMat);
    pauldron.position.set(side * 0.4, 0.95, 0.13);
    pauldron.rotation.z = -side * 0.6;
    torso.add(pauldron);

    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.34, 6), veinMat);
    spike.position.set(side * 0.44, 1.12, 0.04);
    spike.rotation.z = -side * 0.55;
    spike.rotation.x = -0.35;
    torso.add(spike);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.018, 0.42, 6), boneMat);
    collar.position.set(side * 0.2, 0.91, 0.24);
    collar.rotation.z = side * 1.18;
    torso.add(collar);

    const vein = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.013, 0.78, 6), veinMat);
    vein.position.set(side * 0.25, 0.56, 0.26);
    vein.rotation.z = -side * 0.2;
    torso.add(vein);
  });

  // Layered tattered Victorian mourning cloak (7 flowing ribbons)
  const cloakParts: THREE.Mesh[] = [];
  for (let i = 0; i < 7; i++) {
    const angle = (i - 3) * 0.34;
    const len = 1.5 + (3 - Math.abs(i - 3)) * 0.14;
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.24, len, 2, 5), cloakMat);
    strip.position.set(Math.sin(angle) * 0.36, 0.2, -0.22 - Math.cos(angle) * 0.06);
    strip.rotation.y = angle * 0.48;
    torso.add(strip);
    cloakParts.push(strip);
  }

  // Head: Cracked porcelain Victorian tragedy mask + blazing eyes + branching crimson antler crown
  const head = new THREE.Group();
  head.position.set(0, 1.07, 0.26);
  torso.add(head);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.115, 0.22, 8), skinMat);
  neck.position.set(0, -0.05, -0.02);
  head.add(neck);

  // Sculpted elongated porcelain skull-mask
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.215, 16, 16), boneMat);
  cranium.scale.set(0.86, 1.28, 0.98);
  cranium.position.y = 0.18;
  head.add(cranium);

  // Dark back hood wrapping the porcelain mask
  const veil = new THREE.Mesh(new THREE.SphereGeometry(0.23, 12, 12, Math.PI * 0.12, Math.PI * 0.76, 0, Math.PI * 0.9), skinMat);
  veil.scale.set(0.92, 1.32, 1.06);
  veil.position.set(0, 0.2, -0.04);
  veil.rotation.y = Math.PI * 0.5;
  head.add(veil);

  // Hollow tragic cheekbones & nose ridge
  [-1, 1].forEach((side) => {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.058, 8, 8), boneMat);
    cheek.scale.set(1.1, 0.72, 0.8);
    cheek.position.set(side * 0.11, 0.12, 0.155);
    head.add(cheek);
  });

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.12, 4), boneMat);
  nose.position.set(0, 0.14, 0.205);
  nose.rotation.x = 0.22;
  head.add(nose);

  // Molten cavernous throat revealed when jaw unhinges during scream/jumpscare
  const throat = new THREE.Mesh(new THREE.SphereGeometry(0.125, 10, 10), throatMat);
  throat.scale.set(0.96, 1.4, 0.88);
  throat.position.set(0, 0.03, 0.115);
  head.add(throat);

  // 7 jagged upper fangs
  for (let f = -3; f <= 3; f++) {
    const len = f === 0 ? 0.062 : Math.abs(f) === 2 ? 0.098 : 0.074;
    const fang = new THREE.Mesh(new THREE.ConeGeometry(0.014, len, 5), boneMat);
    fang.position.set(f * 0.028, 0.065, 0.175 - Math.abs(f) * 0.009);
    fang.rotation.x = Math.PI;
    head.add(fang);
  }

  // Double-hinged lower jaw Group with 7 lower fangs & crimson blood streaks
  const jaw = new THREE.Group();
  jaw.position.set(0, -0.015, 0.06);
  head.add(jaw);

  const jawBone = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.18), boneMat);
  jawBone.position.set(0, -0.02, 0.045);
  jaw.add(jawBone);

  const chin = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.12, 6), boneMat);
  chin.position.set(0, -0.095, 0.085);
  chin.rotation.x = Math.PI;
  jaw.add(chin);

  for (let f = -3; f <= 3; f++) {
    const len = Math.abs(f) === 2 ? 0.086 : 0.065;
    const lFang = new THREE.Mesh(new THREE.ConeGeometry(0.013, len, 5), boneMat);
    lFang.position.set(f * 0.026, 0.068, 0.11 - Math.abs(f) * 0.009);
    jaw.add(lFang);
  }

  // Glowing crimson fracture tears across the porcelain mask
  [-1, 1].forEach((side) => {
    const tear = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.21, 0.022), veinMat);
    tear.position.set(side * 0.072, 0.09, 0.185);
    tear.rotation.z = side * 0.14;
    head.add(tear);

    const browCrack = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.17, 0.022), veinMat);
    browCrack.position.set(side * 0.055, 0.32, 0.172);
    browCrack.rotation.z = side * 0.42;
    head.add(browCrack);
  });

  // Recessed black sockets + blazing crimson eyes + pinpoint needle pupils
  [-0.078, 0.078].forEach((ex) => {
    const socket = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 10), skinMat);
    socket.scale.set(1.0, 0.84, 0.9);
    socket.position.set(ex, 0.205, 0.16);
    head.add(socket);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), eyeMat);
    eye.position.set(ex, 0.205, 0.202);
    head.add(eye);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 6), new THREE.MeshBasicMaterial({ color: 0x090102 }));
    pupil.position.set(ex, 0.205, 0.232);
    head.add(pupil);
  });

  // Branching crimson antler crown (main trunk + outer & inner tines)
  [-1, 1].forEach((side) => {
    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.095, 0.36, 0.02),
      new THREE.Vector3(side * 0.27, 0.58, -0.06),
      new THREE.Vector3(side * 0.22, 0.86, -0.18),
      new THREE.Vector3(side * 0.31, 1.04, -0.24),
    ]);
    head.add(new THREE.Mesh(new THREE.TubeGeometry(mainCurve, 12, 0.025, 6, false), veinMat));

    const branchCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.24, 0.62, -0.08),
      new THREE.Vector3(side * 0.42, 0.78, -0.04),
      new THREE.Vector3(side * 0.48, 0.95, 0.04),
    ]);
    head.add(new THREE.Mesh(new THREE.TubeGeometry(branchCurve, 8, 0.016, 5, false), veinMat));

    const innerSpike = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.22, 5), boneMat);
    innerSpike.position.set(side * 0.17, 0.66, -0.1);
    innerSpike.rotation.z = -side * 0.35;
    head.add(innerSpike);
  });

  // Tattered hovering crimson halo ring framing the silhouette
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.014, 6, 32), veinMat);
  halo.position.set(0, 0.52, -0.2);
  halo.rotation.x = 0.22;
  head.add(halo);

  // Articulated multi-segment claw arms (shoulder -> upper arm -> elbow -> forearm -> wrist + 4 talons)
  const makeArm = (side: number): { arm: THREE.Group; forearm: THREE.Group } => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.44, 0.88, 0.1);

    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.045, 0.66, 8), skinMat);
    upper.position.set(side * 0.03, -0.32, 0.02);
    upper.rotation.z = side * 0.1;
    arm.add(upper);

    const upperVein = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.01, 0.6, 5), veinMat);
    upperVein.position.set(side * 0.065, -0.32, 0.06);
    upperVein.rotation.z = side * 0.1;
    arm.add(upperVein);

    // Bone elbow spur
    const elbowSpike = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.18, 5), boneMat);
    elbowSpike.position.set(side * 0.075, -0.62, -0.06);
    elbowSpike.rotation.x = -Math.PI * 0.55;
    arm.add(elbowSpike);

    // Forearm pivot group
    const forearm = new THREE.Group();
    forearm.position.set(side * 0.06, -0.62, 0.04);
    arm.add(forearm);

    const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.028, 0.72, 8), skinMat);
    fore.position.set(0, -0.35, 0.08);
    fore.rotation.x = -0.22;
    forearm.add(fore);

    const wrist = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), boneMat);
    wrist.position.set(0, -0.7, 0.16);
    forearm.add(wrist);

    // Four curved jagged glowing talons per hand
    for (let c = 0; c < 4; c++) {
      const spread = (c - 1.5) * 0.036;
      const len = c === 1 || c === 2 ? 0.34 : 0.27;
      const talon = new THREE.Mesh(new THREE.ConeGeometry(0.017, len, 5), veinMat);
      talon.position.set(spread, -0.84, 0.21 + (c === 1 || c === 2 ? 0.03 : 0));
      talon.rotation.x = Math.PI - 0.38;
      talon.rotation.z = spread * 2.2;
      forearm.add(talon);
    }

    // Opposable inner thumb spur
    const thumb = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.2, 5), boneMat);
    thumb.position.set(-side * 0.058, -0.78, 0.2);
    thumb.rotation.x = Math.PI - 0.5;
    thumb.rotation.z = side * 0.65;
    forearm.add(thumb);

    return { arm, forearm };
  };
  const leftArmBuilt = makeArm(-1);
  const rightArmBuilt = makeArm(1);
  const leftArm = leftArmBuilt.arm;
  const rightArm = rightArmBuilt.arm;
  const leftForearm = leftArmBuilt.forearm;
  const rightForearm = rightArmBuilt.forearm;
  torso.add(leftArm, rightArm);

  // Dynamic Lumen-style crimson rim light cast onto wet floors and peeling walls
  const eyeLight = new THREE.PointLight(accentColor, 6.8, 12.5, 1.9);
  eyeLight.position.set(0, 2.05, 0.62);
  group.add(eyeLight);

  return {
    group,
    torso,
    head,
    jaw,
    leftArm,
    rightArm,
    leftForearm,
    rightForearm,
    leftLeg,
    rightLeg,
    leftShin,
    rightShin,
    heart,
    halo,
    dorsalSpines,
    eyeLight,
    cloakParts,
    veinMat,
    eyeMat,
    throatMat,
  };
}

/** Ornate tarnished brass chandelier with flickering warm glowing bulbs. */
export function createChandelier(tex: HotelTextures): { group: THREE.Group; light: THREE.PointLight; bulbs: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();
  const brassMat = new THREE.MeshStandardMaterial({
    map: tex.brass.map,
    normalMap: tex.brass.normalMap,
    roughnessMap: tex.brass.roughnessMap,
    metalness: 0.9,
    roughness: 0.35,
  });

  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xffd59c,
    emissive: 0xffa64a,
    emissiveIntensity: 2.1,
    roughness: 0.2,
  });

  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.95, 8), brassMat);
  chain.position.y = -0.48;
  group.add(chain);

  const hub = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), brassMat);
  hub.scale.set(1, 0.72, 1);
  hub.position.y = -1.0;
  group.add(hub);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.032, 8, 24), brassMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -1.08;
  group.add(ring);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.68), brassMat);
    arm.position.set(Math.sin(a) * 0.34, -1.05, Math.cos(a) * 0.34);
    arm.rotation.y = a;
    group.add(arm);

    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), bulbMat);
    bulb.position.set(Math.sin(a) * 0.68, -0.94, Math.cos(a) * 0.68);
    group.add(bulb);
  }

  const light = new THREE.PointLight(0xffb466, 9.5, 16, 1.8);
  light.position.y = -1.15;
  group.add(light);

  return { group, light, bulbs: bulbMat };
}

/** Curved mahogany reception desk with brass bell and glowing banker lamp. */
export function createReceptionDesk(tex: HotelTextures): THREE.Group {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    map: tex.wood.map,
    normalMap: tex.wood.normalMap,
    roughness: 0.65,
    metalness: 0.05,
  });
  const marbleTopMat = new THREE.MeshStandardMaterial({
    map: tex.marble.map,
    roughness: 0.22,
    metalness: 0.1,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    map: tex.brass.map,
    metalness: 0.9,
    roughness: 0.28,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.05, 0.95), woodMat);
  base.position.y = 0.525;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const top = new THREE.Mesh(new THREE.BoxGeometry(3.56, 0.08, 1.12), marbleTopMat);
  top.position.y = 1.08;
  group.add(top);

  // Brass call bell
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), brassMat);
  bell.position.set(0.7, 1.12, 0.25);
  group.add(bell);

  // Banker's lamp casting eerie emerald-amber pool
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.07, 0.34, 8), brassMat);
  stem.position.set(-1.0, 1.29, 0.05);
  group.add(stem);

  const shadeMat = new THREE.MeshStandardMaterial({
    color: 0x3b8054,
    emissive: 0x2c6b41,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const shade = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.18), shadeMat);
  shade.position.set(-1.0, 1.48, 0.05);
  group.add(shade);

  const lampLight = new THREE.PointLight(0xffb86a, 4.2, 7.5, 2);
  lampLight.position.set(-1.0, 1.62, 0.25);
  group.add(lampLight);

  // Four lit crimson candles (subtle visual clue for Digit I = 4!)
  const waxMat = new THREE.MeshStandardMaterial({ color: 0x6e0e18, roughness: 0.8 });
  const flameMat = new THREE.MeshStandardMaterial({ color: 0xffc66d, emissive: 0xff5a22, emissiveIntensity: 2.6 });
  for (let i = 0; i < 4; i++) {
    const cx = -0.35 + i * 0.22;
    const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.16 + (i % 2) * 0.05, 8), waxMat);
    candle.position.set(cx, 1.2, 0.2);
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.024, 6, 6), flameMat);
    flame.scale.set(0.7, 1.4, 0.7);
    flame.position.set(cx, 1.32 + (i % 2) * 0.05, 0.2);
    group.add(candle, flame);
  }

  return group;
}

/** Antique brass safe holding the Bronze Key. */
export function createBrassSafe(tex: HotelTextures): THREE.Group {
  const group = new THREE.Group();
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x1b1919, roughness: 0.48, metalness: 0.78 });
  const brassMat = new THREE.MeshStandardMaterial({ map: tex.brass.map, roughness: 0.26, metalness: 0.94 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.15, 0.78), ironMat);
  body.position.y = 0.575;
  body.castShadow = true;
  group.add(body);

  const trim = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.02, 0.05), ironMat);
  trim.position.set(0, 0.58, 0.4);
  group.add(trim);

  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 18), brassMat);
  dial.rotation.x = Math.PI / 2;
  dial.position.set(0, 0.62, 0.44);
  group.add(dial);

  const glowRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.16, 0.015, 8, 24),
    new THREE.MeshStandardMaterial({ color: 0xd49a45, emissive: 0xd49a45, emissiveIntensity: 1.4 })
  );
  glowRing.position.set(0, 0.62, 0.45);
  group.add(glowRing);

  return group;
}

/** Antique grandfather clock with swinging pendulum (stopped at 19:29!). */
export function createGrandfatherClock(tex: HotelTextures): { group: THREE.Group; pendulum: THREE.Group } {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ map: tex.wood.map, roughness: 0.6 });
  const brassMat = new THREE.MeshStandardMaterial({ map: tex.brass.map, metalness: 0.9, roughness: 0.25 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.68, 2.35, 0.48), woodMat);
  base.position.y = 1.175;
  base.castShadow = true;
  group.add(base);

  const crown = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.18, 0.54), woodMat);
  crown.position.y = 2.42;
  group.add(crown);

  const dial = new THREE.Mesh(new THREE.CircleGeometry(0.22, 20), new THREE.MeshStandardMaterial({ color: 0xe6d8be, roughness: 0.6 }));
  dial.position.set(0, 1.98, 0.245);
  group.add(dial);

  const handH = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.13, 0.01), new THREE.MeshBasicMaterial({ color: 0x110a08 }));
  handH.position.set(-0.04, 1.98, 0.255);
  handH.rotation.z = 0.85;
  const handM = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.17, 0.01), new THREE.MeshBasicMaterial({ color: 0x110a08 }));
  handM.position.set(0, 2.06, 0.256);
  group.add(handH, handM);

  const pendulum = new THREE.Group();
  pendulum.position.set(0, 1.55, 0.25);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.65, 6), brassMat);
  rod.position.y = -0.32;
  const bob = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), brassMat);
  bob.scale.set(1, 1, 0.35);
  bob.position.y = -0.66;
  pendulum.add(rod, bob);
  group.add(pendulum);

  return { group, pendulum };
}

/** Dining table with crimson cloth runner, candelabra, and chairs. */
export function createDiningTable(tex: HotelTextures): THREE.Group {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ map: tex.wood.map, roughness: 0.65 });
  const clothMat = new THREE.MeshStandardMaterial({ map: tex.carpet.map, roughness: 0.9 });
  const brassMat = new THREE.MeshStandardMaterial({ map: tex.brass.map, metalness: 0.88, roughness: 0.3 });

  const top = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.08, 20), woodMat);
  top.position.y = 0.78;
  top.castShadow = true;
  top.receiveShadow = true;
  group.add(top);

  const runner = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.02, 2.15), clothMat);
  runner.position.y = 0.83;
  group.add(runner);

  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.26, 0.75, 12), woodMat);
  ped.position.y = 0.375;
  group.add(ped);

  // Brass candelabra centerpiece
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.09, 0.38, 8), brassMat);
  stem.position.y = 1.02;
  const flame = new THREE.Mesh(
    new THREE.SphereGeometry(0.04, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xffd088, emissive: 0xff6b22, emissiveIntensity: 2.2 })
  );
  flame.position.y = 1.25;
  group.add(stem, flame);

  // 3 chairs (one slightly knocked awry for abandoned storytelling)
  [0, 2.2, 4.3].forEach((ang, idx) => {
    const ch = new THREE.Group();
    ch.position.set(Math.sin(ang) * 1.38, 0, Math.cos(ang) * 1.38);
    ch.rotation.y = ang + Math.PI + (idx === 1 ? 0.55 : 0);
    if (idx === 1) ch.rotation.z = 0.28;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.46), woodMat);
    seat.position.y = 0.46;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.55, 0.06), woodMat);
    back.position.set(0, 0.74, -0.2);
    ch.add(seat, back);
    group.add(ch);
  });

  return group;
}

/** Sealed Library Pedestal holding the Silver Key behind the Tome Symbol Puzzle. */
export function createTomePedestal(tex: HotelTextures): THREE.Group {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ map: tex.stone.map, roughness: 0.72 });
  const brassMat = new THREE.MeshStandardMaterial({ map: tex.brass.map, metalness: 0.9, roughness: 0.28 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xd2d8e0,
    emissive: 0x8eaad6,
    emissiveIntensity: 1.7,
    roughness: 0.15,
    metalness: 0.9,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.24, 1.1), stoneMat);
  base.position.y = 0.12;
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 1.05, 8), stoneMat);
  col.position.y = 0.72;
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.14, 0.86), brassMat);
  top.position.y = 1.28;
  group.add(base, col, top);

  const glassCase = new THREE.Mesh(
    new THREE.BoxGeometry(0.58, 0.54, 0.58),
    new THREE.MeshPhysicalMaterial({ color: 0xeaf2ff, transparent: true, opacity: 0.26, roughness: 0.05, depthWrite: false })
  );
  glassCase.position.y = 1.62;
  group.add(glassCase);

  const relic = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), glowMat);
  relic.position.y = 1.6;
  group.add(relic);

  const pt = new THREE.PointLight(0xa4c0e8, 3.8, 7, 2);
  pt.position.y = 1.9;
  group.add(pt);

  return group;
}

/** Boiler Room pressurized relic altar guarding the Crimson Key. */
export function createValveAltar(tex: HotelTextures): { group: THREE.Group; light: THREE.PointLight; core: THREE.Mesh } {
  const group = new THREE.Group();
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x261d1c, metalness: 0.82, roughness: 0.52 });
  const brassMat = new THREE.MeshStandardMaterial({ map: tex.brass.map, metalness: 0.9, roughness: 0.32 });
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xff2233,
    emissive: 0xff1122,
    emissiveIntensity: 2.8,
    roughness: 0.18,
  });

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.92, 0.95, 10), ironMat);
  plinth.position.y = 0.475;
  group.add(plinth);

  // 3 physical brass pressure valves around the pedestal
  for (let i = 0; i < 3; i++) {
    const a = (i - 1) * 1.1;
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.032, 8, 16), brassMat);
    wheel.position.set(Math.sin(a) * 0.72, 1.02, Math.cos(a) * 0.72);
    wheel.rotation.y = a;
    group.add(wheel);
  }

  // Iron cage around the glowing crimson key relic
  for (let b = 0; b < 6; b++) {
    const ba = (b / 6) * Math.PI * 2;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.85, 6), ironMat);
    bar.position.set(Math.sin(ba) * 0.36, 1.4, Math.cos(ba) * 0.36);
    group.add(bar);
  }

  const core = new THREE.Mesh(new THREE.TorusKnotGeometry(0.14, 0.038, 32, 6), coreMat);
  core.position.y = 1.42;
  group.add(core);

  const light = new THREE.PointLight(0xff1428, 7.5, 12, 1.8);
  light.position.y = 1.85;
  group.add(light);

  return { group, light, core };
}

/** Wall-mounted electrical breaker box for unlocking the Boiler iron gate. */
export function createBreakerPanel(tex: HotelTextures): { group: THREE.Group; statusMat: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();
  const boxMat = new THREE.MeshStandardMaterial({ color: 0x2a2926, metalness: 0.75, roughness: 0.45 });
  const brassMat = new THREE.MeshStandardMaterial({ map: tex.brass.map, metalness: 0.88, roughness: 0.3 });
  const statusMat = new THREE.MeshStandardMaterial({
    color: 0xff2222,
    emissive: 0xff1624,
    emissiveIntensity: 2.2,
  });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.96, 0.24), boxMat);
  body.position.y = 1.55;
  group.add(body);

  for (let i = 0; i < 4; i++) {
    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.2, 0.1), brassMat);
    lever.position.set(-0.22 + i * 0.15, 1.5, 0.16);
    group.add(lever);
  }

  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), statusMat);
  lamp.position.set(0, 1.88, 0.14);
  group.add(lamp);

  return { group, statusMat };
}

/** Tall hiding wardrobe with smoothly swinging paneled doors. */
export function createWardrobe(tex: HotelTextures): { group: THREE.Group; leftDoor: THREE.Group; rightDoor: THREE.Group } {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ map: tex.wood.map, normalMap: tex.wood.normalMap, roughness: 0.68 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0b0706, roughness: 0.95 });

  const back = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.55, 0.12), darkMat);
  back.position.set(0, 1.275, -0.44);
  const leftW = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.55, 0.95), woodMat);
  leftW.position.set(-0.64, 1.275, 0);
  const rightW = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.55, 0.95), woodMat);
  rightW.position.set(0.64, 1.275, 0);
  const topW = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.18, 1.02), woodMat);
  topW.position.set(0, 2.55, 0);
  group.add(back, leftW, rightW, topW);

  const leftDoor = new THREE.Group();
  leftDoor.position.set(-0.58, 1.25, 0.44);
  const ldMesh = new THREE.Mesh(new THREE.BoxGeometry(0.56, 2.38, 0.08), woodMat);
  ldMesh.position.x = 0.28;
  leftDoor.add(ldMesh);

  const rightDoor = new THREE.Group();
  rightDoor.position.set(0.58, 1.25, 0.44);
  const rdMesh = new THREE.Mesh(new THREE.BoxGeometry(0.56, 2.38, 0.08), woodMat);
  rdMesh.position.x = -0.28;
  rightDoor.add(rdMesh);

  group.add(leftDoor, rightDoor);
  return { group, leftDoor, rightDoor };
}

/** Glowing flashlight battery pickup. */
export function createBatteryPickup(): THREE.Group {
  const group = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.065, 0.22, 12),
    new THREE.MeshStandardMaterial({ color: 0x262930, metalness: 0.7, roughness: 0.3 })
  );
  body.position.y = 0.15;
  const band = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.068, 0.08, 12),
    new THREE.MeshStandardMaterial({ color: 0xffc652, emissive: 0xffa629, emissiveIntensity: 1.5 })
  );
  band.position.y = 0.19;
  const tip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, 0.04, 8),
    new THREE.MeshStandardMaterial({ color: 0xd4d4d4, metalness: 0.9, roughness: 0.2 })
  );
  tip.position.y = 0.27;
  group.add(body, band, tip);
  return group;
}

/** Velvet vintage hotel sofa. */
export function createSofa(tex: HotelTextures): THREE.Group {
  const group = new THREE.Group();
  const velvet = new THREE.MeshStandardMaterial({ map: tex.carpet.map, roughness: 0.92, color: 0x6c141d });
  const wood = new THREE.MeshStandardMaterial({ map: tex.wood.map, roughness: 0.6 });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.45, 0.86), velvet);
  seat.position.y = 0.32;
  const back = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.72, 0.22), velvet);
  back.position.set(0, 0.76, -0.34);
  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.62, 0.86), wood);
  armL.position.set(-1.02, 0.46, 0);
  const armR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.62, 0.86), wood);
  armR.position.set(1.02, 0.46, 0);
  group.add(seat, back, armL, armR);
  return group;
}

/** Brass luggage trolley with aged leather suitcases. */
export function createLuggageCart(tex: HotelTextures): THREE.Group {
  const group = new THREE.Group();
  const brass = new THREE.MeshStandardMaterial({ map: tex.brass.map, metalness: 0.9, roughness: 0.3 });
  const leather = new THREE.MeshStandardMaterial({ color: 0x452216, roughness: 0.7 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.12, 0.72), brass);
  base.position.y = 0.22;
  const case1 = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.38), leather);
  case1.position.set(-0.18, 0.49, 0);
  const case2 = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.3, 0.3), new THREE.MeshStandardMaterial({ color: 0x5c301c, roughness: 0.75 }));
  case2.position.set(0.18, 0.43, 0.1);
  case2.rotation.y = 0.3;
  const arch = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.025, 8, 20, Math.PI), brass);
  arch.position.set(0, 1.48, 0);
  const poleL = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.26, 8), brass);
  poleL.position.set(-0.55, 0.85, 0);
  const poleR = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.26, 8), brass);
  poleR.position.set(0.55, 0.85, 0);
  group.add(base, case1, case2, arch, poleL, poleR);
  return group;
}

/** Dead potted fern / lobby palm for silhouette depth. */
export function createPottedPlant(tex: HotelTextures): THREE.Group {
  const group = new THREE.Group();
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.22, 0.56, 12), new THREE.MeshStandardMaterial({ map: tex.brass.map, roughness: 0.45, metalness: 0.75 }));
  pot.position.y = 0.28;
  group.add(pot);
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x262e1e, roughness: 0.88, side: THREE.DoubleSide });
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.92, 4), leafMat);
    leaf.position.set(Math.sin(a) * 0.24, 0.86, Math.cos(a) * 0.24);
    leaf.rotation.z = -Math.sin(a) * 0.65;
    leaf.rotation.x = Math.cos(a) * 0.65;
    group.add(leaf);
  }
  return group;
}

/** Industrial boiler steam pillar for the crimson wing. */
export function createPipePillar(): THREE.Group {
  const group = new THREE.Group();
  const rust = new THREE.MeshStandardMaterial({ color: 0x3b1f1b, metalness: 0.75, roughness: 0.62 });
  const main = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 4.2, 12), rust);
  main.position.y = 2.1;
  const collar1 = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.05, 8, 16), rust);
  collar1.rotation.x = Math.PI / 2;
  collar1.position.y = 1.2;
  const collar2 = collar1.clone();
  collar2.position.y = 2.8;
  group.add(main, collar1, collar2);
  return group;
}

/** Tall carved library bookcase. */
export function createBookcase(tex: HotelTextures): THREE.Group {
  const group = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ map: tex.wood.map, roughness: 0.68 });
  const front = new THREE.MeshStandardMaterial({ map: tex.bookcaseFront, roughness: 0.78 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.8, 3.2, 0.65), [wood, wood, wood, wood, front, wood]);
  body.position.y = 1.6;
  group.add(body);
  return group;
}

/** Ornate parchment lore note placed on floors/tables with soft warm shimmer. */
export function createNoteMesh(): THREE.Group {
  const group = new THREE.Group();
  const paper = new THREE.Mesh(
    new THREE.PlaneGeometry(0.42, 0.54),
    new THREE.MeshStandardMaterial({
      color: 0xe2d2b5,
      emissive: 0x6e5332,
      emissiveIntensity: 0.65,
      roughness: 0.85,
      side: THREE.DoubleSide,
    })
  );
  paper.rotation.x = -Math.PI / 2;
  paper.position.y = 0.04;
  group.add(paper);

  const glow = new THREE.Mesh(
    new THREE.RingGeometry(0.16, 0.22, 16),
    new THREE.MeshBasicMaterial({ color: 0xffc876, transparent: true, opacity: 0.35, side: THREE.DoubleSide })
  );
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = 0.03;
  group.add(glow);
  return group;
}

/** Composite pine tree with tapered bark trunk, root buttresses, and 4 layered canopy tiers. */
let cachedPineResources: {
  trunkGeo: THREE.CylinderGeometry;
  rootGeo: THREE.ConeGeometry;
  tierGeos: THREE.ConeGeometry[];
  needleDark: THREE.MeshLambertMaterial;
  needleMid: THREE.MeshLambertMaterial;
} | null = null;
let cachedPineBarkMat: THREE.MeshLambertMaterial | null = null;
let cachedPineBarkTex: THREE.Texture | null = null;

export function createPineTree(tex: HotelTextures, scale = 1): THREE.Group {
  const group = new THREE.Group();
  if (!cachedPineResources) {
    cachedPineResources = {
      trunkGeo: new THREE.CylinderGeometry(0.16, 0.32, 3.8, 6),
      rootGeo: new THREE.ConeGeometry(0.16, 0.85, 4),
      tierGeos: [
        new THREE.ConeGeometry(2.25, 2.7, 7),
        new THREE.ConeGeometry(1.85, 2.4, 7),
        new THREE.ConeGeometry(1.38, 2.1, 7),
        new THREE.ConeGeometry(0.88, 1.8, 6),
      ],
      needleDark: new THREE.MeshLambertMaterial({ color: 0x1a2e1d }),
      needleMid: new THREE.MeshLambertMaterial({ color: 0x243d28 }),
    };
  }
  if (!cachedPineBarkMat || cachedPineBarkTex !== tex.bark.map) {
    cachedPineBarkTex = tex.bark.map;
    cachedPineBarkMat = new THREE.MeshLambertMaterial({
      map: tex.bark.map,
    });
  }

  const trunk = new THREE.Mesh(cachedPineResources.trunkGeo, cachedPineBarkMat);
  trunk.position.y = 1.9;
  group.add(trunk);

  // Subtle roots for grounded contact
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const root = new THREE.Mesh(cachedPineResources.rootGeo, cachedPineBarkMat);
    root.position.set(Math.sin(a) * 0.26, 0.22, Math.cos(a) * 0.26);
    root.rotation.z = -Math.sin(a) * 0.85;
    root.rotation.x = Math.cos(a) * 0.85;
    group.add(root);
  }

  const tierY = [2.9, 4.5, 6.0, 7.3];
  tierY.forEach((y, idx) => {
    const cone = new THREE.Mesh(
      cachedPineResources!.tierGeos[idx],
      idx % 2 === 0 ? cachedPineResources!.needleDark : cachedPineResources!.needleMid,
    );
    cone.position.y = y;
    cone.rotation.y = idx * 0.7;
    group.add(cone);
  });

  group.scale.setScalar(scale);
  return group;
}

/** Collectible wooden plank for rebuilding the hotel suspension bridge. */
export function createWoodPlankPickup(tex: HotelTextures): THREE.Group {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    map: tex.wood.map,
    color: 0xb58453,
    emissive: 0x6b3e16,
    emissiveIntensity: 0.85,
    roughness: 0.78,
  });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x3d3632, metalness: 0.75, roughness: 0.5 });

  const b1 = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.11, 0.36), woodMat);
  b1.position.set(0, 0.08, 0);
  b1.rotation.y = 0.06;
  const b2 = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.09, 0.3), woodMat);
  b2.position.set(0.06, 0.19, 0.04);
  b2.rotation.y = -0.14;
  group.add(b1, b2);

  [-0.58, 0.58].forEach((nx) => {
    const nail = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.04, 6), ironMat);
    nail.position.set(nx, 0.24, 0.04);
    group.add(nail);
  });

  const halo = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.76, 18),
    new THREE.MeshBasicMaterial({ color: 0xf4b662, transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false })
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.03;
  group.add(halo);

  return group;
}

/** Collectible coiled hemp rope for rebuilding the suspension bridge. */
export function createRopePickup(tex: HotelTextures): THREE.Group {
  const group = new THREE.Group();
  const ropeMat = new THREE.MeshStandardMaterial({
    color: 0xc8a974,
    emissive: 0x385c6b,
    emissiveIntensity: 0.85,
    roughness: 0.9,
  });
  const woodMat = new THREE.MeshStandardMaterial({ map: tex.wood.map, roughness: 0.75 });

  const spool = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.42, 8), woodMat);
  spool.position.y = 0.21;
  group.add(spool);

  for (let i = 0; i < 4; i++) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.32 - i * 0.015, 0.055, 6, 16), ropeMat);
    coil.rotation.x = Math.PI / 2;
    coil.position.y = 0.08 + i * 0.085;
    group.add(coil);
  }

  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.62, 6), ropeMat);
  tail.rotation.z = Math.PI / 2;
  tail.position.set(0.45, 0.06, 0.18);
  tail.rotation.y = 0.4;
  group.add(tail);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.46, 0.66, 18),
    new THREE.MeshBasicMaterial({ color: 0x8de0f7, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.03;
  group.add(ring);

  return group;
}

/** Timber forest lantern post casting warm pools along the trail. */
export function createForestLanternPost(tex: HotelTextures, color = 0xffb35c, intensity = 12): { group: THREE.Group; light: THREE.PointLight } {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ map: tex.bark.map, roughness: 0.9 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x221e1c, metalness: 0.85, roughness: 0.42 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xffe4ad, emissive: color, emissiveIntensity: 3.0, roughness: 0.15 });

  const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.2, 0.18), woodMat);
  post.position.y = 1.6;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.88), woodMat);
  arm.position.set(0, 3.0, 0.34);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.18, 6), ironMat);
  cap.position.set(0, 2.75, 0.72);
  const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.22), glassMat);
  bulb.position.set(0, 2.54, 0.72);
  group.add(post, arm, cap, bulb);

  const light = new THREE.PointLight(color, intensity, 22, 1.6);
  light.position.set(0, 2.5, 0.72);
  group.add(light);

  return { group, light };
}

/** Stone-ring forest campfire with crossed logs and warm ember light. */
export function createCampfire(tex: HotelTextures): { group: THREE.Group; light: THREE.PointLight } {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ map: tex.stone.map, roughness: 0.95 });
  const logMat = new THREE.MeshStandardMaterial({ map: tex.bark.map, color: 0x291a10, roughness: 0.92 });
  const flameMat = new THREE.MeshStandardMaterial({ color: 0xffc668, emissive: 0xff5a18, emissiveIntensity: 3.4 });

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), stoneMat);
    rock.position.set(Math.sin(a) * 0.72, 0.14, Math.cos(a) * 0.72);
    rock.scale.set(1.2, 0.72, 1.0);
    group.add(rock);
  }
  for (let i = 0; i < 3; i++) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.15, 7), logMat);
    log.rotation.z = Math.PI / 2;
    log.rotation.y = (i / 3) * Math.PI;
    log.position.y = 0.15;
    group.add(log);
  }
  const flame1 = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.78, 7), flameMat);
  flame1.position.y = 0.5;
  const flame2 = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.55, 6), flameMat);
  flame2.position.set(0.12, 0.42, -0.06);
  group.add(flame1, flame2);

  const light = new THREE.PointLight(0xff7d30, 18, 22, 1.6);
  light.position.y = 1.1;
  group.add(light);

  return { group, light };
}

/** Abandoned timber ranger shelter / woodcutter cabin landmark in the forest. */
export function createCabinRuins(tex: HotelTextures): THREE.Group {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ map: tex.wood.map, roughness: 0.88, color: 0x5c4230 });
  const roofMat = new THREE.MeshStandardMaterial({ map: tex.stone.map, color: 0x26201c, roughness: 0.94 });

  const floor = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.24, 4.6), woodMat);
  floor.position.y = 0.12;
  const backW = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.1, 0.26), woodMat);
  backW.position.set(0, 1.65, -2.17);
  const leftW = new THREE.Mesh(new THREE.BoxGeometry(0.26, 3.1, 4.6), woodMat);
  leftW.position.set(-2.67, 1.65, 0);
  const rightW = new THREE.Mesh(new THREE.BoxGeometry(0.26, 3.1, 4.6), woodMat);
  rightW.position.set(2.67, 1.65, 0);
  const roofL = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.2, 5.4), roofMat);
  roofL.position.set(-1.35, 3.55, 0);
  roofL.rotation.z = 0.36;
  const roofR = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.2, 5.4), roofMat);
  roofR.position.set(1.35, 3.55, 0);
  roofR.rotation.z = -0.36;
  const beam = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.22, 0.22), woodMat);
  beam.position.set(0, 2.95, 2.15);

  group.add(floor, backW, leftW, rightW, roofL, roofR, beam);
  return group;
}

/** Surveillance room CCTV console with 6 glowing retro CRT monitors. */
export function createCctvConsole(tex: HotelTextures): { group: THREE.Group; light: THREE.PointLight } {
  const group = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x1e2324, metalness: 0.78, roughness: 0.42 });
  const deskMat = new THREE.MeshStandardMaterial({ map: tex.wood.map, color: 0x3b281c, roughness: 0.7 });
  const ledGreen = new THREE.MeshStandardMaterial({ color: 0x52eb94, emissive: 0x2fd874, emissiveIntensity: 2.2 });
  const ledRed = new THREE.MeshStandardMaterial({ color: 0xff4b56, emissive: 0xe61f2d, emissiveIntensity: 2.2 });

  const desk = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.14, 1.25), deskMat);
  desk.position.y = 0.88;
  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.86, 1.05), steelMat);
  legL.position.set(-2.05, 0.43, 0);
  const legR = legL.clone();
  legR.position.x = 2.05;
  const riser = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.14, 0.6), steelMat);
  riser.position.set(0, 0.99, -0.25);
  group.add(desk, legL, legR, riser);

  // 2x3 bank of retro CRT monitors with procedural green phosphor camera textures
  for (let i = 0; i < 6; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const mx = (col - 1) * 1.28;
    const my = 1.48 + row * 0.82;
    const casing = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.72, 0.56), steelMat);
    casing.position.set(mx, my, -0.24);
    const screenTex = tex.cctvScreens[i % tex.cctvScreens.length];
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.96, 0.56),
      new THREE.MeshStandardMaterial({
        map: screenTex,
        emissiveMap: screenTex,
        emissive: 0x6dffac,
        emissiveIntensity: 1.05,
        roughness: 0.12,
      })
    );
    screen.position.set(mx, my, 0.048);
    group.add(casing, screen);
  }

  // Control keyboard & indicator LEDs
  const panel = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 0.44), steelMat);
  panel.position.set(0, 0.99, 0.25);
  panel.rotation.x = 0.14;
  group.add(panel);
  for (let k = 0; k < 5; k++) {
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.05), k === 2 ? ledRed : ledGreen);
    led.position.set(-0.5 + k * 0.25, 1.04, 0.2);
    group.add(led);
  }

  const light = new THREE.PointLight(0x64d692, 6.2, 11, 1.7);
  light.position.set(0, 2.0, 0.9);
  group.add(light);

  return { group, light };
}

/** Tall dark metal server/tape rack for the Camera Room. */
export function createServerRack(): THREE.Group {
  const group = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: 0x161a1c, metalness: 0.82, roughness: 0.45 });
  const ledG = new THREE.MeshStandardMaterial({ color: 0x4de68a, emissive: 0x2ec86c, emissiveIntensity: 2.0 });
  const ledA = new THREE.MeshStandardMaterial({ color: 0xffb347, emissive: 0xe68a22, emissiveIntensity: 1.8 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.92, 2.55, 0.72), metal);
  body.position.y = 1.275;
  group.add(body);
  for (let r = 0; r < 6; r++) {
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.24, 0.05), new THREE.MeshStandardMaterial({ color: 0x242b2e, metalness: 0.65, roughness: 0.5 }));
    slot.position.set(0, 0.4 + r * 0.36, 0.365);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.04), r % 3 === 0 ? ledA : ledG);
    led.position.set(0.28, 0.4 + r * 0.36, 0.39);
    group.add(slot, led);
  }
  return group;
}

/** Warehouse storage shelving unit loaded with crates and trunks. */
export function createStorageShelf(tex: HotelTextures): THREE.Group {
  const group = new THREE.Group();
  const iron = new THREE.MeshStandardMaterial({ color: 0x292524, metalness: 0.78, roughness: 0.55 });
  const wood = new THREE.MeshStandardMaterial({ map: tex.wood.map, roughness: 0.82 });
  const crateMat = new THREE.MeshStandardMaterial({ map: tex.wood.map, color: 0x7b5636, roughness: 0.88 });
  const clothMat = new THREE.MeshStandardMaterial({ color: 0x5c5349, roughness: 0.96 });

  [-1.15, 1.15].forEach((px) => {
    [-0.35, 0.35].forEach((pz) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.8, 0.08), iron);
      post.position.set(px, 1.4, pz);
      group.add(post);
    });
  });

  [0.2, 1.05, 1.9, 2.7].forEach((sy, idx) => {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.07, 0.82), wood);
    shelf.position.y = sy;
    group.add(shelf);
    if (idx < 3) {
      const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.54, 0.58), idx === 1 ? clothMat : crateMat);
      c1.position.set(-0.55 + (idx % 2) * 0.2, sy + 0.31, 0);
      c1.rotation.y = (idx - 1) * 0.14;
      const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.44, 0.5), crateMat);
      c2.position.set(0.55, sy + 0.26, 0.04);
      group.add(c1, c2);
    }
  });
  return group;
}

/** Marble sculpture pedestal with bronze abstract bust for the Upper Gallery. */
export function createGalleryPedestal(tex: HotelTextures, seed = 0): THREE.Group {
  const group = new THREE.Group();
  const marble = new THREE.MeshStandardMaterial({ map: tex.marble.map, roughness: 0.28, metalness: 0.08 });
  const bronze = new THREE.MeshStandardMaterial({ map: tex.brass.map, metalness: 0.92, roughness: 0.26 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.16, 0.88), marble);
  base.position.y = 0.08;
  const col = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.15, 0.62), marble);
  col.position.y = 0.72;
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.1, 0.76), marble);
  cap.position.y = 1.34;
  const sculpture =
    seed % 2 === 0
      ? new THREE.Mesh(new THREE.TorusKnotGeometry(0.24, 0.068, 40, 8), bronze)
      : new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 1), bronze);
  sculpture.position.y = 1.84;
  group.add(base, col, cap, sculpture);
  return group;
}

/** Vintage luxury hotel bed for the Upper Residences. */
export function createVintageBed(tex: HotelTextures): THREE.Group {
  const group = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ map: tex.wood.map, roughness: 0.62 });
  const sheet = new THREE.MeshStandardMaterial({ color: 0xd8cbb8, roughness: 0.9 });
  const quilt = new THREE.MeshStandardMaterial({ map: tex.carpet.map, color: 0x6b151e, roughness: 0.94 });

  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.34, 2.25), wood);
  frame.position.y = 0.28;
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.26, 2.1), sheet);
  mattress.position.y = 0.56;
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.12, 1.35), quilt);
  blanket.position.set(0, 0.7, 0.34);
  const headboard = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.35, 0.14), wood);
  headboard.position.set(0, 0.88, -1.08);
  const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.42), sheet);
  p1.position.set(-0.4, 0.74, -0.72);
  const p2 = p1.clone();
  p2.position.x = 0.4;

  group.add(frame, mattress, blanket, headboard, p1, p2);
  return group;
}

/** Ornate standing oval brass mirror for the Closet / Dressing Room. */
export function createStandingMirror(tex: HotelTextures): THREE.Group {
  const group = new THREE.Group();
  const brass = new THREE.MeshStandardMaterial({ map: tex.brass.map, metalness: 0.92, roughness: 0.22 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x7c8694, metalness: 0.98, roughness: 0.08 });

  const baseL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.55), brass);
  baseL.position.set(-0.45, 0.05, 0);
  const baseR = baseL.clone();
  baseR.position.x = 0.45;
  const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.55, 8), brass);
  postL.position.set(-0.45, 0.82, 0);
  const postR = postL.clone();
  postR.position.x = 0.45;
  const frame = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.035, 8, 28), brass);
  frame.scale.set(0.95, 1.55, 1);
  frame.position.y = 1.15;
  const pane = new THREE.Mesh(new THREE.CircleGeometry(0.36, 24), glass);
  pane.scale.set(0.95, 1.55, 1);
  pane.position.set(0, 1.15, 0.02);
  group.add(baseL, baseR, postL, postR, frame, pane);
  return group;
}

/** Vintage writing desk with warm banker lamp for Suites & Secret Room. */
export function createWritingDesk(tex: HotelTextures): THREE.Group {
  const group = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ map: tex.wood.map, roughness: 0.6 });
  const brass = new THREE.MeshStandardMaterial({ map: tex.brass.map, metalness: 0.9, roughness: 0.28 });
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.08, 0.78), wood);
  top.position.y = 0.78;
  const leg1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.76, 0.66), wood);
  leg1.position.set(-0.65, 0.38, 0);
  const leg2 = leg1.clone();
  leg2.position.x = 0.65;
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.26, 8), brass);
  lampBase.position.set(0.45, 0.95, -0.15);
  const shade = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 0.18, 10),
    new THREE.MeshStandardMaterial({ color: 0xffd185, emissive: 0xffa642, emissiveIntensity: 1.6 })
  );
  shade.position.set(0.45, 1.12, -0.15);
  group.add(top, leg1, leg2, lampBase, shade);
  return group;
}

export interface ListenerRig {
  group: THREE.Group;
  pelvis: THREE.Group;
  torso: THREE.Group;
  neck: THREE.Group;
  head: THREE.Group;
  jaw: THREE.Group;
  leftEar: THREE.Group;
  rightEar: THREE.Group;
  earRings: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number }[];
  leftShoulder: THREE.Group;
  rightShoulder: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftForearm: THREE.Group;
  rightForearm: THREE.Group;
  leftHand: THREE.Group;
  rightHand: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftShin: THREE.Group;
  rightShin: THREE.Group;
  chestCore: THREE.Mesh;
  chestMat: THREE.MeshStandardMaterial;
  earGlowMat: THREE.MeshStandardMaterial;
  throatMat: THREE.MeshStandardMaterial;
  chestLight: THREE.PointLight;
  shroudStrips: THREE.Mesh[];
  dorsalSpines: THREE.Mesh[];
  contactShadow: THREE.Mesh;
}

interface ListenerProceduralTextures {
  fleshMap: THREE.CanvasTexture;
  fleshBump: THREE.CanvasTexture;
  boneMap: THREE.CanvasTexture;
  earMap: THREE.CanvasTexture;
  shroudMap: THREE.CanvasTexture;
  shadowMap: THREE.CanvasTexture;
}

function makeSeededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createListenerTextures(): ListenerProceduralTextures {
  const rand = makeSeededRand(7331);

  // 1. Sickly pale scarred flesh albedo + matching bump map (subdermal veins, bruises, pores)
  const fleshCanvas = document.createElement('canvas');
  fleshCanvas.width = 256;
  fleshCanvas.height = 256;
  const fctx = fleshCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 256;
  bumpCanvas.height = 256;
  const bctx = bumpCanvas.getContext('2d')!;

  fctx.fillStyle = '#8b7b73';
  fctx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 256, 256);

  // Bruised mottling
  for (let i = 0; i < 65; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 14 + rand() * 38;
    const g = fctx.createRadialGradient(x, y, 2, x, y, r);
    const tone = rand() < 0.45 ? 'rgba(72, 34, 42, 0.22)' : rand() < 0.78 ? 'rgba(166, 150, 140, 0.16)' : 'rgba(54, 42, 46, 0.20)';
    g.addColorStop(0, tone);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    fctx.fillStyle = g;
    fctx.beginPath();
    fctx.arc(x, y, r, 0, Math.PI * 2);
    fctx.fill();
  }

  // Branching subdermal capillaries
  for (let v = 0; v < 26; v++) {
    let x = rand() * 256;
    let y = rand() * 256;
    let ang = rand() * Math.PI * 2;
    const steps = 12 + Math.floor(rand() * 14);
    const width = 0.8 + rand() * 1.6;
    fctx.strokeStyle = rand() < 0.6 ? 'rgba(92, 22, 32, 0.45)' : 'rgba(58, 30, 48, 0.36)';
    fctx.lineWidth = width;
    fctx.beginPath();
    fctx.moveTo(x, y);
    bctx.strokeStyle = 'rgba(210, 210, 210, 0.32)';
    bctx.lineWidth = width + 0.8;
    bctx.beginPath();
    bctx.moveTo(x, y);
    for (let s = 0; s < steps; s++) {
      ang += (rand() - 0.5) * 0.9;
      x += Math.cos(ang) * 7;
      y += Math.sin(ang) * 7;
      fctx.lineTo(x, y);
      bctx.lineTo(x, y);
    }
    fctx.stroke();
    bctx.stroke();
  }

  // Fine pores & stretched creases
  for (let i = 0; i < 420; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const a = 0.08 + rand() * 0.14;
    fctx.fillStyle = rand() < 0.5 ? `rgba(38,24,24,${a})` : `rgba(212,198,186,${a * 0.7})`;
    fctx.fillRect(x, y, 1.5, 1.5 + rand() * 3);
    bctx.fillStyle = rand() < 0.5 ? 'rgba(40,40,40,0.35)' : 'rgba(220,220,220,0.22)';
    bctx.fillRect(x, y, 1.5, 2.5);
  }

  const fleshMap = new THREE.CanvasTexture(fleshCanvas);
  fleshMap.colorSpace = THREE.SRGBColorSpace;
  fleshMap.wrapS = fleshMap.wrapT = THREE.RepeatWrapping;

  const fleshBump = new THREE.CanvasTexture(bumpCanvas);
  fleshBump.wrapS = fleshBump.wrapT = THREE.RepeatWrapping;

  // 2. Bleached aged bone texture (vertical striations + marrow cracks)
  const boneCanvas = document.createElement('canvas');
  boneCanvas.width = 256;
  boneCanvas.height = 256;
  const boctx = boneCanvas.getContext('2d')!;
  boctx.fillStyle = '#c8bca9';
  boctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 160; i++) {
    const x = rand() * 256;
    boctx.strokeStyle = rand() < 0.6 ? 'rgba(84, 66, 52, 0.16)' : 'rgba(235, 226, 210, 0.2)';
    boctx.lineWidth = 0.8 + rand() * 1.4;
    boctx.beginPath();
    boctx.moveTo(x, 0);
    boctx.lineTo(x + (rand() - 0.5) * 8, 256);
    boctx.stroke();
  }
  for (let i = 0; i < 36; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 10 + rand() * 28;
    const g = boctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, 'rgba(62, 42, 34, 0.22)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    boctx.fillStyle = g;
    boctx.beginPath();
    boctx.arc(x, y, r, 0, Math.PI * 2);
    boctx.fill();
  }
  const boneMap = new THREE.CanvasTexture(boneCanvas);
  boneMap.colorSpace = THREE.SRGBColorSpace;
  boneMap.wrapS = boneMap.wrapT = THREE.RepeatWrapping;

  // 3. Acoustic tympanic inner-ear membrane (concentric radial ripples + dark cochlear spiral)
  const earCanvas = document.createElement('canvas');
  earCanvas.width = 256;
  earCanvas.height = 256;
  const ectx = earCanvas.getContext('2d')!;
  const eg = ectx.createRadialGradient(128, 128, 6, 128, 128, 128);
  eg.addColorStop(0, '#120306');
  eg.addColorStop(0.22, '#690918');
  eg.addColorStop(0.45, '#d62839');
  eg.addColorStop(0.7, '#e89e78');
  eg.addColorStop(1, '#4a1b22');
  ectx.fillStyle = eg;
  ectx.fillRect(0, 0, 256, 256);

  // Concentric acoustic ridges
  for (let r = 18; r <= 122; r += 11) {
    ectx.strokeStyle = r % 22 === 0 ? 'rgba(255, 195, 175, 0.42)' : 'rgba(28, 4, 8, 0.45)';
    ectx.lineWidth = 2.2;
    ectx.beginPath();
    ectx.arc(128, 128, r, 0, Math.PI * 2);
    ectx.stroke();
  }
  // Radial blood-vein striations
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2 + rand() * 0.1;
    ectx.strokeStyle = 'rgba(42, 6, 12, 0.45)';
    ectx.lineWidth = 1.6;
    ectx.beginPath();
    ectx.moveTo(128 + Math.cos(a) * 16, 128 + Math.sin(a) * 16);
    ectx.lineTo(128 + Math.cos(a + 0.08) * 124, 128 + Math.sin(a + 0.08) * 124);
    ectx.stroke();
  }
  const earMap = new THREE.CanvasTexture(earCanvas);
  earMap.colorSpace = THREE.SRGBColorSpace;

  // 4. Rotting tattered burial shroud cloth texture
  const shroudCanvas = document.createElement('canvas');
  shroudCanvas.width = 128;
  shroudCanvas.height = 256;
  const sctx = shroudCanvas.getContext('2d')!;
  const sg = sctx.createLinearGradient(0, 0, 0, 256);
  sg.addColorStop(0, '#1e1918');
  sg.addColorStop(0.65, '#130e0f');
  sg.addColorStop(1, '#2d0c12');
  sctx.fillStyle = sg;
  sctx.fillRect(0, 0, 128, 256);
  for (let y = 0; y < 256; y += 3) {
    sctx.fillStyle = `rgba(90, 78, 70, ${0.06 + rand() * 0.08})`;
    sctx.fillRect(0, y, 128, 1);
  }
  for (let x = 0; x < 128; x += 4) {
    sctx.fillStyle = `rgba(10, 6, 6, ${0.15 + rand() * 0.12})`;
    sctx.fillRect(x, 0, 1, 256);
  }
  // Ragged tears near bottom edge
  sctx.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 12; i++) {
    const x = (i / 12) * 128 + rand() * 8;
    const h = 14 + rand() * 34;
    sctx.beginPath();
    sctx.moveTo(x - 4, 256);
    sctx.lineTo(x + (rand() - 0.5) * 4, 256 - h);
    sctx.lineTo(x + 5, 256);
    sctx.closePath();
    sctx.fill();
  }
  sctx.globalCompositeOperation = 'source-over';
  const shroudMap = new THREE.CanvasTexture(shroudCanvas);
  shroudMap.colorSpace = THREE.SRGBColorSpace;

  // 5. Soft feathered radial contact shadow
  const shCanvas = document.createElement('canvas');
  shCanvas.width = 128;
  shCanvas.height = 128;
  const shctx = shCanvas.getContext('2d')!;
  const shg = shctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  shg.addColorStop(0, 'rgba(0,0,0,0.72)');
  shg.addColorStop(0.55, 'rgba(0,0,0,0.34)');
  shg.addColorStop(1, 'rgba(0,0,0,0)');
  shctx.fillStyle = shg;
  shctx.fillRect(0, 0, 128, 128);
  const shadowMap = new THREE.CanvasTexture(shCanvas);

  return { fleshMap, fleshBump, boneMap, earMap, shroudMap, shadowMap };
}

/**
 * Remastered blind eyeless acoustic hunter ("El Oyente sin Ojos") strictly patrolling Floor 2.
 * Sculpted anatomical pale-flesh silhouette with stitched empty eye hollows, oversized twin
 * sonar ear cavities with echoing crimson rings, exposed curved ribcage & beating arterial heart,
 * dorsal vertebrae spines, unhinging fanged jaw, elongated 4-fingered clawed arms, splayed
 * digitigrade feet, and tattered swaying burial shroud.
 */
export function createEyelessListenerMonster(tex: HotelTextures): ListenerRig {
  const lt = createListenerTextures();
  const group = new THREE.Group();

  // High-contrast PBR materials (roughness delta >= 0.25 between adjacent surfaces)
  const fleshMat = new THREE.MeshStandardMaterial({
    color: 0xa29088,
    map: lt.fleshMap,
    bumpMap: lt.fleshBump,
    bumpScale: 0.032,
    roughness: 0.72,
    metalness: 0.04,
  });

  const bruisedFleshMat = new THREE.MeshStandardMaterial({
    color: 0x5c4244,
    map: lt.fleshMap,
    bumpMap: lt.fleshBump,
    bumpScale: 0.025,
    roughness: 0.62,
    metalness: 0.06,
  });

  const sinewMat = new THREE.MeshStandardMaterial({
    color: 0x4c1018,
    roughness: 0.26,
    metalness: 0.08,
    emissive: 0x1a0306,
    emissiveIntensity: 0.4,
  });

  const boneMat = new THREE.MeshStandardMaterial({
    color: 0xd8cbb6,
    map: lt.boneMap,
    roughness: 0.44,
    metalness: 0.05,
  });

  const toothMat = new THREE.MeshStandardMaterial({
    color: 0xeae0cb,
    roughness: 0.28,
    metalness: 0.04,
  });

  const clawMat = new THREE.MeshStandardMaterial({
    color: 0x1e1516,
    roughness: 0.22,
    metalness: 0.36,
  });

  const stitchMat = new THREE.MeshStandardMaterial({
    color: 0x1c1213,
    roughness: 0.85,
  });

  const shroudMat = new THREE.MeshStandardMaterial({
    map: lt.shroudMap,
    roughness: 0.96,
    metalness: 0.0,
    transparent: true,
    alphaTest: 0.25,
    side: THREE.DoubleSide,
  });

  const earGlowMat = new THREE.MeshStandardMaterial({
    color: 0xf4d2bc,
    map: lt.earMap,
    emissive: 0xc91e34,
    emissiveMap: lt.earMap,
    emissiveIntensity: 0.9,
    roughness: 0.28,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });

  const throatMat = new THREE.MeshStandardMaterial({
    color: 0x260509,
    emissive: 0x700c18,
    emissiveIntensity: 0.55,
    roughness: 0.22,
    side: THREE.DoubleSide,
  });

  const chestMat = new THREE.MeshStandardMaterial({
    color: 0xff707e,
    emissive: 0xe61932,
    emissiveIntensity: 2.2,
    roughness: 0.2,
    metalness: 0.1,
  });

  // Grounding contact shadow disc flush on Floor 2
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.55, 1.55),
    new THREE.MeshBasicMaterial({
      map: lt.shadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.025;
  group.add(contactShadow);

  // --- PELVIS & HIP GIRDLE ---
  const pelvis = new THREE.Group();
  pelvis.position.y = 1.06;
  group.add(pelvis);

  const hipGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.08, -0.11),
      new THREE.Vector2(0.18, -0.05),
      new THREE.Vector2(0.22, 0.05),
      new THREE.Vector2(0.15, 0.13),
      new THREE.Vector2(0.11, 0.17),
    ],
    14
  );
  const hipMesh = new THREE.Mesh(hipGeo, bruisedFleshMat);
  hipMesh.scale.set(1.08, 1.0, 0.78);
  pelvis.add(hipMesh);

  // Flared exposed iliac hip crests
  [-1, 1].forEach((side) => {
    const crest = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 6, 12, Math.PI * 0.9), boneMat);
    crest.position.set(side * 0.17, 0.06, 0.04);
    crest.rotation.set(0.35, side * 0.65, side * 0.45);
    pelvis.add(crest);
  });

  // --- ELONGATED HUNCHED TORSO, RIB CAGE & ARTERIAL HEART ---
  const torso = new THREE.Group();
  torso.position.set(0, 0.12, 0.0);
  pelvis.add(torso);

  // Gaunt emaciated waist tapered upward into flared chest
  const abdomenGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.12, 0.0),
      new THREE.Vector2(0.1, 0.18),
      new THREE.Vector2(0.13, 0.34),
      new THREE.Vector2(0.22, 0.56),
      new THREE.Vector2(0.24, 0.72),
      new THREE.Vector2(0.14, 0.84),
    ],
    16
  );
  const abdomen = new THREE.Mesh(abdomenGeo, fleshMat);
  abdomen.scale.set(1.0, 1.0, 0.74);
  abdomen.position.set(0, -0.02, -0.02);
  abdomen.rotation.x = 0.16;
  torso.add(abdomen);

  // Hunched dorsal spine column (curved TubeGeometry)
  const spineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.04, -0.1),
    new THREE.Vector3(0, 0.24, -0.15),
    new THREE.Vector3(0, 0.52, -0.17),
    new THREE.Vector3(0, 0.76, -0.08),
    new THREE.Vector3(0, 0.92, 0.06),
  ]);
  const spineMesh = new THREE.Mesh(new THREE.TubeGeometry(spineCurve, 18, 0.055, 8, false), boneMat);
  torso.add(spineMesh);

  // Jagged exposed dorsal vertebrae fins marching up the hunched back
  const dorsalSpines: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) {
    const t = i / 7;
    const p = spineCurve.getPoint(t);
    const tangent = spineCurve.getTangent(t);
    const spikeLen = 0.09 + Math.sin(t * Math.PI) * 0.11;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.026, spikeLen, 6), boneMat);
    spike.position.set(0, p.y + 0.01, p.z - 0.065);
    spike.rotation.x = -Math.PI * 0.58 - tangent.z * 0.5;
    torso.add(spike);
    dorsalSpines.push(spike);
  }

  // 6 pairs of curved open anatomical ribs wrapping around the dark chest cavity
  const chestVoid = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), throatMat);
  chestVoid.scale.set(1.0, 1.35, 0.75);
  chestVoid.position.set(0, 0.54, 0.08);
  torso.add(chestVoid);

  for (let i = 0; i < 6; i++) {
    const ty = 0.26 + i * 0.088;
    const spread = 0.16 + Math.sin((i / 5) * Math.PI) * 0.08;
    const openAngle = i >= 2 && i <= 4 ? 0.58 : 0.35; // split open sternum around beating heart!
    [-1, 1].forEach((side) => {
      const ribCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, ty + 0.02, -0.14),
        new THREE.Vector3(side * (spread * 0.92), ty + 0.03, -0.06),
        new THREE.Vector3(side * spread, ty - 0.01, 0.09),
        new THREE.Vector3(side * (openAngle * 0.22), ty - 0.04, 0.185),
      ]);
      const rib = new THREE.Mesh(new THREE.TubeGeometry(ribCurve, 10, 0.016, 6, false), boneMat);
      torso.add(rib);
    });
  }

  // Prominent clavicles (collarbones) & protruding shoulder scapulae
  [-1, 1].forEach((side) => {
    const clavCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.03, 0.78, 0.15),
      new THREE.Vector3(side * 0.18, 0.81, 0.12),
      new THREE.Vector3(side * 0.33, 0.76, 0.03),
    ]);
    torso.add(new THREE.Mesh(new THREE.TubeGeometry(clavCurve, 8, 0.022, 6, false), boneMat));

    const scapula = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.03), boneMat);
    scapula.position.set(side * 0.19, 0.68, -0.16);
    scapula.rotation.set(-0.22, side * -0.45, side * 0.25);
    torso.add(scapula);
  });

  // Throbbing exposed acoustic heart nested inside the split sternum + arterial tendrils
  const chestCore = new THREE.Mesh(new THREE.IcosahedronGeometry(0.088, 1), chestMat);
  chestCore.scale.set(0.92, 1.22, 0.92);
  chestCore.position.set(0, 0.52, 0.12);
  torso.add(chestCore);

  // Arterial sinew tendrils linking heart to throat & shoulders
  [-1, 1].forEach((side) => {
    const artery = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.04, 0.56, 0.12),
      new THREE.Vector3(side * 0.13, 0.68, 0.13),
      new THREE.Vector3(side * 0.24, 0.75, 0.06),
    ]);
    torso.add(new THREE.Mesh(new THREE.TubeGeometry(artery, 8, 0.014, 5, false), sinewMat));

    const jugular = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.04, 0.56, 0.11),
      new THREE.Vector3(side * 0.07, 0.76, 0.12),
      new THREE.Vector3(side * 0.06, 0.92, 0.14),
    ]);
    torso.add(new THREE.Mesh(new THREE.TubeGeometry(jugular, 8, 0.013, 5, false), sinewMat));
  });

  // Properly attached chest PointLight (previously orphaned and never added to scene!)
  const chestLight = new THREE.PointLight(0xe01c35, 0, 9.5, 2.0);
  chestLight.position.set(0, 0.54, 0.42);
  torso.add(chestLight);

  // Tattered multi-strip curved funeral shroud hanging from shoulders and waist
  const shroudStrips: THREE.Mesh[] = [];
  const stripSpecs = [
    { x: -0.24, y: 0.74, z: -0.14, w: 0.22, h: 1.18, ry: -0.25 },
    { x: -0.09, y: 0.76, z: -0.19, w: 0.24, h: 1.32, ry: -0.06 },
    { x: 0.09, y: 0.76, z: -0.19, w: 0.24, h: 1.28, ry: 0.08 },
    { x: 0.24, y: 0.74, z: -0.14, w: 0.22, h: 1.12, ry: 0.28 },
    { x: -0.16, y: 0.18, z: 0.13, w: 0.17, h: 0.76, ry: -0.28 },
    { x: 0.16, y: 0.18, z: 0.13, w: 0.17, h: 0.72, ry: 0.28 },
  ];
  stripSpecs.forEach((spec, idx) => {
    const geo = new THREE.PlaneGeometry(spec.w, spec.h, 2, 6);
    // Anchor strip at top edge so rotation.x swings naturally from shoulder/waist
    geo.translate(0, -spec.h / 2, 0);
    const posAttr = geo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const py = posAttr.getY(i);
      const frac = Math.min(1, Math.abs(py) / spec.h);
      const wave = Math.sin(frac * 4.2 + idx * 1.1) * 0.045 * frac;
      posAttr.setZ(i, wave);
      posAttr.setX(i, posAttr.getX(i) * (1.0 - frac * 0.22));
    }
    geo.computeVertexNormals();
    const strip = new THREE.Mesh(geo, shroudMat);
    strip.position.set(spec.x, spec.y, spec.z);
    strip.rotation.set(spec.z < 0 ? 0.18 : -0.08, spec.ry, 0);
    torso.add(strip);
    shroudStrips.push(strip);
  });

  // --- SINEWY NECK ---
  const neck = new THREE.Group();
  neck.position.set(0, 0.84, 0.06);
  torso.add(neck);

  const neckCol = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.095, 0.28, 10), bruisedFleshMat);
  neckCol.position.set(0, 0.1, 0.03);
  neckCol.rotation.x = 0.28;
  neck.add(neckCol);

  // Taut stretching neck tendons framing dark pulsing throat
  [-1, 1].forEach((side) => {
    const tCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.09, -0.04, 0.06),
      new THREE.Vector3(side * 0.075, 0.12, 0.09),
      new THREE.Vector3(side * 0.065, 0.25, 0.05),
    ]);
    neck.add(new THREE.Mesh(new THREE.TubeGeometry(tCurve, 8, 0.015, 5, false), sinewMat));
  });

  // Subtle dark larynx / throat resonator
  const throatRidge = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), throatMat);
  throatRidge.scale.set(0.9, 1.35, 0.85);
  throatRidge.position.set(0, 0.12, 0.11);
  neck.add(throatRidge);

  // --- SCULPTED EYELESS SKULL HEAD ---
  const head = new THREE.Group();
  head.position.set(0, 0.26, 0.08);
  neck.add(head);

  // Custom vertex-sculpted pale cranium: tall dome, gaunt sunken cheeks, DEEP EMPTY SCALED-OVER EYE HOLLOWS
  const skullGeo = new THREE.SphereGeometry(0.2, 24, 22);
  const sp = skullGeo.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    let x = sp.getX(i);
    let y = sp.getY(i);
    let z = sp.getZ(i);

    // Elongate head eerily tall and narrow like an acoustic resonance dome
    x *= 0.84;
    y *= 1.24;
    z *= 1.02;

    // Slight swept-back cranial crest at top-rear
    if (y > 0.06 && z < 0.04) {
      z -= (y - 0.06) * 0.26;
      y += (y - 0.06) * 0.22;
    }

    // Hollow sunken eye sockets (smooth scarred depressions — ZERO eyes!)
    if (z > 0.06) {
      const eyeL = Math.hypot(x + 0.062, y - 0.032);
      const eyeR = Math.hypot(x - 0.062, y - 0.032);
      const dEye = Math.min(eyeL, eyeR);
      if (dEye < 0.058) {
        const dent = Math.cos((dEye / 0.058) * (Math.PI / 2));
        z -= dent * 0.042;
      }
      // Subtle prominent blind brow ridge right above sockets
      const brow = Math.abs(y - 0.095);
      if (brow < 0.032 && Math.abs(x) < 0.12) {
        z += (1 - brow / 0.032) * 0.022;
      }
      // Gaunt pinched cheekbones & hollow cheeks beneath sockets
      if (y < -0.02 && y > -0.14 && Math.abs(x) > 0.04) {
        x *= 0.88;
      }
    }

    // Narrow jaw recess in front lower face (jaw group attaches here)
    if (y < -0.09 && z > 0.04) {
      z -= 0.04;
    }

    sp.setXYZ(i, x, y, z);
  }
  skullGeo.computeVertexNormals();

  const skull = new THREE.Mesh(skullGeo, fleshMat);
  skull.position.set(0, 0.12, 0.04);
  head.add(skull);

  // Surgical blind scar seams & dark cross-stitches sealing both empty eye hollows shut
  [-1, 1].forEach((side) => {
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.012, 0.018), stitchMat);
    seam.position.set(side * 0.062, 0.152, 0.2);
    seam.rotation.z = side * 0.16;
    head.add(seam);

    for (let s = -1; s <= 1; s++) {
      const stitch = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.032, 0.016), stitchMat);
      stitch.position.set(side * 0.062 + s * 0.022, 0.152 + s * side * 0.003, 0.206);
      stitch.rotation.z = side * 0.12 + s * 0.2;
      head.add(stitch);
    }
  });

  // Prominent vertical cranial scar & exposed bone ridges running over the blind crown
  for (let i = 0; i < 4; i++) {
    const ridge = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.075, 5), boneMat);
    ridge.position.set(0, 0.34 - i * 0.035, 0.08 - i * 0.065);
    ridge.rotation.x = -0.35 - i * 0.42;
    head.add(ridge);
  }

  // Deep cavernous dark upper mouth roof + 10 staggered needle-like upper teeth
  const mouthCavity = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 10), throatMat);
  mouthCavity.scale.set(0.88, 1.05, 0.85);
  mouthCavity.position.set(0, -0.02, 0.11);
  head.add(mouthCavity);

  for (let i = 0; i < 9; i++) {
    const ang = ((i / 8) - 0.5) * Math.PI * 0.9;
    const tx = Math.sin(ang) * 0.082;
    const tz = 0.13 + Math.cos(ang) * 0.065;
    const len = 0.048 + (Math.abs(i - 4) === 2 ? 0.026 : (i % 2) * 0.014);
    const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.0085, len, 5), toothMat);
    tooth.position.set(tx, -0.02 - len * 0.36, tz);
    tooth.rotation.x = Math.PI + 0.08;
    tooth.rotation.z = -ang * 0.12;
    head.add(tooth);
  }

  // --- ARTICULATED UNHINGING LOWER JAW GROUP ---
  const jaw = new THREE.Group();
  jaw.position.set(0, -0.01, 0.08); // hinge near back of palate!
  head.add(jaw);

  // Curved U-shaped pale mandible bone
  const jawCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.095, 0.0, 0.0),
    new THREE.Vector3(-0.088, -0.06, 0.075),
    new THREE.Vector3(-0.042, -0.105, 0.135),
    new THREE.Vector3(0.0, -0.118, 0.15),
    new THREE.Vector3(0.042, -0.105, 0.135),
    new THREE.Vector3(0.088, -0.06, 0.075),
    new THREE.Vector3(0.095, 0.0, 0.0),
  ]);
  const jawBone = new THREE.Mesh(new THREE.TubeGeometry(jawCurve, 16, 0.024, 7, false), boneMat);
  jaw.add(jawBone);

  // Flesh flap underside of chin
  const chinSkin = new THREE.Mesh(new THREE.SphereGeometry(0.082, 10, 8), bruisedFleshMat);
  chinSkin.scale.set(0.95, 0.55, 1.12);
  chinSkin.position.set(0, -0.09, 0.075);
  jaw.add(chinSkin);

  // 9 sharp lower needle fangs
  for (let i = 0; i < 9; i++) {
    const ang = ((i / 8) - 0.5) * Math.PI * 0.86;
    const tx = Math.sin(ang) * 0.074;
    const tz = 0.055 + Math.cos(ang) * 0.075;
    const len = 0.044 + (Math.abs(i - 4) === 1 ? 0.02 : ((i + 1) % 2) * 0.014);
    const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.008, len, 5), toothMat);
    tooth.position.set(tx, -0.065 + len * 0.35, tz);
    tooth.rotation.z = ang * 0.12;
    jaw.add(tooth);
  }

  // Wet cheek sinew strands stretching between skull & jaw
  [-1, 1].forEach((side) => {
    const strand = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.005, 0.14, 5), sinewMat);
    strand.position.set(side * 0.09, 0.02, 0.05);
    strand.rotation.x = 0.25;
    jaw.add(strand);
  });

  // --- OVERSIZED TWIN ACOUSTIC SONAR EAR CAVITIES ---
  const earRings: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number }[] = [];

  const buildAcousticEar = (side: -1 | 1): THREE.Group => {
    const ear = new THREE.Group();
    ear.position.set(side * 0.165, 0.175, -0.01);
    // Angled outward & slightly forward like directional listening radar dishes
    ear.rotation.set(-0.08, side * -0.45, side * -0.18);

    // Sculpted scalloped funnel bowl via LatheGeometry (axis along +Y, rotated to point outward along side*X)
    const funnelPts = [
      new THREE.Vector2(0.032, 0.0),
      new THREE.Vector2(0.075, 0.04),
      new THREE.Vector2(0.135, 0.095),
      new THREE.Vector2(0.178, 0.145),
      new THREE.Vector2(0.195, 0.175),
      new THREE.Vector2(0.178, 0.188),
      new THREE.Vector2(0.142, 0.138),
      new THREE.Vector2(0.052, 0.055),
    ];
    const funnelGeo = new THREE.LatheGeometry(funnelPts, 18);
    // Gently scallop rim organically
    const fp = funnelGeo.attributes.position;
    for (let i = 0; i < fp.count; i++) {
      const fx = fp.getX(i);
      const fy = fp.getY(i);
      const fz = fp.getZ(i);
      const a = Math.atan2(fz, fx);
      const rFactor = 1.0 + Math.sin(a * 5 + side * 0.7) * 0.065 * Math.min(1, fy / 0.18);
      fp.setX(i, fx * rFactor);
      fp.setZ(i, fz * rFactor * 1.18);
    }
    funnelGeo.computeVertexNormals();
    const funnel = new THREE.Mesh(funnelGeo, bruisedFleshMat);
    funnel.rotation.z = side * -Math.PI / 2;
    ear.add(funnel);

    // Ribbed bone helix rim framing outer dish edge
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.184, 0.016, 7, 22), boneMat);
    rim.scale.set(1.0, 1.18, 1.0);
    rim.position.set(side * 0.175, 0, 0);
    rim.rotation.y = Math.PI / 2;
    ear.add(rim);

    // Glowing wet concentric tympanic eardrum membrane deep inside the cavity
    const membrane = new THREE.Mesh(new THREE.CircleGeometry(0.15, 18), earGlowMat);
    membrane.scale.set(1.0, 1.16, 1.0);
    membrane.position.set(side * 0.125, 0, 0);
    membrane.rotation.y = side * (Math.PI / 2);
    ear.add(membrane);

    // Radiating needle acoustic bone cilia / antennae sprouting around each ear dish
    for (let c = 0; c < 5; c++) {
      const ang = -1.05 + (c / 4) * 2.1;
      const spineLen = 0.085 + (c === 2 ? 0.045 : 0.015 * (c % 2));
      const cilia = new THREE.Mesh(new THREE.ConeGeometry(0.011, spineLen, 5), boneMat);
      cilia.position.set(
        side * 0.185,
        Math.sin(ang) * 0.215,
        Math.cos(ang) * 0.225 * (side === 1 ? -1 : -1)
      );
      cilia.rotation.x = Math.PI / 2 + ang;
      cilia.rotation.z = side * -0.4;
      ear.add(cilia);
    }

    // Expanding translucent acoustic sonar pulse rings (visible when investigating / chasing!)
    for (let r = 0; r < 2; r++) {
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xff3b50,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.15, 0.172, 24), ringMat);
      ring.scale.set(1.0, 1.15, 1.0);
      ring.position.set(side * 0.2, 0, 0);
      ring.rotation.y = Math.PI / 2;
      ear.add(ring);
      earRings.push({ mesh: ring, mat: ringMat, phase: r * 0.5 + (side === 1 ? 0.2 : 0) });
    }

    head.add(ear);
    return ear;
  };

  const leftEar = buildAcousticEar(-1);
  const rightEar = buildAcousticEar(1);

  // --- GROTESQUE ELONGATED ARMS & 4-FINGERED CLAWED HANDS ---
  const makeArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.29, 0.72, 0.01);
    torso.add(shoulder);

    // Knobby bony acromion shoulder joint
    const joint = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), bruisedFleshMat);
    joint.scale.set(1.0, 0.9, 0.95);
    shoulder.add(joint);

    const boneCap = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.095, 6), boneMat);
    boneCap.position.set(side * 0.035, 0.06, -0.02);
    boneCap.rotation.z = side * -0.55;
    shoulder.add(boneCap);

    const arm = new THREE.Group();
    shoulder.add(arm);

    // Tapered organic upper arm (LatheGeometry)
    const upperGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.032, -0.68),
        new THREE.Vector2(0.044, -0.52),
        new THREE.Vector2(0.038, -0.32),
        new THREE.Vector2(0.056, -0.14),
        new THREE.Vector2(0.058, 0.0),
      ],
      10
    );
    arm.add(new THREE.Mesh(upperGeo, fleshMat));

    // Exposed outer sinew cord along upper arm
    const bicepCord = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.03, -0.04, 0.03),
      new THREE.Vector3(side * 0.052, -0.34, 0.035),
      new THREE.Vector3(side * 0.026, -0.65, 0.02),
    ]);
    arm.add(new THREE.Mesh(new THREE.TubeGeometry(bicepCord, 8, 0.01, 5, false), sinewMat));

    const forearm = new THREE.Group();
    forearm.position.set(0, -0.68, 0);
    arm.add(forearm);

    // Sharp protruding elbow bone spur
    const elbow = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.11, 6), boneMat);
    elbow.position.set(0, 0.02, -0.055);
    elbow.rotation.x = -Math.PI * 0.62;
    forearm.add(elbow);

    // Extra-long gaunt tapered forearm
    const lowerGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.026, -0.78),
        new THREE.Vector2(0.036, -0.55),
        new THREE.Vector2(0.034, -0.28),
        new THREE.Vector2(0.046, -0.06),
        new THREE.Vector2(0.036, 0.02),
      ],
      10
    );
    forearm.add(new THREE.Mesh(lowerGeo, boneMat));

    // Articulated skeletal clawed hand (4 curved fingers + opposable thumb talon)
    const hand = new THREE.Group();
    hand.position.set(0, -0.78, 0.01);
    forearm.add(hand);

    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.1, 0.042), bruisedFleshMat);
    palm.position.set(0, -0.045, 0);
    hand.add(palm);

    for (let f = 0; f < 4; f++) {
      const fx = -0.038 + f * 0.025;
      const fLen = f === 1 || f === 2 ? 0.28 : 0.23;
      const fCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(fx, -0.085, 0.0),
        new THREE.Vector3(fx * 1.25, -0.085 - fLen * 0.48, 0.04),
        new THREE.Vector3(fx * 1.4, -0.085 - fLen * 0.92, 0.1),
      ]);
      hand.add(new THREE.Mesh(new THREE.TubeGeometry(fCurve, 7, 0.0095, 5, false), boneMat));

      const clawTip = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.095, 5), clawMat);
      clawTip.position.set(fx * 1.42, -0.085 - fLen * 0.98, 0.115);
      clawTip.rotation.x = Math.PI - 0.58;
      hand.add(clawTip);
    }

    // Opposable thumb talon
    const thumbCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * -0.048, -0.055, 0.02),
      new THREE.Vector3(side * -0.095, -0.105, 0.065),
      new THREE.Vector3(side * -0.1, -0.165, 0.115),
    ]);
    hand.add(new THREE.Mesh(new THREE.TubeGeometry(thumbCurve, 6, 0.0095, 5, false), clawMat));

    return { shoulder, arm, forearm, hand };
  };

  // --- DIGITIGRADE LEGS & SPLAYED 3-TOED CLAWED FEET (FLUSH AT Y = 0) ---
  const makeLeg = (side: -1 | 1) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.155, 1.0, 0);
    group.add(leg);

    const thighGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.046, -0.52),
        new THREE.Vector2(0.052, -0.34),
        new THREE.Vector2(0.072, -0.12),
        new THREE.Vector2(0.074, 0.02),
      ],
      10
    );
    leg.add(new THREE.Mesh(thighGeo, fleshMat));

    const shin = new THREE.Group();
    shin.position.set(0, -0.52, 0);
    leg.add(shin);

    // Bony protruding knee cap
    const kneecap = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), boneMat);
    kneecap.scale.set(0.85, 1.05, 0.72);
    kneecap.position.set(0, 0.01, 0.045);
    shin.add(kneecap);

    const calfGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.032, -0.44),
        new THREE.Vector2(0.038, -0.26),
        new THREE.Vector2(0.052, -0.06),
        new THREE.Vector2(0.042, 0.0),
      ],
      10
    );
    shin.add(new THREE.Mesh(calfGeo, boneMat));

    // Exposed Achilles tendon behind shin
    const achilles = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.02, -0.045),
      new THREE.Vector3(0, -0.22, -0.065),
      new THREE.Vector3(0, -0.44, -0.045),
    ]);
    shin.add(new THREE.Mesh(new THREE.TubeGeometry(achilles, 7, 0.011, 5, false), sinewMat));

    // Splayed 3-toed clawed foot planted flush on floor (shin bottom at y = 0.04)
    const foot = new THREE.Group();
    foot.position.set(0, -0.45, 0.02);
    shin.add(foot);

    const heel = new THREE.Mesh(new THREE.SphereGeometry(0.044, 8, 8), bruisedFleshMat);
    heel.scale.set(0.95, 0.65, 1.45);
    foot.add(heel);

    [-1, 0, 1].forEach((toeIdx) => {
      const toe = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.19, 6), clawMat);
      toe.position.set(toeIdx * 0.048, -0.01, 0.12);
      toe.rotation.x = Math.PI / 2;
      toe.rotation.z = -toeIdx * 0.24;
      foot.add(toe);
    });

    return { leg, shin };
  };

  const lArm = makeArm(-1);
  const rArm = makeArm(1);
  const lLeg = makeLeg(-1);
  const rLeg = makeLeg(1);

  return {
    group,
    pelvis,
    torso,
    neck,
    head,
    jaw,
    leftEar,
    rightEar,
    earRings,
    leftShoulder: lArm.shoulder,
    rightShoulder: rArm.shoulder,
    leftArm: lArm.arm,
    rightArm: rArm.arm,
    leftForearm: lArm.forearm,
    rightForearm: rArm.forearm,
    leftHand: lArm.hand,
    rightHand: rArm.hand,
    leftLeg: lLeg.leg,
    rightLeg: rLeg.leg,
    leftShin: lLeg.shin,
    rightShin: rLeg.shin,
    chestCore,
    chestMat,
    earGlowMat,
    throatMat,
    chestLight,
    shroudStrips,
    dorsalSpines,
    contactShadow,
  };
}

/** Stylized shrouded human corpse wrapped in aged linen & hemp rope (Task 1 pickup). */
export function createShroudedCorpse(tex: HotelTextures): THREE.Group {
  const group = new THREE.Group();
  const linenMat = new THREE.MeshStandardMaterial({
    color: 0x9c8e7c,
    roughnessMap: tex.stone.roughnessMap,
    roughness: 0.9,
  });
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0x4d3420, roughness: 0.94 });

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 1.15, 6, 12), linenMat);
  body.rotation.z = Math.PI / 2;
  body.position.set(0, 0.22, 0);
  group.add(body);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), linenMat);
  head.position.set(-0.72, 0.24, 0);
  group.add(head);

  [-0.45, 0, 0.45].forEach((ox) => {
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.02, 6, 14), ropeMat);
    tie.rotation.y = Math.PI / 2;
    tie.position.set(ox, 0.22, 0);
    group.add(tie);
  });

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.68, 22),
    new THREE.MeshBasicMaterial({ color: 0xf4a261, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.03;
  group.add(ring);

  return group;
}

/** Carved stone sarcophagus / grave niche in Galería Superior (Task 1 deposit). */
export function createStoneTomb(tex: HotelTextures): {
  group: THREE.Group;
  filledShroud: THREE.Group;
  candleMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    map: tex.stone.map,
    normalMap: tex.stone.normalMap,
    color: 0x5c534c,
    roughness: 0.88,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    map: tex.marble.map,
    color: 0x7c7065,
    roughness: 0.55,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.56, 1.0), stoneMat);
  base.position.y = 0.28;
  const rim = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.1, 1.14), trimMat);
  rim.position.y = 0.58;
  const cavity = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.08, 0.72),
    new THREE.MeshStandardMaterial({ color: 0x1a1412, roughness: 0.96 })
  );
  cavity.position.y = 0.61;
  group.add(base, rim, cavity);

  // Small gravestone plaque on one end
  const headstone = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 0.12), trimMat);
  headstone.position.set(0, 0.88, -0.5);
  group.add(headstone);

  const candleMat = new THREE.MeshStandardMaterial({
    color: 0xffd180,
    emissive: 0xff5722,
    emissiveIntensity: 0.35,
  });
  const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.22, 8), new THREE.MeshStandardMaterial({ color: 0xe6dac5, roughness: 0.7 }));
  candle.position.set(0.78, 0.74, -0.4);
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), candleMat);
  flame.position.set(0.78, 0.88, -0.4);
  group.add(candle, flame);

  const filledShroud = createShroudedCorpse(tex);
  filledShroud.position.set(0, 0.52, 0);
  // Remove ground ring inside filled tomb
  if (filledShroud.children.length > 0) {
    filledShroud.children[filledShroud.children.length - 1].visible = false;
  }
  filledShroud.visible = false;
  group.add(filledShroud);

  return { group, filledShroud, candleMat };
}

/** High-voltage glowing generator battery pickup (Task 2: 12 batteries). */
export function createPowerBatteryCell(): THREE.Group {
  const group = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.38, 12),
    new THREE.MeshStandardMaterial({ color: 0x1a2630, metalness: 0.82, roughness: 0.32 })
  );
  body.position.y = 0.22;
  const band = new THREE.Mesh(
    new THREE.CylinderGeometry(0.148, 0.148, 0.16, 12),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 2.2 })
  );
  band.position.y = 0.22;
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.07, 0.06, 10),
    new THREE.MeshStandardMaterial({ color: 0xd4a44a, metalness: 0.9, roughness: 0.25 })
  );
  cap.position.y = 0.44;
  group.add(body, band, cap);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.24, 0.32, 18),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.03;
  group.add(ring);

  return group;
}

/** Floor 2 main electrical distribution board showing 12 battery indicator LEDs. */
export function createF2PowerPanel(tex: HotelTextures): {
  group: THREE.Group;
  leds: THREE.MeshStandardMaterial[];
  statusMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x262b30, metalness: 0.8, roughness: 0.42 });
  const brassMat = new THREE.MeshStandardMaterial({ map: tex.brass.map, metalness: 0.9, roughness: 0.3 });

  const cabinet = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.9, 0.36), metalMat);
  cabinet.position.y = 1.45;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.62, 2.02, 0.22), brassMat);
  frame.position.set(0, 1.45, -0.09);
  group.add(cabinet, frame);

  const leds: THREE.MeshStandardMaterial[] = [];
  for (let i = 0; i < 12; i++) {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const mat = new THREE.MeshStandardMaterial({
      color: 0x263238,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.0,
    });
    const dot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.06), mat);
    dot.position.set(-0.39 + col * 0.26, 1.95 - row * 0.28, 0.2);
    group.add(dot);
    leds.push(mat);
  }

  const statusMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: 0xff2a20,
    emissiveIntensity: 2.2,
  });
  const beacon = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, 0.06), statusMat);
  beacon.position.set(0, 0.95, 0.2);
  group.add(beacon);

  return { group, leds, statusMat };
}

/** Metallic cyan/gold RFID access card pickup (Task 3). */
export function createAccessCardPickup(): THREE.Group {
  const group = new THREE.Group();
  const card = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.02, 0.18),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.6,
      metalness: 0.65,
      roughness: 0.25,
    })
  );
  card.position.y = 0.28;
  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.024, 0.04),
    new THREE.MeshStandardMaterial({ color: 0xf4c95d, metalness: 0.9, roughness: 0.2 })
  );
  stripe.position.set(0, 0.28, -0.04);
  group.add(card, stripe);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.22, 0.3, 18),
    new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.03;
  group.add(ring);

  return group;
}

/** Wall-mounted access card scanner beside locked Residencias door. */
export function createCardScanner(): { group: THREE.Group; statusMat: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.36, 0.1),
    new THREE.MeshStandardMaterial({ color: 0x1e2124, metalness: 0.85, roughness: 0.3 })
  );
  const statusMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: 0xff2222,
    emissiveIntensity: 2.6,
  });
  const led = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.04), statusMat);
  led.position.set(0, 0.09, 0.055);
  const slot = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.09, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x3b4856, metalness: 0.6, roughness: 0.4 })
  );
  slot.position.set(0, -0.05, 0.055);
  group.add(body, led, slot);
  return { group, statusMat };
}

/** Colored clue paper pickup for Tasks 3, 4 & 5. */
export function createColorPaperPickup(colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const col = new THREE.Color(colorHex);
  const sheet = new THREE.Mesh(
    new THREE.PlaneGeometry(0.42, 0.54),
    new THREE.MeshStandardMaterial({
      color: col,
      emissive: col,
      emissiveIntensity: 1.45,
      roughness: 0.68,
      side: THREE.DoubleSide,
    })
  );
  sheet.rotation.x = -Math.PI / 2;
  sheet.position.y = 0.06;
  group.add(sheet);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.24, 0.38, 16),
    new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.03;
  group.add(ring);

  return group;
}

/** Grand brass Art Deco elevator cabin at the west end of Pasillo Superior (Task 5 finale). */
export function createArtDecoElevator(tex: HotelTextures): {
  group: THREE.Group;
  leftDoor: THREE.Mesh;
  rightDoor: THREE.Mesh;
  lampMat: THREE.MeshStandardMaterial;
  keypadMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  const brass = new THREE.MeshStandardMaterial({ map: tex.brass.map, metalness: 0.92, roughness: 0.24 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1c1816, metalness: 0.85, roughness: 0.38 });
  const marble = new THREE.MeshStandardMaterial({ map: tex.marble.map, roughness: 0.35 });

  // Outer brass frame flanking doors
  const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.2, 0.36), brass);
  frameL.position.set(-1.18, 1.6, 0);
  const frameR = frameL.clone();
  frameR.position.x = 1.18;
  const header = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.55, 0.42), brass);
  header.position.set(0, 3.1, 0);
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.2, 0.14), marble);
  backWall.position.set(0, 1.6, -1.1);
  group.add(frameL, frameR, header, backWall);

  // Sliding brass double doors
  const leftDoor = new THREE.Mesh(new THREE.BoxGeometry(1.02, 2.86, 0.1), darkMetal);
  leftDoor.position.set(-0.52, 1.43, 0.04);
  const rightDoor = new THREE.Mesh(new THREE.BoxGeometry(1.02, 2.86, 0.1), darkMetal);
  rightDoor.position.set(0.52, 1.43, 0.04);
  group.add(leftDoor, rightDoor);

  // Brass pinstripe bars on doors
  [-0.25, 0.25].forEach((ox) => {
    const barL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.4, 0.12), brass);
    barL.position.set(ox, 0, 0);
    leftDoor.add(barL);
    const barR = barL.clone();
    rightDoor.add(barR);
  });

  // Glowing floor arch indicator
  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xff5a52,
    emissive: 0xff3b30,
    emissiveIntensity: 2.0,
  });
  const archLamp = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.22, 0.08), lampMat);
  archLamp.position.set(0, 3.12, 0.22);
  group.add(archLamp);

  // Warm interior glow once opened
  const cabinLight = new THREE.PointLight(0xffcb80, 6.0, 7.0, 1.6);
  cabinLight.position.set(0, 2.5, -0.5);
  group.add(cabinLight);

  // Side keypad panel
  const keypadMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0xff3b30,
    emissiveIntensity: 1.8,
  });
  const keypadBase = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.42, 0.09), darkMetal);
  keypadBase.position.set(1.52, 1.38, 0.14);
  const keypadScreen = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.26, 0.04), keypadMat);
  keypadScreen.position.set(1.52, 1.4, 0.19);
  group.add(keypadBase, keypadScreen);

  return { group, leftDoor, rightDoor, lampMat, keypadMat };
}

