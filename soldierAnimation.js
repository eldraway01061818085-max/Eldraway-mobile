export function animateSoldierRig(rig, params) {
  const {
    time,
    speedRatio = 0,
    isZombie = false,
    isFiring = false,
    recoilPulse = 0,
    phase = 0
  } = params;

  const t = time + phase;
  const clampedMove = Math.max(0, Math.min(1.6, speedRatio));

  const breath = Math.sin(t * (isZombie ? 1.8 : 2.4));
  rig.torso.position.y = 1.48 + breath * 0.022;
  rig.torso.rotation.x = isZombie ? 0.18 + breath * 0.03 : 0.05 + clampedMove * 0.09;
  rig.torso.rotation.z = Math.sin(t * 1.4) * 0.02 * (1 - clampedMove * 0.5);

  rig.head.position.y = 2.54 + breath * 0.025;
  rig.head.rotation.y = isZombie
    ? Math.sin(t * 2.2) * 0.14
    : Math.sin(t * 1.1) * 0.08 * (1 - clampedMove * 0.4);
  rig.head.rotation.x = isZombie ? 0.12 : -0.04;

  const strideFreq = isZombie ? 5.2 : (7.5 + clampedMove * 4.2);
  const strideAmp = clampedMove > 0.05
    ? (isZombie ? 0.48 : 0.65 * Math.min(1.25, 0.55 + clampedMove * 0.65))
    : 0.02;

  const legSwing = Math.sin(t * strideFreq) * strideAmp;
  rig.leftLeg.rotation.x = legSwing;
  rig.rightLeg.rotation.x = -legSwing;
  rig.leftLeg.position.y = 0.46 + Math.max(0, Math.cos(t * strideFreq)) * 0.06 * strideAmp;
  rig.rightLeg.position.y = 0.46 + Math.max(0, -Math.cos(t * strideFreq)) * 0.06 * strideAmp;

  const armSwing = -legSwing * 0.72;
  if (rig.leftArm && rig.rightArm) {
    if (isZombie) {
      rig.leftArm.rotation.x = -1.15 + Math.sin(t * 4.5) * 0.14;
      rig.rightArm.rotation.x = -1.25 + Math.cos(t * 4.5) * 0.14;
      rig.leftArm.rotation.z = -0.12;
      rig.rightArm.rotation.z = 0.12;
    } else if (clampedMove > 0.08) {
      rig.leftArm.rotation.x = armSwing - 0.35;
      rig.rightArm.rotation.x = -armSwing - 0.55;
      rig.leftArm.rotation.z = 0.08;
      rig.rightArm.rotation.z = -0.08;
    } else {
      rig.leftArm.rotation.x = -0.78 + breath * 0.03;
      rig.rightArm.rotation.x = -0.86 + breath * 0.03;
      rig.leftArm.rotation.z = 0.18;
      rig.rightArm.rotation.z = -0.14;
    }
  }

  if (rig.rifle) {
    const kick = isFiring ? 0.14 : recoilPulse * 0.14;
    rig.rifle.position.z = 0.42 - kick;
    rig.rifle.rotation.x = -0.12 - kick * 0.8;
  }
}
