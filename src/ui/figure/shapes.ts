import type { Point } from '../../core/pose';

// Outlines for body parts. All angles and widths follow from the joints; sizes match a figure
// that stands 140 units tall in the 200 × 200 drawing area.

/** [position along the bone from 0 to 1, width towards the front, width towards the back] */
type Station = readonly [number, number, number];

// Neighbouring bones share their width at the joint, and a disc of that radius closes the bend.
export const joints = { hip: 9.4, knee: 5, elbow: 3.8, shoulder: 5.9 };

export const profiles = {
  thigh: [[0, 8.6, 9.6], [0.3, 8.5, 8.2], [0.65, 6.9, 6.4], [1, 5, 5]],
  shin: [[0, 5, 5], [0.25, 4.3, 6.4], [0.5, 3.7, 5.3], [0.8, 3, 3.3], [1, 2.9, 3]],
  shortsLeg: [[0.32, 9.1, 9.2], [0.54, 8.6, 8.3]],
  upperArm: [[0, 5.9, 5.9], [0.3, 5.3, 5.2], [0.65, 4.4, 4.7], [1, 3.8, 3.8]],
  forearm: [[0, 3.8, 3.8], [0.25, 4.3, 4], [0.6, 3.3, 3.2], [1, 2.4, 2.4]],
  // From the neck down to the hip, so that the front is on the same side as in the legs.
  torso: [[-0.04, 4, 4.8], [0.06, 6.6, 7.2], [0.24, 9.8, 8.2], [0.46, 9.2, 7.6], [0.7, 8, 7], [1, 8.4, 9.8]],
  shortsWaist: [[0.73, 8.4, 7.6], [0.86, 8.5, 9]],
  neck: [[0.3, 4, 4.2], [0.8, 4.2, 4.5], [1.2, 5.4, 6]],
  thighBack: [[0, 7, 7], [0.3, 8, 7.4], [0.65, 6.5, 6.2], [1, 4.9, 4.9]],
  shinBack: [[0, 4.9, 4.9], [0.25, 5.8, 5.4], [0.5, 4.8, 4.5], [0.8, 3, 3], [1, 2.8, 2.8]],
  shortsWaistBack: [[0.83, 11.9, 11.9], [0.92, 13.6, 13.6], [1.02, 15.4, 15.4], [1.14, 16.5, 16.5], [1.27, 16.8, 16.8]],
  shortsLegBack: [[0.25, 9, 7.6], [0.4, 8.8, 7.5], [0.54, 8.4, 7.4]],
} satisfies Record<string, Station[]>;

/** Closed outline around the bone from `a` to `b`. The front lies to the left of the direction of travel. */
export function boneShape(a: Point, b: Point, stations: readonly Station[]): string {
  const [front, back] = boneSides(a, b, stations);
  const returning = [...back].reverse();
  return `M${xy(front[0]!)}${curve(front)}L${xy(returning[0]!)}${curve(returning)}Z`;
}

/** Points along the front and the back of a bone, both from `a` to `b`. */
export function boneSides(a: Point, b: Point, stations: readonly Station[]): [Point[], Point[]] {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const [ux, uy] = direction(a, b);
  const at = (t: number, width: number): Point => [a[0] + dx * t + uy * width, a[1] + dy * t - ux * width];
  return [stations.map(([t, width]) => at(t, width)), stations.map(([t, , width]) => at(t, -width))];
}

export function disc([x, y]: Point, r: number): string {
  return `M${xy([x - r, y])}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0Z`;
}

/** Two bones as one outline that bends smoothly at the joint between them. */
export function limb(root: Point, joint: Point, tip: Point, upper: readonly Station[], lower: readonly Station[], radius: number): string {
  const [upperFront, upperBack] = boneSides(root, joint, upper);
  const [lowerFront, lowerBack] = boneSides(joint, tip, lower);
  const front = joinSides(upperFront, joint, lowerFront);
  const back = joinSides(upperBack, joint, lowerBack).reverse();
  return `M${xy(front[0]!)}${curve(front)}L${xy(back[0]!)}${curve(back)}Z${disc(joint, radius)}`;
}

/** Rounds the outer side of a bend and lets the two edges meet in one corner on the inner side. */
function joinSides(upper: Point[], joint: Point, lower: Point[]): Point[] {
  const [end, begin] = [upper[upper.length - 1]!, lower[0]!];
  const along = direction(upper[upper.length - 2]!, end);
  const advance = (begin[0] - end[0]) * along[0] + (begin[1] - end[1]) * along[1];
  const half: Point = [(end[0] + begin[0]) / 2 - joint[0], (end[1] + begin[1]) / 2 - joint[1]];
  const width = Math.hypot(end[0] - joint[0], end[1] - joint[1]);
  const shrink = Math.max(Math.hypot(half[0], half[1]) / width, 0.1);
  const pushed = (factor: number): Point => [joint[0] + half[0] * factor, joint[1] + half[1] * factor];
  if (advance > 2) return [...upper, pushed(1 / shrink), ...lower];
  return [...upper.slice(0, -1), pushed(Math.min(1.8, 1 / shrink ** 2)), ...lower.slice(1)];
}

