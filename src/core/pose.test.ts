import { describe, expect, it } from 'vitest';
import { poses } from '../ui/figure/poses';
import { distance, interpolatePose, jointNames, type FigureSpec, type Joint, type Pose } from './pose';

const poseAt = (value: number) =>
  Object.fromEntries(jointNames.map((joint, i) => [joint, [value + i, value]])) as unknown as Pose;

describe('interpolatePose', () => {
  const a = poseAt(10);
  const b = poseAt(50);

  it('returns the start at 0 and the end at 1', () => {
    expect(interpolatePose(a, b, 0)).toEqual(a);
    expect(interpolatePose(a, b, 1)).toEqual(b);
  });

  it('returns the midpoint at 0.5', () => {
    expect(interpolatePose(a, b, 0.5)).toEqual(poseAt(30));
  });

  it('limits t to the range 0 to 1', () => {
    expect(interpolatePose(a, b, 2)).toEqual(b);
    expect(interpolatePose(a, b, -1)).toEqual(a);
  });
});

const limbs: [Joint, Joint, Joint][] = [
  ['shoulderL', 'elbowL', 'handL'],
  ['shoulderR', 'elbowR', 'handR'],
  ['hipL', 'kneeL', 'footL'],
  ['hipR', 'kneeR', 'footR'],
];

const keyPoses = (spec: FigureSpec) => [spec.start, ...(spec.between ?? []), spec.end];

it('contains the four style samples', () => {
  expect(poses.map((spec) => spec.id)).toEqual(['pushup-full', 'pullup-full', 'kettlebell-swing', 'turkish-getup']);
});

describe.each(poses)('$label', (spec) => {
  it('keeps every joint inside the drawing area', () => {
    for (const pose of keyPoses(spec)) {
      for (const value of jointNames.flatMap((joint) => pose[joint])) {
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThanOrEqual(200);
      }
    }
  });

  it('keeps limb lengths within 15 % of the start', () => {
    for (const [root, middle, tip] of limbs) {
      if (spec.foreshortened?.includes(middle)) continue;
      for (const [from, to] of [[root, middle], [middle, tip]] as const) {
        const length = distance(spec.start[from], spec.start[to]);
        for (const pose of keyPoses(spec)) {
          const change = Math.abs(distance(pose[from], pose[to]) / length - 1);
          expect(change, `${from}-${to}`).toBeLessThanOrEqual(0.15);
        }
      }
    }
  });
});
