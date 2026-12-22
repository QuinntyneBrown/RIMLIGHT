// Body fields in metres and digit dimensions in the rest pose. See issues 073.

import { BodyDistanceField, CubicProfile, findSurfaceDistanceAlongRay, mixBodyValue, smoothBodyFalloff, smoothBodyStep, smoothFieldMinimum, unitBodyValue } from './fields.js'
import { shoeHeightMeters } from '../catalog/lookups.js'
import { ankleFlex, elbowFlex, handSizeFactor, kneeFlex, raisedArmFlex, rightFlexFlag, shoulderFlex } from './flex.js'
import { bindArmAngle, bindLegAngle } from './rig.js'

const chestBlendForBody = dimensions => smoothBodyStep(0, .2, dimensions.chest);
const headScaleForBody = (dimensions, body) => dimensions.headH / 23.1 * mixBodyValue(1.175, 1.125, smoothBodyStep(.94, 1.12, body.head));
// Use saved height in metres and rig landmarks to build skin and clothing profiles, limb distance fields and flex offsets, mapping the left limbs into the positive-X side of the bind pose.
function createAthleteBodyFields(athlete, dimensions) {
  const body = athlete.body;
  const height = body.height;
  const chestBlend = chestBlendForBody(body);
  const bulk = body.bulk;
  const muscle = body.muscle;
  const inverseMuscle = 1 - muscle;
  const faceLines = athlete.look.face.lines ?? 0;
  const muscleDefinition = smoothBodyStep(.3, .95, muscle) * (1 - .45 * body.belly) * (1 - .3 * smoothBodyStep(.6, 1, bulk));
  const boniness = smoothBodyStep(.42, .05, bulk) * (1 - .35 * muscle);
  const flesh = unitBodyValue(smoothBodyStep(.5, 1, bulk) * inverseMuscle * 1.3 + .35 * body.belly);
  const massScale = mixBodyValue(.84, 1.3, Math.pow(bulk, 1.15)) * mixBodyValue(1, .9, chestBlend);
  const hipJointY = dimensions.hipsY - dimensions.hipDrop;
  const neckBaseY = shoeHeightMeters + .828 * height;
  const profileY = value9 => value9 >= .505 ? mixBodyValue(hipJointY, neckBaseY, (value9 - .505) / .323) : hipJointY + (value9 - .505) * height;
  const jointProminence = Math.max(boniness, .8 * faceLines) * (1 - .6 * flesh);
  const jointScale = 1 + .16 * jointProminence - .05 * chestBlend;
  const leanness = unitBodyValue(1 - flesh * 1.1) * mixBodyValue(.55, 1, Math.max(boniness, muscleDefinition, faceLines * .8));
  const shoulderScale = body.shoulders;
  const hipScale = body.hips;
  const widthScale = mixBodyValue(.9, 1.3, bulk);
  const depthScale = mixBodyValue(.9, 1.34, bulk);
  const heightFractions = [.455, .48, .505, .54, .58, .62, .66, .7, .74, .775, .805, .83, .86];
  const baseProfile = {
    a: [.054, .071, .0765, .0755, .0705, .066, .0725, .0815, .085, .082, .067, .041, .03],
    f: [.03, .042, .046, .047, .0465, .047, .0505, .0545, .054, .048, .037, .027, .025],
    b: [.034, .05, .056, .052, .042, .0375, .0405, .0465, .051, .052, .046, .034, .027]
  };
  const fullChestProfile = {
    a: [.056, .076, .0835, .081, .0705, .06, .0635, .0705, .0745, .073, .061, .036, .027],
    f: [.03, .041, .045, .046, .044, .041, .044, .049, .05, .043, .033, .023, .022],
    b: [.034, .053, .061, .055, .04, .033, .0365, .043, .0475, .0475, .0415, .03, .024]
  };
  const profileHeights = heightFractions.map(profileY);
  const hipInfluence = value9 => 1 - smoothBodyStep(.56, .68, heightFractions[value9]);
  const scaleProfile = value9 => heightFractions.map((item4, index3) => {
    const value10 = mixBodyValue(baseProfile[value9][index3], fullChestProfile[value9][index3], chestBlend) * height;
    const value11 = value9 === "a" ? widthScale * mixBodyValue(mixBodyValue(1, shoulderScale, .55), hipScale, hipInfluence(index3)) : depthScale;
    const value12 = 1 + Math.max(0, bulk - .5) * .36 * Math.exp(-(((item4 - .6) / .06) ** 2)) - muscle * .05 * Math.exp(-(((item4 - .61) / .04) ** 2));
    return value10 * value11 * value12;
  });
  const minProfileY = profileHeights[0];
  const maxProfileY = profileHeights[profileHeights.length - 1];
  const halfWidth = new CubicProfile(minProfileY, maxProfileY, profileHeights, scaleProfile("a"));
  const frontDepth = new CubicProfile(minProfileY, maxProfileY, profileHeights, scaleProfile("f"));
  const backDepth = new CubicProfile(minProfileY, maxProfileY, profileHeights, scaleProfile("b"));
  const torsoBaseField = (x, y, z) => {
    const value9 = y < minProfileY ? minProfileY : y > maxProfileY ? maxProfileY : y;
    const value10 = halfWidth.at(value9);
    const value11 = smoothBodyStep(-.02, .02, z);
    const value12 = mixBodyValue(backDepth.at(value9), frontDepth.at(value9), value11);
    const ratio3 = x / value10;
    const ratio4 = z / value12;
    const magnitude = Math.sqrt(ratio3 * ratio3 + ratio4 * ratio4);
    const magnitude2 = Math.sqrt(Math.sqrt(ratio3 * ratio3 * ratio3 * ratio3 + ratio4 * ratio4 * ratio4 * ratio4));
    const value13 = magnitude * .6 + magnitude2 * .4;
    const magnitude3 = Math.sqrt(x * x + z * z);
    let result = value13 > 1e-6 ? magnitude3 - magnitude3 / value13 : -Math.min(value10, value12);
    const value14 = y - value9;
    if (value14 !== 0) {
      result = Math.sqrt(Math.max(result, 0) ** 2 + value14 * value14) + Math.min(result, 0);
    }
    return result;
  };
  const shoulderHalf = dimensions.shoulderHalf;
  const shoulderY = dimensions.shoulderY;
  const upperBodyMuscle = muscle * (1 - chestBlend * .45);
  const neckTaper = smoothBodyStep(.5, .15, bulk) * smoothBodyStep(1, 1.09, body.head);
  const neckRadiusFraction = mixBodyValue(.0302, .0212, chestBlend) * mixBodyValue(.87, 1.3, bulk) * mixBodyValue(.95, 1.12, muscle * (1 - .6 * chestBlend)) * (1 - .13 * neckTaper);
  const armMuscleScale = mixBodyValue(.74, 1.2, muscle) * massScale;
  const neckLandmarks = {
    collar: [],
    cords: [],
    pit: [0, 0, 0]
  };
  const buildTorso = value9 => {
    const bodyDistanceField = new BodyDistanceField(true, torsoBaseField);
    const apply = (first, second) => (value9 ? mixBodyValue(first, second, muscleDefinition) : first * 1.15) * height;
    const apply2 = (x, y, z) => {
      const ratio4 = 1 / Math.hypot(...y);
      const value27 = findSurfaceDistanceAlongRay(bodyDistanceField.at, x[0], x[1], x[2], y[0] * ratio4, y[1] * ratio4, y[2] * ratio4, .05 * height, .25 * height) - z;
      return [x[0] + y[0] * ratio4 * value27, x[1] + y[1] * ratio4 * value27, x[2] + y[2] * ratio4 * value27];
    };
    bodyDistanceField.cap([0, profileY(.812), -.012 * height], [0, profileY(.828) + .09 * height, .0085 * height], neckRadiusFraction * height * 1.14, neckRadiusFraction * height * .9, .022 * height);
    const value10 = mixBodyValue(.55, 1.25, upperBodyMuscle) * mixBodyValue(.9, 1.25, bulk) * mixBodyValue(1, .64, chestBlend) * (1 - .15 * neckTaper);
    const value11 = (Math.hypot(.0212 * armMuscleScale, .0274 * Math.sqrt(armMuscleScale)) - .015) * height;
    const value12 = .0135 * height * mixBodyValue(.92, 1.15, bulk) * mixBodyValue(1, .92, chestBlend);
    bodyDistanceField.cap([.014 * height, profileY(.828) + (.025 + .009 * upperBodyMuscle + .008 * smoothBodyStep(.5, 1, bulk)) * height, -.0145 * height], [shoulderHalf * .96, shoulderY + value11 - .005 * height - value12, -.004 * height], .0175 * height * value10, value12, .02 * height, mixBodyValue(-.003, .0045, upperBodyMuscle) * height);
    bodyDistanceField.cap([.02 * height, profileY(.79), -.004 * height], [shoulderHalf * .9, shoulderY - .002 * height, 0], .03 * height * mixBodyValue(.92, 1.15, bulk) * mixBodyValue(1, .88, chestBlend), .0205 * height * massScale, .018 * height);
    bodyDistanceField.ell([.066 * height * widthScale * mixBodyValue(1, shoulderScale, .5) * mixBodyValue(1, .86, chestBlend), profileY(.7), -.016 * height], [.022 * height, .07 * height, .032 * height].map(item10 => item10 * mixBodyValue(.72, 1.14, upperBodyMuscle)), apply(.022, .012), [0, 0, -.16]);
    bodyDistanceField.ell([.043 * height * shoulderScale, profileY(.752), -.0375 * height * depthScale], [.026 * height, .036 * height, .0165 * height * mixBodyValue(.75, 1.12, upperBodyMuscle)], apply(.018, .007), [.14, 0, .2]);
    if (value9) {
      bodyDistanceField.cap([.02 * height, profileY(.78), -.0425 * height * depthScale], [shoulderHalf * .94, shoulderY + .004 * height, -.0175 * height], .0085 * height, .008 * height, mixBodyValue(.014, .007, leanness) * height);
    }
    bodyDistanceField.cap([.0145 * height, profileY(.54), -.036 * height * depthScale], [.0135 * height, profileY(.71), -.0375 * height * depthScale], .0145 * height * mixBodyValue(.8, 1.1, upperBodyMuscle), .0115 * height, .012 * height);
    bodyDistanceField.stroke([0, profileY(.79), -.05 * height * depthScale], [0, profileY(.555), -.046 * height * depthScale], .0165 * height, -.0062 * height * (.45 + muscle * .7) * (value9 ? 1 : .55));
    if (chestBlend < .5) {
      const value13 = mixBodyValue(.72, 1.16, muscle) * mixBodyValue(.95, 1.2, bulk);
      const value14 = apply(.016, .0065);
      bodyDistanceField.ell([.0385 * height * shoulderScale, profileY(.735), .0365 * height * depthScale], [.0425 * height * shoulderScale, .034 * height, .0262 * height * value13], value14, [-.1, .3, .1]);
      bodyDistanceField.cap([.018 * height, profileY(.79), .0265 * height * depthScale], [shoulderHalf * .86, shoulderY - .026 * height, .017 * height], .0135 * height * value13, .0135 * height * value13, apply(.016, .009));
      bodyDistanceField.cap([.052 * height * shoulderScale, profileY(.735), .0345 * height * depthScale], [shoulderHalf * .95, shoulderY - .031 * height, .012 * height], .0165 * height * value13, .0125 * height * value13, apply(.014, .007));
      bodyDistanceField.stroke([0, profileY(.79), .05 * height * depthScale], [0, profileY(.7), .066 * height * depthScale], .0165 * height, -.0056 * height * (.4 + muscle) * (value9 ? 1 : .6));
      if (value9 && flesh > .35) {
        bodyDistanceField.stroke([.014 * height, profileY(.699), .062 * height * depthScale], [.066 * height * shoulderScale, profileY(.706), .044 * height * depthScale], .014 * height, -.0075 * height * flesh);
      }
    } else {
      const value15 = .55 + body.chest * .75;
      bodyDistanceField.ell([.032 * height, profileY(.716), .034 * height * depthScale], [.036 * height, .033 * height, .03 * height * value15], .022 * height, [.18, .2, 0]);
      bodyDistanceField.cap([.02 * height, profileY(.784), .0215 * height * depthScale], [shoulderHalf * .88, shoulderY - .022 * height, .0135 * height], .0125 * height, .0115 * height, .014 * height);
      bodyDistanceField.cap([.05 * height, profileY(.742), .027 * height * depthScale], [shoulderHalf * .95, shoulderY - .029 * height, .01 * height], .0125 * height, .0105 * height, .012 * height);
    }
    const value16 = mixBodyValue(.93, 1.07, chestBlend) * mixBodyValue(.9, 1.22, bulk);
    bodyDistanceField.ell([.04 * height * hipScale, profileY(.492), -.032 * height], [.042 * height * value16, .047 * height * value16, .04 * height * value16], .018 * height, [.15, 0, 0]);
    if (body.belly > .02) {
      const belly = body.belly;
      bodyDistanceField.ell([0, profileY(.6) - .012 * height * belly, .024 * height * depthScale], [(.062 + .034 * belly) * height * widthScale * .92, (.066 + .03 * belly) * height, (.036 + .052 * belly) * height], .05 * height);
    }
    const ratio3 = headScaleForBody(dimensions, body) / 1.06;
    const value17 = profileY(.828) + .04 * height;
    const apply3 = value27 => profileY(.828) + value27 * height;
    bodyDistanceField.ell([0, value17 + 9 * ratio3, -1.2 * ratio3], [4.6 * ratio3, 4.6 * ratio3, 4.9 * ratio3], 2 * ratio3);
    if (!value9) {
      return bodyDistanceField;
    }
    const value18 = smoothBodyStep(.42, .85, muscle) * (1 - body.belly) * mixBodyValue(1, .72, chestBlend);
    if (value18 > .02) {
      const apply4 = value27 => frontDepth.at(profileY(value27)) - .0075 * height;
      for (const [item4, item5] of [[.669, .0125], [.64, .0145], [.609, .015], [.567, .027]]) {
        bodyDistanceField.ell([.0165 * height, profileY(item4), apply4(item4)], [.0158 * height, item5 * height, .0082 * height * mixBodyValue(.75, 1.12, value18)], .0042 * height, [0, .12, 0]);
      }
      bodyDistanceField.ell([.058 * height * widthScale, profileY(.59), .012 * height], [.017 * height, .033 * height, .03 * height * depthScale], .009 * height, [0, 0, .1]);
      bodyDistanceField.stroke([.062 * height * widthScale, profileY(.561), .026 * height], [.024 * height, profileY(.524), .046 * height * depthScale], .013 * height, -.0062 * height * value18);
      for (const item6 of [0, 1, 2]) {
        bodyDistanceField.ell([(.066 - .0035 * item6) * height * widthScale * mixBodyValue(1, shoulderScale, .5) * mixBodyValue(1, .9, chestBlend), profileY(.688 - .0245 * item6), (.018 + .004 * item6) * height * depthScale], [.0085 * height, .0085 * height, .017 * height], .0045 * height, [.5, 0, 0]);
      }
    }
    bodyDistanceField.stroke([0, profileY(.594), frontDepth.at(profileY(.594)) + body.belly * .045 * height], [0, profileY(.59), frontDepth.at(profileY(.59)) + body.belly * .045 * height], mixBodyValue(.0075, .012, body.belly) * height, -.0065 * height);
    if (flesh > .3) {
      bodyDistanceField.ell([.071 * height * widthScale * mixBodyValue(1, hipScale, .6), profileY(.572), -.006 * height], [.018 * height, .021 * height, .034 * height], .012 * height, [.1, 0, -.1]);
    }
    const value19 = .0052 * height * mixBodyValue(1, .88, chestBlend);
    const value20 = (8e-4 + .0036 * leanness) * height;
    const apply5 = value27 => mixBodyValue(profileY(.79), shoulderY - .002 * height, unitBodyValue((value27 - .02 * height) / (.9 * shoulderHalf - .02 * height)));
    const apply6 = (x, y, z = 1) => apply2([x, apply5(x), -.002 * height], [0, Math.sin(y), Math.cos(y)], value19 - value20 * z);
    const value21 = apply6(.0105 * height, .62, 1.25);
    const value22 = apply6(shoulderHalf * .36, .8);
    const value23 = apply6(shoulderHalf * .64, .98, .7);
    const value24 = apply6(shoulderHalf * .93, 1.12, -.6);
    for (const [item7, item8] of [[value21, value22], [value22, value23], [value23, value24]]) {
      bodyDistanceField.cap(item7, item8, value19, value19, .0045 * height);
    }
    bodyDistanceField.ell(value21, [.0068 * height, .006 * height, .006 * height], .004 * height);
    neckLandmarks.collar = [value21, value22, value23, value24];
    const value25 = neckLandmarks.pit = apply2([0, profileY(.812), -.004 * height], [0, .42, 1], 0);
    bodyDistanceField.stroke([.03 * height, value22[1] + .012 * height, value22[2] - .012 * height], [shoulderHalf * .62, value23[1] + .011 * height, value23[2] - .013 * height], .021 * height, -.0032 * height * leanness);
    bodyDistanceField.stroke(value25, [0, value25[1] + .005 * height, value25[2] - .002 * height], .0145 * height, -.0021 * height * mixBodyValue(.4, 1, leanness));
    const apply7 = (first, second) => {
      const value27 = mixBodyValue(.2, 1.85, Math.pow(first, .85));
      return apply2([0, apply3(mixBodyValue(.004, .07, first)), mixBodyValue(-.0065, .0055, first) * height], [Math.sin(value27), 0, Math.cos(value27)], second);
    };
    const value26 = .0062 * height * mixBodyValue(.92, 1.12, muscle) * mixBodyValue(1, .74, chestBlend) * (1 - .12 * neckTaper);
    const apply8 = value27 => value26 - (6e-4 + .0019 * leanness * value27) * (1 - .4 * Math.max(chestBlend, neckTaper)) * height;
    const items = [apply7(0, apply8(1)), apply7(.34, apply8(1)), apply7(.68, apply8(.9)), apply7(1, apply8(.5))];
    neckLandmarks.cords = [value21, ...items].map(([item10, item11, item12], index4) => [item10 + (index4 ? .0058 : .004) * height, item11, item12 - (index4 ? .0015 : 0) * height]);
    bodyDistanceField.cap(value21, items[0], .0046 * height, value26 * .85, .006 * height);
    for (let index3 = 0; index3 < 3; index3++) {
      bodyDistanceField.cap(items[index3], items[index3 + 1], value26 * (index3 ? 1 : .85), value26, .0066 * height);
    }
    if (chestBlend < .5) {
      bodyDistanceField.ell(apply2([0, apply3(.027), 0], [0, 0, 1], .0024 * height), [.0062 * height, .0095 * height, .0058 * height], .004 * height, [-.12, 0, 0]);
    }
    if (flesh > .3) {
      for (const item9 of [.036, .058]) {
        bodyDistanceField.ell(apply2([0, apply3(item9), -.004 * height], [0, .1, -1], .004 * height), [.021 * height, .0092 * height, .0105 * height * mixBodyValue(.8, 1.1, flesh)], .0055 * height);
      }
    } else {
      bodyDistanceField.ell(apply2([0, apply3(-.006), -.012 * height], [0, .35, -1], .0038 * height), [.0072 * height, .0085 * height, .0058 * height * mixBodyValue(.8, 1.25, jointProminence)], .005 * height);
    }
    return bodyDistanceField;
  };
  const skinTorso = buildTorso(true);
  const drapeTorso = buildTorso(false);
  const upperArmLength = dimensions.upperArm;
  const forearmLength = dimensions.foreArm;
  const armBlendRadius = mixBodyValue(.012, .005, muscleDefinition) * height;
  const armGirthScale = massScale * mixBodyValue(.9, 1.05, muscle) * (1 + .28 * flesh) * (1 - .07 * boniness);
  const armField = new BodyDistanceField();
  armField.cap([0, 0, 0], [0, -upperArmLength, 0], .0198 * height * armGirthScale, .0158 * height * armGirthScale, .01 * height);
  armField.ell([.0015 * height, -.024 * height, 0], [.0285 * height * armMuscleScale, .041 * height * Math.sqrt(armMuscleScale), .0328 * height * armMuscleScale], mixBodyValue(.013, .005, muscleDefinition) * height, [0, 0, .08]);
  armField.cap([.0135 * height * armMuscleScale, -.04 * height, 5e-4 * height], [.0165 * height * armMuscleScale, -.6 * upperArmLength, .001 * height], .0182 * height * armMuscleScale, .006 * height * armMuscleScale, armBlendRadius);
  armField.ell([-.0035 * height, -.575 * upperArmLength, .0118 * height * armMuscleScale], [.0168 * height * armMuscleScale, .315 * upperArmLength, .0172 * height * armMuscleScale], armBlendRadius, [.03, 0, 0]);
  armField.cap([-.002 * height, -.8 * upperArmLength, .0115 * height * armMuscleScale], [0, -upperArmLength - .01 * height, .0085 * height * armGirthScale], .0092 * height * armMuscleScale, .0045 * height, .006 * height);
  armField.cap([.0115 * height * armMuscleScale, -.6 * upperArmLength, .0035 * height], [.0095 * height * armMuscleScale, -.95 * upperArmLength, .0062 * height], .0068 * height * armMuscleScale, .0075 * height * armMuscleScale, armBlendRadius);
  armField.ell([.0092 * height * armMuscleScale, -.4 * upperArmLength, -.0122 * height * armMuscleScale], [.0128 * height * armMuscleScale, .27 * upperArmLength, .0142 * height * armMuscleScale], armBlendRadius, [0, 0, .05]);
  armField.ell([-.0082 * height * armMuscleScale, -.47 * upperArmLength, -.0122 * height * armMuscleScale], [.0132 * height * armMuscleScale, .33 * upperArmLength, .0148 * height * armMuscleScale], armBlendRadius);
  armField.cap([0, -.68 * upperArmLength, -.0108 * height * armGirthScale], [0, -.97 * upperArmLength, -.0102 * height * armGirthScale], .0088 * height * armGirthScale, .0082 * height * armGirthScale, .006 * height);
  if (flesh > .3) {
    armField.ell([-.0045 * height * armGirthScale, -.56 * upperArmLength, -.0072 * height * armGirthScale], [.0205 * height * armGirthScale, .33 * upperArmLength, .0218 * height * armGirthScale * mixBodyValue(.86, 1.08, flesh)], .0065 * height, [.05, 0, 0]);
    armField.ell([0, -upperArmLength - .3 * forearmLength, .001 * height], [.0192 * height * armGirthScale, .33 * forearmLength, .0205 * height * armGirthScale * mixBodyValue(.9, 1.04, flesh)], .0065 * height);
  }
  armField.ell([0, -upperArmLength + .0015 * height, -.0118 * height * armGirthScale - .0016 * height * jointProminence], [.0082 * height * jointScale, .011 * height * jointScale, .0084 * height * jointScale], mixBodyValue(.0055, .0035, jointProminence) * height);
  armField.ell([-.0148 * height * armGirthScale - .0022 * height * jointProminence, -upperArmLength + .004 * height, -.001 * height], [.0058 * height * jointScale, .0085 * height, .0068 * height * jointScale], mixBodyValue(.006, .004, jointProminence) * height);
  armField.ell([.0128 * height * armGirthScale + .0022 * height * jointProminence, -upperArmLength + .001 * height, -.002 * height], [.0056 * height * jointScale, .0078 * height, .0062 * height * jointScale], mixBodyValue(.006, .004, jointProminence) * height);
  armField.flat([0, -upperArmLength, 0], [0, -upperArmLength - forearmLength, 0], [.0156 * height * armGirthScale, .017 * height * armGirthScale], [.0088 * height * armGirthScale * jointScale, .0133 * height * armGirthScale * jointScale], .01 * height);
  armField.cap([.0122 * height * armMuscleScale, -.87 * upperArmLength, .0025 * height], [.0112 * height * armMuscleScale, -upperArmLength - .17 * forearmLength, .0082 * height * armMuscleScale], .0078 * height * armMuscleScale, .0116 * height * armMuscleScale, armBlendRadius);
  armField.cap([.0112 * height * armMuscleScale, -upperArmLength - .17 * forearmLength, .0082 * height * armMuscleScale], [.004 * height, -upperArmLength - .64 * forearmLength, .0098 * height * armGirthScale], .0116 * height * armMuscleScale, .0048 * height * armMuscleScale, armBlendRadius);
  armField.ell([.0088 * height * armMuscleScale, -upperArmLength - .29 * forearmLength, -.0062 * height * armMuscleScale], [.0102 * height * armMuscleScale, .285 * forearmLength, .011 * height * armMuscleScale], armBlendRadius, [.03, 0, -.03]);
  armField.ell([-.0086 * height * armMuscleScale, -upperArmLength - .25 * forearmLength, 5e-4 * height], [.0124 * height * armMuscleScale, .315 * forearmLength, .0152 * height * armMuscleScale], armBlendRadius, [0, 0, .05]);
  armField.cap([0, -upperArmLength - .02 * forearmLength, -.0128 * height * armGirthScale], [.0015 * height, -upperArmLength - .95 * forearmLength, -.0098 * height * armGirthScale], .0052 * height, .0046 * height, .006 * height);
  armField.ell([.0052 * height * armGirthScale + .001 * height * jointProminence, -upperArmLength - forearmLength + .0105 * height, -.0104 * height * armGirthScale - .0012 * height * jointProminence], [.0056 * height * jointScale, .0085 * height, .0058 * height * jointScale], .0038 * height);
  if (jointProminence > .3) {
    armField.stroke([.0105 * height * armGirthScale, -upperArmLength - .36 * forearmLength, -.0052 * height * armGirthScale], [.0092 * height * armGirthScale, -upperArmLength - .93 * forearmLength, -.0038 * height * armGirthScale], .0085 * height, -.0026 * height * jointProminence);
  }
  for (const item of [.0018, -.0034]) {
    armField.stroke([-.0092 * height * armGirthScale, -upperArmLength - .7 * forearmLength, item * height], [-.0088 * height * armGirthScale, -upperArmLength - forearmLength, item * .8 * height], .0042 * height, .0019 * height * leanness);
  }
  if (flesh > .3) {
    for (let index = 0; index < 6; index++) {
      const value = index / 6 * Math.PI * 2;
      const value2 = (index + 1) / 6 * Math.PI * 2;
      const value3 = .0125 * height * armGirthScale;
      const value4 = -upperArmLength - .9 * forearmLength;
      armField.stroke([Math.sin(value) * value3 * .75, value4, Math.cos(value) * value3], [Math.sin(value2) * value3 * .75, value4, Math.cos(value2) * value3], .0085 * height, -.0042 * height * flesh);
    }
    armField.stroke([.0105 * height * armGirthScale, -upperArmLength + .004 * height, -.0135 * height * armGirthScale], [.0115 * height * armGirthScale, -upperArmLength - .004 * height, -.0125 * height * armGirthScale], .008 * height, -.0035 * height * flesh);
  }
  const handScale = handSizeFactor * mixBodyValue(1.14, 1, chestBlend) * mixBodyValue(.96, 1.08, bulk);
  const wristY = -upperArmLength - forearmLength;
  const palmLength = dimensions.palm;
  const handSize = height * handScale;
  const digits = createHandDigits(dimensions, height, handScale, jointScale, flesh);
  const palmField = new BodyDistanceField();
  palmField.flat([0, wristY + .01 * height, 0], [0, wristY - .014 * height, 0], [.0086 * height * armGirthScale, .0135 * height * armGirthScale], [.0088 * handSize, .0165 * handSize], .01 * height);
  palmField.flat([.0012 * height, wristY - .2 * palmLength, 0], [.0016 * height, wristY - .99 * palmLength, -4e-4 * height], [.0088 * handSize, .0182 * handSize], [.0074 * handSize, .0226 * handSize], .008 * height);
  palmField.box([.0016 * height, wristY - .58 * palmLength, -3e-4 * height], [.0074 * handSize, .42 * palmLength, .02 * handSize], .006 * height, .006 * height);
  palmField.cap([-.004 * handSize, wristY - .12 * palmLength, .0075 * handSize], digits[4].o, .0095 * handSize, .0086 * handSize, .006 * height);
  palmField.ell([-.0068 * handSize, wristY - .42 * palmLength, .0122 * handSize], [.0104 * handSize, .4 * palmLength, .0114 * handSize], .0088 * height, [-.3, 0, .06]);
  palmField.ell([-.0052 * handSize, wristY - .5 * palmLength, -.0142 * handSize], [.0088 * handSize, .42 * palmLength, .0096 * handSize], .0088 * height);
  for (let index2 = 0; index2 < 4; index2++) {
    const [, value5, value6] = digits[index2].o;
    palmField.ell([-.0044 * handSize, value5 + .13 * palmLength, value6 * .98], [.0062 * handSize, .0082 * height, .0062 * handSize], .0035 * height);
    palmField.ell([.0048 * handSize, value5 + .002 * height, value6], [.0066 * handSize * jointScale, .0085 * height, .0058 * handSize * jointScale], .003 * height);
    if (index2 < 3) {
      const [, value7, value8] = digits[index2 + 1].o;
      const ratio = (value5 + value7) / 2;
      const ratio2 = (value6 + value8) / 2;
      palmField.cap([-4e-4 * handSize, ratio + .1 * palmLength, ratio2], [-8e-4 * handSize, ratio - .0085 * height, ratio2], .0058 * handSize, .0034 * handSize, .004 * height);
      palmField.stroke([.0102 * handSize, ratio + .2 * palmLength, ratio2], [.0092 * handSize, ratio - .004 * height, ratio2], .0084 * handSize, -.0013 * height);
    }
    palmField.stroke([.0096 * handSize, value5 + .16 * palmLength, value6 * .95], [.0098 * handSize, wristY - .06 * palmLength, value6 * .3], .0036 * handSize, .0011 * height * leanness);
  }
  palmField.stroke([-.0112 * handSize, wristY - .44 * palmLength, 2e-4 * handSize], [-.0108 * handSize, wristY - .72 * palmLength, -.0042 * handSize], .0142 * handSize, -.0024 * height);
  palmField.cap([digits[4].o[0] + .001 * height, digits[4].o[1] - .004 * height, digits[4].o[2] - .002 * height], [6e-4 * height, wristY - .8 * palmLength, .0202 * handSize], .0068 * handSize, .0066 * handSize, .006 * height);
  const thighLength = dimensions.thigh;
  const shinLength = dimensions.shin;
  const legBlendRadius = mixBodyValue(.015, .0078, muscleDefinition) * height;
  const legGirthScale = massScale * mixBodyValue(.93, 1.04, muscle) * mixBodyValue(1, 1.06, chestBlend) * (1 + .18 * flesh) * (1 - .06 * boniness);
  const legMuscleScale = mixBodyValue(.8, 1.17, muscle) * massScale * mixBodyValue(1, 1.05, chestBlend) * (1 + .08 * flesh);
  const kneeScale = legGirthScale * jointScale * (1 + .05 * boniness);
  const legField = new BodyDistanceField();
  legField.cap([0, .012 * height, -.002 * height], [0, -thighLength, .002 * height], mixBodyValue(.04, .0445, chestBlend) * height * legGirthScale, .0218 * height * legGirthScale, .018 * height);
  legField.ell([-.0135 * height, -.19 * thighLength, -.001 * height], [.031 * height * legGirthScale, .24 * thighLength, .037 * height * legGirthScale], .016 * height);
  legField.ell([.0025 * height, -.45 * thighLength, .0182 * height * legMuscleScale], [.0185 * height * legMuscleScale, .4 * thighLength, .0196 * height * legMuscleScale], legBlendRadius, [.03, 0, 0]);
  legField.ell([.0182 * height * legMuscleScale, -.5 * thighLength, .0062 * height], [.0188 * height * legMuscleScale, .375 * thighLength, .025 * height * legMuscleScale], legBlendRadius, [.02, 0, .02]);
  legField.ell([-.0132 * height * legMuscleScale, -.79 * thighLength, .0112 * height * legMuscleScale], [.0152 * height * legMuscleScale, .172 * thighLength, .0158 * height * legMuscleScale], legBlendRadius * .75, [0, 0, -.14]);
  legField.ell([.0092 * height * legMuscleScale, -.53 * thighLength, -.0165 * height * legMuscleScale], [.0172 * height * legMuscleScale, .36 * thighLength, .0182 * height * legMuscleScale], legBlendRadius);
  legField.ell([-.0098 * height * legMuscleScale, -.52 * thighLength, -.0165 * height * legMuscleScale], [.0178 * height * legMuscleScale, .37 * thighLength, .0186 * height * legMuscleScale], legBlendRadius);
  for (const [item2, item3] of [[.0152, -.0102], [-.0152, -.0108]]) {
    legField.cap([item2 * .9 * height * legGirthScale, -.8 * thighLength, (item3 - .004) * height * legGirthScale], [item2 * height * legGirthScale, -thighLength - .012 * height, item3 * height * legGirthScale], .0062 * height, .0046 * height, .006 * height);
  }
  legField.ell([0, -thighLength + .001 * height, .001 * height], [.0212 * height * kneeScale, .027 * height, .0202 * height * kneeScale], .01 * height);
  legField.ell([-.016 * height * kneeScale, -thighLength - .004 * height, .004 * height], [.0082 * height, .0155 * height, .0112 * height], .007 * height);
  legField.ell([-4e-4 * height, -thighLength + .0062 * height, .0188 * height * kneeScale], [.0136 * height * jointScale, .0158 * height * jointScale, .0088 * height * jointScale], mixBodyValue(.0055, .0032, leanness) * height, [.1, 0, 0]);
  legField.cap([0, -thighLength - .007 * height, .0192 * height * kneeScale], [4e-4 * height, -thighLength - .034 * height, .0162 * height * kneeScale], .0054 * height, .006 * height, .0045 * height);
  legField.ell([4e-4 * height, -thighLength - .0365 * height, .0158 * height * kneeScale], [.0068 * height, .0085 * height, .0056 * height * jointScale], .005 * height);
  legField.ell([.016 * height * legGirthScale, -thighLength - .026 * height, -.004 * height], [.0058 * height * jointScale, .0082 * height, .006 * height], .006 * height);
  if (flesh > .3) {
    legField.ell([-.0015 * height, -.8 * thighLength, .0078 * height * legGirthScale], [.0268 * height * legGirthScale, .155 * thighLength, .0232 * height * legGirthScale * mixBodyValue(.9, 1.05, flesh)], .005 * height, [-.06, 0, .05]);
    legField.ell([-.0165 * height * legGirthScale, -thighLength - .01 * height, .0035 * height], [.0122 * height, .0235 * height, .0145 * height].map(item4 => item4 * mixBodyValue(.9, 1.1, flesh)), .0045 * height);
    legField.stroke([.019 * height * legGirthScale, -thighLength - .045 * height, .014 * height * legGirthScale], [-.02 * height * legGirthScale, -thighLength - .041 * height, .012 * height * legGirthScale], .013 * height, -.0048 * height * flesh);
  }
  legField.cap([0, -thighLength, -.001 * height], [0, -thighLength - shinLength, -.004 * height], .0205 * height * legGirthScale, .0112 * height * legGirthScale, .01 * height);
  legField.cap([-.002 * height, -thighLength - .09 * shinLength, .0128 * height * legGirthScale], [-.0015 * height, -thighLength - .92 * shinLength, .0052 * height], .0072 * height * legGirthScale, .0062 * height * legGirthScale, mixBodyValue(.008, .0045, leanness) * height);
  legField.ell([.0082 * height * legGirthScale, -thighLength - .31 * shinLength, .0076 * height * legGirthScale], [.0098 * height * legMuscleScale, .29 * shinLength, .0112 * height * legMuscleScale], legBlendRadius * .8, [.02, 0, 0]);
  legField.cap([.0148 * height * legGirthScale, -thighLength - .12 * shinLength, -.0025 * height], [.0092 * height * legGirthScale, -thighLength - .78 * shinLength, -.0035 * height], .0068 * height * legMuscleScale, .0048 * height, legBlendRadius * .8);
  legField.ell([-.0112 * height * legMuscleScale, -thighLength - .285 * shinLength, -.0128 * height * legMuscleScale], [.0172 * height * legMuscleScale, .215 * shinLength, .0205 * height * legMuscleScale], legBlendRadius * .85, [.06, 0, .05]);
  legField.ell([.0108 * height * legMuscleScale, -thighLength - .245 * shinLength, -.0118 * height * legMuscleScale], [.0158 * height * legMuscleScale, .192 * shinLength, .0188 * height * legMuscleScale], legBlendRadius * .85, [.06, 0, -.05]);
  legField.ell([0, -thighLength - .48 * shinLength, -.0068 * height * legMuscleScale], [.0172 * height * legMuscleScale, .225 * shinLength, .0142 * height * legMuscleScale], .007 * height);
  legField.cap([0, -thighLength - .62 * shinLength, -.0122 * height], [0, -thighLength - shinLength, -.0158 * height], .0064 * height * legGirthScale, .0046 * height * jointScale, .0055 * height);
  legField.cap([0, -thighLength - shinLength + .01 * height, -.004 * height], [0, -thighLength - shinLength - .026 * height, -.002 * height], .0122 * height * legGirthScale, .0135 * height * legGirthScale, .008 * height);
  legField.ell([-.0112 * height * legGirthScale, -thighLength - shinLength + .0065 * height, 8e-4 * height], [.0062 * height * jointScale, .0088 * height, .008 * height], .0058 * height);
  legField.ell([.0112 * height * legGirthScale, -thighLength - shinLength + .001 * height, -.0025 * height], [.006 * height * jointScale, .0088 * height, .007 * height], .0058 * height);
  const armCos = Math.cos(bindArmAngle);
  const armSin = Math.sin(bindArmAngle);
  const legCos = Math.cos(bindLegAngle);
  const legSin = Math.sin(bindLegAngle);
  const hipHalf = dimensions.hipHalf;
  const sampleArmInBindPose = (x, y, z) => {
    const value9 = Math.abs(x) - shoulderHalf;
    const value10 = y - shoulderY;
    return armField.at(value9 * armCos + value10 * armSin, -value9 * armSin + value10 * armCos, z);
  };
  const sampleLegInBindPose = (x, y, z) => {
    const value9 = Math.abs(x) - hipHalf;
    const value10 = y - hipJointY;
    return legField.at(value9 * legCos + value10 * legSin, -value9 * legSin + value10 * legCos, z);
  };
  const armJoinRadius = .02 * height;
  const legJoinRadius = .022 * height;
  const flexScale = (mixBodyValue(.42, 1.18, muscle) + .25 * flesh) * mixBodyValue(1, .86, chestBlend) * height;
  const asymmetricFalloff = (x, y, z, w) => smoothBodyStep(1, 0, x < y ? (y - x) / z : (x - y) / w);
  const sampleLimbFlex = (value9, value10, value11, value12, value13 = false) => {
    const value14 = value9 < 0 ? -1 : 1;
    const matches = value10 > hipJointY + .04 * height;
    const value15 = Math.abs(value9) - (matches ? shoulderHalf : hipHalf);
    const value16 = value10 - (matches ? shoulderY : hipJointY);
    const value17 = matches ? armCos : legCos;
    const value18 = matches ? armSin : legSin;
    const value19 = value15 * value18 - value16 * value17;
    const value20 = value15 * value17 + value16 * value18;
    const value21 = Math.hypot(value20, value11) || 1;
    const ratio3 = value20 / value21;
    const ratio4 = value11 / value21;
    let result;
    let result2;
    let result3 = 0;
    let result4 = 0;
    let result5 = 0;
    let result6;
    if (matches) {
      const value22 = ratio4 * .97 - ratio3 * .24;
      result = (.0135 * asymmetricFalloff(value19, .52 * upperArmLength, .32 * upperArmLength, .27 * upperArmLength) - .0035 * asymmetricFalloff(value19, .88 * upperArmLength, .12 * upperArmLength, .1 * upperArmLength)) * smoothBodyStep(0, .95, value22) - .0045 * asymmetricFalloff(value19, .48 * upperArmLength, .34 * upperArmLength, .34 * upperArmLength) * smoothBodyStep(.1, .9, -value22) + .006 * asymmetricFalloff(value19, upperArmLength + .2 * forearmLength, .17 * forearmLength, .34 * forearmLength) * smoothBodyStep(-.1, .95, ratio4 * .6 + ratio3 * .8) + .0065 / mixBodyValue(.42, 1.18, muscle) * asymmetricFalloff(value19, upperArmLength + .004 * height, .03 * height, .024 * height) * smoothBodyStep(.45, .95, -ratio4);
      result2 = .0085 * asymmetricFalloff(value19, .15 * upperArmLength, .44 * upperArmLength, .3 * upperArmLength) * smoothBodyStep(-.1, .9, ratio3);
      result6 = .7 * smoothBodyFalloff(value19, upperArmLength, .032 * height) * smoothBodyStep(.2, .85, value22);
      const value23 = halfWidth.at(Math.min(value10, profileY(.755)));
      const value24 = unitBodyValue((value16 + .175 * height) / (.15 * height));
      const value25 = value13 ? 0 : smoothBodyStep(.45, 1, value24);
      const value26 = value24 * smoothBodyStep(.055 * height, -.03 * height, value16) * smoothBodyStep(.35, 1, Math.abs(value9) / value23) * (value13 ? 1 : smoothBodyStep(-.012 * height, -.034 * height, value20));
      result3 = Math.max(0, shoulderHalf + mixBodyValue(.006, .03, value25) * height - value23) * value26;
      result4 = mixBodyValue(.022, .04, value25) * height * value24 * value26;
      result5 = -.013 * height * smoothBodyStep(.062 * height, .012 * height, value19) * smoothBodyStep(-.05 * height, -.02 * height, value19) * smoothBodyStep(0, .8, -ratio4) * smoothBodyStep(-.044 * height, -.03 * height, value20);
    } else {
      result = .0085 * asymmetricFalloff(value19, .56 * thighLength, .36 * thighLength, .28 * thighLength) * smoothBodyStep(0, .9, ratio4) + .0075 * asymmetricFalloff(value19, .6 * thighLength, .34 * thighLength, .3 * thighLength) * smoothBodyStep(.1, .9, -ratio4) + .0095 * height / flexScale * (asymmetricFalloff(value19, thighLength - .024 * height, .03 * height, .022 * height) + asymmetricFalloff(value19, thighLength + .022 * height, .02 * height, .026 * height)) * smoothBodyStep(.35, .9, ratio4) + (.0052 + .004 * flesh) * height / flexScale * (smoothBodyFalloff(value19, thighLength - .034 * height, .022 * height) + smoothBodyFalloff(value19, thighLength + .034 * height, .022 * height)) * smoothBodyStep(.2, .9, -ratio4);
      result6 = smoothBodyFalloff(value19, thighLength + .004 * height, .042 * height) * smoothBodyStep(.1, .75, -ratio4);
      const value27 = thighLength + mixBodyValue(.33, .27, smoothBodyStep(-.5, .5, ratio3)) * shinLength;
      result2 = (.0115 * asymmetricFalloff(value19, value27 - .02 * shinLength, .18 * shinLength, .18 * shinLength) * mixBodyValue(1, .72, smoothBodyStep(.5, .1, Math.abs(ratio3))) - .0045 * asymmetricFalloff(value19, value27 + .27 * shinLength, .11 * shinLength, .3 * shinLength)) * smoothBodyStep(-.1, .75, -ratio4);
    }
    const value28 = result6 > .12 || Math.abs(result) >= Math.abs(result2);
    const value29 = (value28 ? result : result2) * flexScale;
    const distance = Math.hypot(result3, result4);
    value12[5] = 0;
    if (distance > Math.abs(value29)) {
      value12[0] = result3 / distance * value14;
      value12[1] = result4 / distance;
      value12[2] = 0;
      value12[3] = raisedArmFlex + (value14 < 0 ? rightFlexFlag : 0);
      value12[4] = 1;
      return distance;
    }
    value12[4] = 0;
    if (result5 < -Math.abs(value29)) {
      value12[0] = ratio3 * value17 * value14;
      value12[1] = ratio3 * value18;
      value12[2] = ratio4;
      value12[3] = raisedArmFlex + (value14 < 0 ? rightFlexFlag : 0);
      return result5;
    }
    value12[0] = ratio3 * value17 * value14;
    value12[1] = ratio3 * value18;
    value12[2] = ratio4;
    value12[3] = (matches ? value28 ? elbowFlex : shoulderFlex : value28 ? kneeFlex : ankleFlex) + (value14 < 0 ? rightFlexFlag : 0);
    value12[5] = result6 > .12 ? result6 : 0;
    return value29;
  };
  return {
    spec: body,
    d: dimensions,
    h: height,
    fem: chestBlend,
    mass: massScale,
    cut: muscleDefinition,
    bony: boniness,
    flesh,
    old: faceLines,
    lean: leanness,
    knob: jointProminence,
    lines: neckLandmarks,
    y: profileY,
    torso: skinTorso.at,
    drape: drapeTorso.at,
    neckR: neckRadiusFraction * height,
    arm: armField.at,
    palm: palmField.at,
    hand: digits,
    leg: legField.at,
    armOut: (x, y, z, w) => {
      w[0] = shoulderHalf + x * armCos - y * armSin;
      w[1] = shoulderY + x * armSin + y * armCos;
      w[2] = z;
    },
    legOut: (x, y, z, w) => {
      w[0] = hipHalf + x * legCos - y * legSin;
      w[1] = hipJointY + x * legSin + y * legCos;
      w[2] = z;
    },
    armB: sampleArmInBindPose,
    legB: sampleLegInBindPose,
    work: sampleLimbFlex,
    whole: (x, y, z) => {
      let result = skinTorso.at(x, y, z);
      if (y > shoulderY - (upperArmLength + forearmLength + palmLength) * armCos - .1 && Math.abs(x) > shoulderHalf * .4) {
        result = smoothFieldMinimum(result, sampleArmInBindPose(x, y, z), armJoinRadius);
      }
      if (y < hipJointY + .12) {
        result = smoothFieldMinimum(result, sampleLegInBindPose(x, y, z), legJoinRadius);
      }
      return result;
    }
  };
}
// Construct the left index through little finger followed by the thumb, with a local basis, bent path and distance samplers in both digit and arm coordinates.
function createHandDigits(dimensions, height, handScale, jointScale, flesh) {
  const wristY = -(dimensions.upperArm + dimensions.foreArm);
  const palmLength = dimensions.palm;
  const fingerLength = dimensions.fingers * handSizeFactor;
  const digits = [];
  const createDigit = (value, value2, value3, value4, value5, value6, items, thumb) => {
    const apply = value9 => {
      const ratio = 1 / Math.hypot(...value9);
      return [value9[0] * ratio, value9[1] * ratio, value9[2] * ratio];
    };
    const items2 = apply(value3).map(item7 => -item7);
    const value7 = value2[0] * items2[0] + value2[1] * items2[1] + value2[2] * items2[2];
    const value8 = apply([value2[0] - items2[0] * value7, value2[1] - items2[1] * value7, value2[2] - items2[2] * value7]);
    const items3 = [value8[1] * items2[2] - value8[2] * items2[1], value8[2] * items2[0] - value8[0] * items2[2], value8[0] * items2[1] - value8[1] * items2[0]];
    const items4 = [...value8, ...items2, ...items3];
    const to = value9 => [0, 1, 2].map(item7 => value[item7] + items4[item7] * value9[0] + items4[3 + item7] * value9[1] + items4[6 + item7] * value9[2]);
    const at = items.map(item7 => [-Math.sin(value6 * item7 * item7) * value4 * item7 * .62, -Math.cos(value6 * item7 * item7) * value4 * item7, 0]);
    const own = createDigitDistanceField(at, value5 * height * handScale, height, jointScale, flesh, thumb);
    return {
      o: value,
      m: items4,
      at,
      r: value5 * height * handScale,
      thumb,
      path: [to([0, .34 * palmLength, 0]), ...at.map(to)],
      to,
      own,
      arm: (x, y, z) => {
        x -= value[0];
        y -= value[1];
        z -= value[2];
        return own(x * items4[0] + y * items4[1] + z * items4[2], x * items4[3] + y * items4[4] + z * items4[5], x * items4[6] + y * items4[7] + z * items4[8]);
      }
    };
  };
  for (const [item, item2, item3, item4, item5, item6] of [[.04, .0166, .94, .0058, .16, .085], [0, .0056, 1.02, .006, .19, .02], [.045, -.0055, .95, .0057, .25, -.05], [.16, -.016, .77, .005, .32, -.13]]) {
    digits.push(createDigit([.0012 * height, wristY - palmLength * (1 - item), item2 * height * handScale], [1, 0, 0], [0, -1, item6], fingerLength * item3, item4, item5, [0, .43, .73, .92], false));
  }
  digits.push(createDigit([-palmLength * .1, wristY - palmLength * .35, palmLength * .45], [.72, 0, .7], [-.12, -.83, .55 * handScale], .049 * height * handSizeFactor, .0069, .12, [0, .52, .9], true));
  return digits;
}
// Join tapered segments with pads and knuckles in digit space, using a separate three-point radius profile and an extra pad for the thumb.
function createDigitDistanceField(points, radius, height, jointScale, flesh, isThumb) {
  const field = new BodyDistanceField();
  const segmentCount = points.length - 1;
  const radiusFactors = isThumb ? [1.16, 1.02, .92] : [1.05, 1.01, .95, .84];
  const waistFactor = mixBodyValue(.045, -.04, flesh);
  const knuckleScale = mixBodyValue(jointScale, .96, flesh * .6);
  for (let index = 0; index < segmentCount; index++) {
    const point = points[index];
    const point2 = points[index + 1];
    const distance = Math.hypot(point2[0] - point[0], point2[1] - point[1]);
    const angle = Math.atan2(point2[0] - point[0], point[1] - point2[1]);
    const matches = index === segmentCount - 1;
    const value = matches ? .62 : .52;
    field.cap(point, point2, radiusFactors[index] * radius, radiusFactors[index + 1] * radius, .0014 * height, -waistFactor * radius);
    field.ell([mixBodyValue(point[0], point2[0], value) - .26 * radius, mixBodyValue(point[1], point2[1], value), 0], [(matches ? .8 : .84) * radius, (matches ? .6 : .46) * distance, (isThumb && matches ? 1.1 : .93) * radius], .0018 * height, [0, 0, angle]);
    if (index) {
      field.ell([point[0] + .2 * radius, point[1], 0], [.9 * radius * radiusFactors[index] * knuckleScale, 1.2 * radius, 1.035 * radius * radiusFactors[index] * knuckleScale], .0019 * height, [0, 0, angle]);
    }
  }
  if (isThumb) {
    field.ell([-.1 * radius, .4 * points[1][1], -1.35 * radius], [.78 * radius, -.62 * points[1][1], 1.45 * radius], .0025 * height);
  }
  return field.at;
}

export { chestBlendForBody, createAthleteBodyFields, headScaleForBody }