/** Shorts from the waist to the middle of the thigh in one piece, so that the hip bends smoothly. */
export function shorts(neck: Point, hip: Point, knee: Point): string {
  const [frontWaist, backWaist] = boneSides(neck, hip, profiles.shortsWaist);
  const [frontLeg, backLeg] = boneSides(hip, knee, profiles.shortsLeg);
  // Behind the hip the outline follows an arc from square to the torso to square to the thigh.
  const [torso, thigh] = [direction(neck, hip), direction(hip, knee)];
  const middle = direction([0, 0], [torso[0] + thigh[0], torso[1] + thigh[1]]);
  const halfBend = (Math.acos(Math.min(1, middle[0] * thigh[0] + middle[1] * thigh[1])) * 180) / Math.PI;
  const spread = halfBend * 0.8;
  const seat = (spread > 8 ? [spread, 0, -spread] : [0]).map((degrees) => place(hip, turn(middle, 90 + degrees), [9.8, 0]));
  const front = [frontWaist[0]!, ...frontLeg];
  const back = [...backWaist, ...seat, ...backLeg].reverse();
  const outline = `M${xy(front[0]!)}${curve(front)}L${xy(back[0]!)}${curve(back)}Z`;
  // The separate leg closes the fold in front of a deeply bent hip.
  return outline + disc(hip, joints.hip) + boneShape(hip, knee, profiles.shortsLeg);
}

/** Open line through all points. */
export function openCurve(points: readonly Point[]): string {
  return `M${xy(points[0]!)}${curve(points)}`;
}

/** Outline given relative to an origin, with `forward` as x axis and the axis 90° clockwise of it as y. */
export function placedShape(origin: Point, forward: Point, outline: readonly Point[]): string {
  return closedCurve(outline.map((p) => place(origin, forward, p)));
}

export function place(origin: Point, [fx, fy]: Point, [x, y]: Point): Point {
  return [origin[0] + fx * x - fy * y, origin[1] + fy * x + fx * y];
}

export function direction(a: Point, b: Point): Point {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [(b[0] - a[0]) / length, (b[1] - a[1]) / length];
}

export function turn([x, y]: Point, degrees: number): Point {
  const r = (degrees * Math.PI) / 180;
  return [x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r)];
}

/** Smooth closed curve through all points. */
export function closedCurve(points: readonly Point[]): string {
  const n = points.length;
  const round = [points[n - 1]!, ...points, points[0]!, points[1]!];
  return `M${xy(points[0]!)}${segments(round)}Z`;
}

function curve(points: readonly Point[]): string {
  return segments([points[0]!, ...points, points[points.length - 1]!]);
}

/** Catmull-Rom spline as Bézier segments; the first and last point only set the direction. */
function segments(points: readonly Point[]): string {
  let path = '';
  for (let i = 1; i < points.length - 2; i++) {
    const [p0, p1, p2, p3] = [points[i - 1]!, points[i]!, points[i + 1]!, points[i + 2]!];
    const c1: Point = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Point = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    path += `C${xy(c1)} ${xy(c2)} ${xy(p2)}`;
  }
  return path;
}

function xy([x, y]: Point): string {
  return `${Math.round(x * 100) / 100} ${Math.round(y * 100) / 100}`;
}

/** x points towards the face, y towards the neck, origin is the centre of the skull. */
export const headSide: Point[] = [
  [0, -9.4], [5, -7.6], [7.2, -3.6], [7.3, -0.8], [8.7, 1.7], [7.3, 2.9], [7.2, 5], [6.4, 8.2], [3.6, 9],
  [-0.5, 7], [-4.6, 6.2], [-7.4, 2.4], [-8.4, -2], [-5.6, -7.4],
];
export const hairSide: Point[] = [
  [0, -10], [5.4, -8.2], [7.3, -4.6], [3.4, -4.6], [1.4, -1.6], [0.2, 2], [-3.4, 4.6], [-6.6, 4.4], [-8.4, 1.6],
  [-9, -2.4], [-6, -8],
];
export const headBack: Point[] = [
  [0, -9.6], [5.4, -7.4], [7.4, -1.6], [6.6, 4.4], [3.6, 8.6], [0, 9.4], [-3.6, 8.6], [-6.6, 4.4], [-7.4, -1.6], [-5.4, -7.4],
];
export const hairBack: Point[] = [
  [0, -10.2], [5.8, -8], [8, -1.8], [6.6, 4], [3.4, 5.6], [0, 5.9], [-3.4, 5.6], [-6.6, 4], [-8, -1.8], [-5.8, -8],
];

/** x points to the toes, y to the sole, origin is the ankle. */
export const shoe: Point[] = [
  [-3.2, -2.8], [3.2, -2.8], [7, 0.4], [10.6, 1.8], [10.8, 5.5], [4, 5.5], [-3.6, 5.5], [-5.2, 4], [-4.8, 0.4],
];
/** The toes bend up at the ball of the foot, which is this far from the ankle. */
export const ball: Point = [10, 5.5];
export const toeCap: Point[] = [[-1, -3.8], [2.6, -3], [5, -1.6], [5, -0.2], [3.4, 0], [-1, 0]];

/** Seen from behind with the toes hanging down: y points to the toes. */
export const shoeBack: Point[] = [
  [0, -3.4], [3.2, -2.6], [4.1, 2], [4.3, 6.6], [3, 10.4], [0, 11.6], [-3, 10.4], [-4.3, 6.6], [-4.1, 2], [-3.2, -2.6],
];

/** x points along the forearm, origin is the grip. The three hands have matching points so that they can blend. */
export const fist: Point[] = [
  [-4.6, -2.4], [-1, -3.6], [2.6, -3.5], [4.2, -1], [4, 2], [1.6, 3.7], [-2, 3.4], [-4.8, 2.4],
];
export const openHand: Point[] = [
  [-4.6, -2.4], [0, -3], [5, -2.4], [8.6, -0.4], [8, 1.6], [3, 2.6], [-1, 2.8], [-4.8, 2.4],
];
/** Palm on the floor: x points to the fingertips, y to the floor, origin is 3 above the floor. */
export const flatHand: Point[] = [
  [-4, -2.8], [0, -3], [4.4, -0.8], [9.6, 1.2], [10.6, 2.4], [9, 3], [0, 3], [-3.6, 2.8],
];
