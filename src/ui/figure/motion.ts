import { distance, interpolatePose, type FigureSpec, type Joint, type Point, type Pose } from '../../core/pose';

// interpolatePose moves joints on straight lines, which shortens limbs between two poses.
// This module keeps the bones at their length: limbs swing around their root joint, and hands
// and feet that rest on something stay where they are while the elbow or knee gives way.

const PLANTED = 0.5;
const FOOT_LIFT = 7;
const ANKLE_HEIGHT = 5;

type Limb = { root: Joint; middle: Joint; tip: Joint };

const arms: Limb[] = [
  { root: 'shoulderL', middle: 'elbowL', tip: 'handL' },
  { root: 'shoulderR', middle: 'elbowR', tip: 'handR' },
];
const legs: Limb[] = [
  { root: 'hipL', middle: 'kneeL', tip: 'footL' },
  { root: 'hipR', middle: 'kneeR', tip: 'footR' },
];

/** Pose at `position`, where whole numbers are the authored poses: 0 is start, the last one is end. */
export function poseAlong(spec: FigureSpec, position: number): Pose {
  const keys = [spec.start, ...(spec.between ?? []), spec.end];
  const index = Math.min(keys.length - 2, Math.max(0, Math.floor(position)));
  const floor = spec.props.flatMap((p) => (p.kind === 'floor' ? [p.at] : []))[0] ?? Infinity;
  return keepLengths(keys[index]!, keys[index + 1]!, position - index, floor);
}

function keepLengths(a: Pose, b: Pose, t: number, floor: number): Pose {
  const pose = interpolatePose(a, b, t);

  // Straight legs on a planted foot, as in the push-up: the hip moves on an arc around the foot.
  // A straight path would be shorter and bend the knees on the way.
  for (const leg of legs) {
    if (distance(a[leg.tip], b[leg.tip]) >= PLANTED || !isStraight(a, leg) || !isStraight(b, leg)) continue;
    pose[leg.root] = swing(a, b, t, leg.tip, leg.root, pose[leg.tip]);
    pose.hip = pose[leg.root];
  }

  pose.neck = swing(a, b, t, 'hip', 'neck', pose.hip);
  pose.head = swing(a, b, t, 'neck', 'head', pose.neck);
  for (const { root } of arms) pose[root] = swing(a, b, t, 'neck', root, pose.neck);

  for (const { root, middle, tip } of [...arms, ...legs]) {
    pose[middle] = swing(a, b, t, root, middle, pose[root]);
    const free = swing(a, b, t, middle, tip, pose[middle]);
    const planted = distance(a[tip], b[tip]) < PLANTED;
    const isLeg = root.startsWith('hip');
    // A foot on its way to another place lifts a little instead of dragging along the floor.
    const travel = distance(a[tip], b[tip]);
    const lowest = isLeg ? floor - ANKLE_HEIGHT - Math.min(FOOT_LIFT, travel / 10) * Math.sin(Math.PI * t) : Infinity;
    if (!planted && free[1] <= lowest) {
      pose[tip] = free;
      continue;
    }
    const target = planted ? pose[tip] : ([free[0], lowest] as const);
    const upper = mix(distance(a[root], a[middle]), distance(b[root], b[middle]), t);
    const lower = mix(distance(a[middle], a[tip]), distance(b[middle], b[tip]), t);
    const side = bend(a, root, middle, tip) + bend(b, root, middle, tip);
    pose[middle] = jointBetween(pose[root], target, upper, lower, Math.sign(side) || 1);
    pose[tip] = target;
  }
  return pose;
}

function isStraight(pose: Pose, { root, middle, tip }: Limb): boolean {
  const length = distance(pose[root], pose[middle]) + distance(pose[middle], pose[tip]);
  return distance(pose[root], pose[tip]) > 0.999 * length;
}

/** Turns the bone from `from` to `to` the short way round instead of cutting the corner. */
function swing(a: Pose, b: Pose, t: number, from: Joint, to: Joint, origin: Point): Point {
  const angleA = Math.atan2(a[to][1] - a[from][1], a[to][0] - a[from][0]);
  const angleB = Math.atan2(b[to][1] - b[from][1], b[to][0] - b[from][0]);
  const turn = Math.atan2(Math.sin(angleB - angleA), Math.cos(angleB - angleA));
  const length = mix(distance(a[from], a[to]), distance(b[from], b[to]), t);
  const angle = angleA + turn * Math.min(1, Math.max(0, t));
  return [origin[0] + length * Math.cos(angle), origin[1] + length * Math.sin(angle)];
}

/** Which side of the line from root to tip the middle joint is on, and how far. */
function bend(pose: Pose, root: Joint, middle: Joint, tip: Joint): number {
  const [rx, ry] = pose[root];
  const [tx, ty] = pose[tip];
  const [mx, my] = pose[middle];
  return ((tx - rx) * (my - ry) - (ty - ry) * (mx - rx)) / Math.max(1, distance(pose[root], pose[tip]));
}

/** Middle joint of a two-bone limb with fixed ends. */
function jointBetween(root: Point, tip: Point, upper: number, lower: number, side: number): Point {
  const reach = Math.max(distance(root, tip), 0.001);
  const along = (upper * upper - lower * lower + reach * reach) / (2 * reach);
  const across = side * Math.sqrt(Math.max(0, upper * upper - along * along));
  const [ux, uy] = [(tip[0] - root[0]) / reach, (tip[1] - root[1]) / reach];
  return [root[0] + ux * along - uy * across, root[1] + uy * along + ux * across];
}

function mix(a: number, b: number, t: number): number {
  const k = Math.min(1, Math.max(0, t));
  return a * (1 - k) + b * k;
}

const REST_MS = 500;
const SINGLE_MS = 1800;
const STEP_MS = 1300;

/** Position on the way from 0 to `last` and back at a given time, easing in and out of every pose. */
export function progressAt(ms: number, last: number): { position: number; period: number } {
  const step = last === 1 ? SINGLE_MS : STEP_MS;
  const way = step * last;
  const period = 2 * (way + REST_MS);
  const now = ms % period;
  const half = period / 2;
  const forward = Math.min(1, Math.max(0, ((now < half ? now : period - now) - REST_MS / 2) / way)) * last;
  const index = Math.floor(forward);
  const t = forward - index;
  return { position: index + (1 - Math.cos(Math.PI * t)) / 2, period };
}
