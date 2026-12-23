import { useEffect, useState, useSyncExternalStore } from 'react';
import { distance, type FigureSpec, type Point, type Pose, type Prop } from '../../core/pose';
import { poseAlong, progressAt } from './motion';
import * as shape from './shapes';
import './figure.css';

/** Space above the highest joint for the skull or a kettlebell. */
const HEAD_ROOM = 16;

type Mode = 'start' | 'end' | 'both' | 'animated';

const reducedMotion = '(prefers-reduced-motion: reduce)';

function subscribe(onChange: () => void) {
  const query = window.matchMedia(reducedMotion);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

/** `animated` falls back to `both` when the system asks for reduced motion. */
export function ExerciseFigure({ spec, mode }: { spec: FigureSpec; mode: Mode }) {
  const reduced = useSyncExternalStore(subscribe, () => window.matchMedia(reducedMotion).matches);
  const shown = mode === 'animated' && reduced ? 'both' : mode;
  const label = {
    start: `${spec.label}, Startposition`,
    end: `${spec.label}, Endposition`,
    both: `${spec.label}, Start und Ende`,
    animated: `${spec.label}, Bewegung`,
  }[shown];

  return (
    <div className="figure" role="img" aria-label={label} data-mode={shown}>
      {shown === 'both' ? (
        <>
          <div>
            <FigureDrawing spec={spec} pose={spec.start} />
            <span>Start</span>
          </div>
          <div>
            <FigureDrawing spec={spec} pose={spec.end} />
            <span>Ende</span>
          </div>
        </>
      ) : shown === 'animated' ? (
        <MovingFigure spec={spec} />
      ) : (
        <FigureDrawing spec={spec} pose={spec[shown]} />
      )}
    </div>
  );
}

function MovingFigure({ spec }: { spec: FigureSpec }) {
  const [position, setPosition] = useState(0);

  useEffect(() => {
    const last = (spec.between?.length ?? 0) + 1;
    let begin: number | undefined;
    let frame = requestAnimationFrame(function draw(now) {
      begin ??= now;
      setPosition(progressAt(now - begin, last).position);
      frame = requestAnimationFrame(draw);
    });
    return () => cancelAnimationFrame(frame);
  }, [spec]);

  return <FigureDrawing spec={spec} pose={poseAlong(spec, position)} />;
}

export function FigureDrawing({ spec, pose }: { spec: FigureSpec; pose: Pose }) {
  const Body = spec.view === 'back' ? BackView : SideView;
  // Cut off the empty space above the highest pose, the same for every frame.
  const highest = Math.min(...[spec.start, ...(spec.between ?? []), spec.end].flatMap((p) => Object.values(p).map(([, y]) => y)));
  const top = Math.max(0, Math.round(highest - HEAD_ROOM));
  return (
    <svg viewBox={`0 ${top} 200 ${200 - top}`} aria-hidden="true">
      {spec.props.map((prop) => (prop.kind === 'kettlebell' ? null : <Fixture key={prop.kind} prop={prop} />))}
      <Body pose={pose} props={spec.props} />
    </svg>
  );
}

function Fixture({ prop }: { prop: Exclude<Prop, { kind: 'kettlebell' }> }) {
  if (prop.kind === 'bar') return <path className="figure-bar" d={`M14 ${prop.at}H186`} />;
  return <path className="figure-ground" d={prop.kind === 'floor' ? `M8 ${prop.at}H192` : `M${prop.at} 8V192`} />;
}

type Side = 'L' | 'R';
type Bone = Parameters<typeof shape.boneShape>[2];

function SideView({ pose, props }: { pose: Pose; props: Prop[] }) {
  const floor = props.flatMap((p) => (p.kind === 'floor' ? [p.at] : []))[0] ?? Infinity;
  const bell = props.find((p) => p.kind === 'kettlebell');
  const { boneShape, joints, profiles } = shape;
  // The skull sits slightly in front of the neck, so the face is not quite square to the neck.
  const face = shape.turn(shape.direction(pose.neck, pose.head), 90 - 14);

  const leg = (side: Side) => {
    const [hip, knee, foot] = [pose[`hip${side}`], pose[`knee${side}`], pose[`foot${side}`]];
    return (
      <g className={side === 'L' ? 'figure-far' : undefined}>
        <path d={shape.limb(hip, knee, foot, profiles.thigh, profiles.shin, joints.knee)} />
        <path className="figure-wear" d={shoe(knee, foot, floor)} />
        <path className="figure-wear" d={shape.shorts(pose.neck, hip, knee)} />
      </g>
    );
  };
  const arm = (side: Side) => {
    const grips = bell?.hand === side || bell?.hand === 'both';
    return <Arm pose={pose} side={side} floor={floor} grips={grips} className={side === 'L' ? 'figure-far' : undefined} />;
  };
  const trunk = (
    <>
      <path d={boneShape(pose.head, pose.neck, profiles.neck)} />
      <path d={boneShape(pose.neck, pose.hip, profiles.torso)} />
    </>
  );
  const head = (
    <>
      <path d={shape.placedShape(pose.head, face, shape.headSide)} />
      <path className="figure-wear" d={shape.placedShape(pose.head, face, shape.hairSide)} />
    </>
  );
  const load = bell && kettlebell(pose, bell.hand);

  // With both hands on the bell the arms pass between the legs, so the near leg covers them.
  if (bell?.hand === 'both') return <>{arm('L')}{leg('L')}{load}{trunk}{head}<ArmGap pose={pose} />{arm('R')}{leg('R')}</>;
  // The head covers an arm held up beside it, so that its outline stays whole.
  if (bell) return <>{arm('L')}{leg('L')}{trunk}{leg('R')}{load?.[0]}{arm('R')}{load?.[1]}{head}</>;
  return <>{arm('L')}{leg('L')}{trunk}{head}{leg('R')}<ArmGap pose={pose} />{arm('R')}</>;
}

function BackView({ pose }: { pose: Pose }) {
  const { boneShape, joints, profiles } = shape;
  const { hip, neck, head } = pose;
  const right = shape.turn(shape.direction(hip, neck), 90);
  const half = distance(pose.shoulderL, pose.shoulderR) / 2;
  const length = distance(hip, neck);
  // From the neck down the right side; x to the right, y down along the spine.
  const back = mirrored([
    [4, -6], [5.2, -2.6], [half * 0.72, 1.2], [half + 2, 5], [half + 3.4, 11], [half + 1.6, 19], [half - 2.4, 28],
    [11.8, length * 0.78], [10.8, length * 0.9],
  ]);
  const outward = (side: Side, bone: Bone) => (side === 'R' ? bone : bone.map(([t, front, rear]) => [t, rear, front] as const));

  return (
    <>
      {(['L', 'R'] as const).map((side) => {
        const [top, knee, foot] = [pose[`hip${side}`], pose[`knee${side}`], pose[`foot${side}`]];
        const toes = shape.turn(shape.direction(knee, foot), -90);
        return (
          <g key={side}>
            <path d={shape.limb(top, knee, foot, outward(side, profiles.thighBack), outward(side, profiles.shinBack), joints.knee)} />
            <path className="figure-wear" d={shape.placedShape(foot, toes, shape.shoeBack)} />
            <path className="figure-wear" d={boneShape(top, knee, outward(side, profiles.shortsLegBack))} />
          </g>
        );
      })}
      <path d={shape.placedShape(neck, right, back)} />
      <path className="figure-wear" d={boneShape(neck, hip, profiles.shortsWaistBack)} />
      <Arm pose={pose} side="L" floor={Infinity} grips />
      <Arm pose={pose} side="R" floor={Infinity} grips />
      <path d={boneShape(head, neck, profiles.neck)} />
      <path d={shape.placedShape(head, right, shape.headBack)} />
      <path className="figure-wear" d={shape.placedShape(head, right, shape.hairBack)} />
    </>
  );
}

function mirrored(rightSide: Point[]): Point[] {
  return [...rightSide, ...rightSide.map(([x, y]): Point => [-x, y]).reverse()];
}

type ArmProps = { pose: Pose; side: Side; floor: number; grips: boolean; className?: string };

function Arm({ pose, side, floor, grips, className }: ArmProps) {
  const { joints, profiles } = shape;
  const [shoulder, elbow, hand] = [pose[`shoulder${side}`], pose[`elbow${side}`], pose[`hand${side}`]];
  // The palm lies flat on the floor and turns into line with the forearm as it lifts off.
  const lifted = Math.min(1, Math.max(0, (floor - hand[1] - 3.5) / 8));
  const [fx, fy] = shape.direction(elbow, hand);
  const fingers = shape.turn([1, 0], ((Math.atan2(fy, fx) * 180) / Math.PI) * lifted);
  const free = grips ? shape.fist : shape.openHand;
  const outline = free.map(([x, y], i): Point => {
    const [flatX, flatY] = shape.flatHand[i]!;
    return [flatX + (x - flatX) * lifted, flatY + (y - flatY) * lifted];
  });
  const palm = shape.placedShape(hand, fingers, outline);
  const bones = shape.limb(shoulder, elbow, hand, profiles.upperArm, profiles.forearm, joints.elbow);
  return <path className={className} d={shape.disc(shoulder, joints.shoulder) + bones + palm} />;
}

/** A thin gap along both edges sets the near arm off from the body; the shoulder stays connected. */
function ArmGap({ pose }: { pose: Pose }) {
  const { boneSides, openCurve, profiles } = shape;
  const [front, back] = boneSides(pose.shoulderR, pose.elbowR, profiles.upperArm.slice(1));
  const [frontLow, backLow] = boneSides(pose.elbowR, pose.handR, profiles.forearm.slice(1));
  return <path className="figure-gap" d={openCurve([...front, ...frontLow]) + openCurve([...back, ...backLow])} />;
}

/** The foot stands square to the shin, tips only as far as the floor makes it, and bends at the toes. */
function shoe(knee: Point, ankle: Point, floor: number): string {
  const clear = (origin: Point, forward: Point, outline: Point[]) =>
    outline.every((p) => shape.place(origin, forward, p)[1] <= floor + 0.4);
  const square = shape.turn(shape.direction(knee, ankle), -90);
  const bentToes = (forward: Point) => {
    const ball = shape.place(ankle, forward, shape.ball);
    for (let lift = 0; lift <= 80; lift++) {
      const toes = shape.turn(forward, -lift);
      if (clear(ball, toes, shape.toeCap)) return { ball, toes };
    }
    return null;
  };
  for (let tilt = 0; tilt <= 100; tilt++) {
    for (const degrees of [-tilt, tilt]) {
      const forward = shape.turn(square, degrees);
      if (degrees < -45 || !clear(ankle, forward, shape.shoe)) continue;
      const bent = bentToes(forward);
      if (bent) return shape.placedShape(ankle, forward, shape.shoe) + shape.placedShape(bent.ball, bent.toes, shape.toeCap);
    }
  }
  return shape.placedShape(ankle, square, shape.shoe);
}

/**
 * Handle and body as separate elements, because the hand goes between them. The bell hangs in line
 * with swinging arms; held overhead it rests on the outside of the forearm, towards the viewer.
 */
function kettlebell(pose: Pose, hand: 'L' | 'R' | 'both') {
  const side = hand === 'both' ? 'R' : hand;
  const forearm = shape.direction(pose[`elbow${side}`], pose[`hand${side}`]);
  const raised = forearm[1] < -0.5;
  const [hx, hy] = hand === 'both' ? forearm : raised ? shape.turn(forearm, -166) : [0, 1];
  const [x, y] = pose[`hand${side}`];
  const place = `translate(${x} ${y}) rotate(${(Math.atan2(hy, hx) * 180) / Math.PI - 90})`;
  return [
    <path key="handle" className="figure-handle" transform={place} d="M-5.4 11L-6.4 3.6Q-6.8 0 -3.4 0H3.4Q6.8 0 6.4 3.6L5.4 11" />,
    <path key="body" className="figure-bell" transform={place} d="M-4.2 24A9.6 9.6 0 1 1 4.2 24Q0 24.6 -4.2 24Z" />,
  ];
}
