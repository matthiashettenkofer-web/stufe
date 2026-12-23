/** Position in a drawing area of 200 × 200, y grows downwards. */
export type Point = readonly [number, number];

export const jointNames = [
  'head', 'neck', 'hip',
  'shoulderL', 'shoulderR', 'elbowL', 'elbowR', 'handL', 'handR',
  'hipL', 'hipR', 'kneeL', 'kneeR', 'footL', 'footR',
] as const;

/** `head` is the centre of the skull, `neck` its base, `hand` the grip, `foot` the ankle. */
export type Joint = (typeof jointNames)[number];

export type Pose = Record<Joint, Point>;

export type Prop =
  | { kind: 'floor' | 'wall' | 'bar'; at: number }
  | { kind: 'kettlebell'; hand: 'L' | 'R' | 'both' };

/**
 * Side views face right: the front of an upright body points to the right, and R is the near side.
 */
export type FigureSpec = {
  id: string;
  label: string;
  start: Pose;
  end: Pose;
  props: Prop[];
  /** Elbows or knees whose limb points towards or away from the viewer and so changes its drawn length. */
  foreshortened?: Joint[];
  /** Positions passed between start and end, for movements that are not one direct path. */
  between?: Pose[];
  /** Default is 'side'. */
  view?: 'side' | 'back';
};

export function distance(a: Point, b: Point): number {
  return Math.hypot(b[0] - a[0], b[1] - a[1]);
}

/** Moves every joint on a straight line; t is limited to 0–1. */
export function interpolatePose(a: Pose, b: Pose, t: number): Pose {
  const k = Math.min(1, Math.max(0, t));
  const mix = (from: number, to: number) => from * (1 - k) + to * k;
  return Object.fromEntries(
    jointNames.map((joint) => [joint, [mix(a[joint][0], b[joint][0]), mix(a[joint][1], b[joint][1])]]),
  ) as unknown as Pose;
}
