import { describe, expect, it } from 'vitest';
import { distance, type Joint, type Pose } from '../../core/pose';
import { poseAlong, progressAt } from './motion';
import { poses } from './poses';

const spec = (id: string) => poses.find((p) => p.id === id)!;
const steps = Array.from({ length: 21 }, (_, i) => i / 20);

const limbs: [Joint, Joint, Joint][] = [
  ['shoulderL', 'elbowL', 'handL'],
  ['shoulderR', 'elbowR', 'handR'],
  ['hipL', 'kneeL', 'footL'],
  ['hipR', 'kneeR', 'footR'],
];

/** Interior angle at the middle joint in degrees; 180 is a straight limb. */
function angle(pose: Pose, [root, middle, tip]: [Joint, Joint, Joint]) {
  const [a, b, c] = [distance(pose[root], pose[middle]), distance(pose[middle], pose[tip]), distance(pose[root], pose[tip])];
  return (Math.acos(Math.max(-1, Math.min(1, (a * a + b * b - c * c) / (2 * a * b)))) * 180) / Math.PI;
}

describe('poseAlong', () => {
  it.each(poses)('$label: starts at start and stops at end', (s) => {
    const last = (s.between?.length ?? 0) + 1;
    for (const [drawn, authored] of [[poseAlong(s, 0), s.start], [poseAlong(s, last), s.end]] as const) {
      for (const joint of Object.keys(authored) as Joint[]) expect(distance(drawn[joint], authored[joint]), joint).toBeLessThan(0.01);
    }
  });

  it.each(poses)('$label: keeps limb lengths during the motion', (s) => {
    const keys = [s.start, ...(s.between ?? []), s.end];
    for (let i = 0; i < keys.length - 1; i++) {
      for (const t of steps) {
        const pose = poseAlong(s, i + t);
        for (const [from, to] of limbs.flatMap(([a, b, c]) => [[a, b], [b, c]] as const)) {
          const expected = distance(keys[i]![from], keys[i]![to]) * (1 - t) + distance(keys[i + 1]![from], keys[i + 1]![to]) * t;
          expect(distance(pose[from], pose[to]), `${from}-${to} at ${i + t}`).toBeCloseTo(expected, 1);
        }
      }
    }
  });

  it.each<[string, Joint[]]>([
    ['pushup-full', ['handL', 'handR', 'footL', 'footR']],
    ['pullup-full', ['handL', 'handR']],
    ['kettlebell-swing', ['footL', 'footR']],
    ['turkish-getup', ['footR']],
  ])('%s: contact points do not move', (id, joints) => {
    const s = spec(id);
    const last = (s.between?.length ?? 0) + 1;
    for (const t of steps) {
      const pose = poseAlong(s, t * last);
      for (const joint of joints) expect(distance(pose[joint], s.start[joint]), joint).toBeLessThan(0.01);
    }
  });

  it('keeps the legs straight throughout the push-up', () => {
    const s = spec('pushup-full');
    for (const pose of [s.start, s.end, ...steps.map((t) => poseAlong(s, t))]) {
      for (const leg of limbs.slice(2)) expect(angle(pose, leg)).toBeGreaterThan(176);
    }
  });

  it('keeps the arms long throughout the swing', () => {
    for (const t of steps) {
      const pose = poseAlong(spec('kettlebell-swing'), t);
      for (const arm of limbs.slice(0, 2)) expect(angle(pose, arm)).toBeGreaterThan(160);
    }
  });

  it('keeps the loaded arm vertical throughout the get-up', () => {
    const s = spec('turkish-getup');
    for (const t of steps) {
      const { shoulderR, handR } = poseAlong(s, t * (s.between!.length + 1));
      expect(Math.abs(handR[0] - shoulderR[0])).toBeLessThan(4);
      expect(shoulderR[1] - handR[1]).toBeGreaterThan(48);
    }
  });

  it.each(poses)('$label: no joint sinks into the floor', (s) => {
    const floor = s.props.flatMap((p) => (p.kind === 'floor' ? [p.at] : []))[0] ?? 200;
    const last = (s.between?.length ?? 0) + 1;
    for (let p = 0; p <= last; p += 0.05) {
      for (const [joint, [, y]] of Object.entries(poseAlong(s, p))) expect(y, `${joint} at ${p}`).toBeLessThan(floor - 2);
    }
  });
});

describe('progressAt', () => {
  it('runs from 0 to the last position and back, resting at both ends', () => {
    const { period } = progressAt(0, 1);
    expect(progressAt(0, 1).position).toBe(0);
    expect(progressAt(period / 2, 1).position).toBe(1);
    expect(progressAt(period / 2 - 100, 1).position).toBe(1);
    expect(progressAt(period, 1).position).toBe(0);
    expect(progressAt(period / 4, 1).position).toBeCloseTo(0.5);
  });

  it('passes every position in between', () => {
    const { period } = progressAt(0, 6);
    expect(progressAt(period / 4, 6).position).toBeCloseTo(3);
    expect(progressAt(period / 2, 6).position).toBe(6);
  });
});
