/** How people, hens and Si Bulan move. Poses are worked out from a few numbers, not from stored animations. */
import type { Group } from 'three';
import { jointsOf } from './kit.ts';
import { bearPart, henPart, part } from './models/people.ts';

export interface Pose {
  /** Seconds. */
  time: number;
  /** Makes neighbours breathe and blink at different moments. */
  seed: number;
  /** Where the legs are in their swing, in radians. */
  stride?: number;
  /** 0 is standing, 1 is full speed. */
  speed?: number;
  /** 0 to 1: the right arm waves. */
  wave?: number;
  /** 0 to 1: bends down to use something. */
  use?: number;
  /** Something is in the right hand. */
  holding?: boolean;
  /** Turns the head, in radians. */
  look?: number;
  /** 0 to 1: both arms up, for a jump. */
  cheer?: number;
}

export function posePerson(figure: Group, { time, seed, stride = 0, speed = 0, wave = 0, use = 0, holding = false, look = 0, cheer = 0 }: Pose): void {
  const joints = jointsOf(figure);
  const [body, head, leftArm, rightArm, leftLeg, rightLeg, eyes, hand] = [
    joints[part.body]!, joints[part.head]!, joints[part.leftArm]!, joints[part.rightArm]!,
    joints[part.leftLeg]!, joints[part.rightLeg]!, joints[part.eyes]!, joints[part.hand]!,
  ];
  const swing = Math.sin(stride) * speed;
  const breath = Math.sin(time * 1.9 + seed * 3);
  leftLeg.rotation.x = -swing * 0.75;
  rightLeg.rotation.x = swing * 0.75;
  body.position.y = 0.44 + Math.abs(Math.cos(stride)) * 0.05 * speed;
  body.rotation.set(speed * 0.1 + use * 0.55, swing * 0.12, 0);
  body.scale.set(1, 1 + breath * 0.012, 1);

  const still = (1 - speed) * (1 - use);
  leftArm.rotation.set(swing * 0.8 - use * 0.9, 0, 0.05 + breath * 0.03 * still + cheer * 2.3);
  const carry = holding ? 1 : 0;
  rightArm.rotation.set(
    -swing * 0.8 * (1 - carry * 0.7) - carry * 0.85 - use * 0.9,
    0,
    -0.05 - breath * 0.03 * still - wave * (2.35 + 0.35 * Math.sin(time * 11)) - cheer * 2.3,
  );
  // What is carried stays level, and tips when it is used.
  hand.rotation.x = -rightArm.rotation.x - body.rotation.x + use * 0.8;

  const glance = Math.sin(time * 0.45 + seed * 2) * Math.sin(time * 0.23 + seed) * 0.5;
  // Heads tip back a little, so faces show from the high camera.
  head.rotation.set(-0.2 - speed * 0.1 + breath * 0.015, look + glance * still * (look === 0 ? 1 : 0.2), 0);
  eyes.scale.y = (time + seed * 1.7) % 3.7 < 0.13 ? 0.12 : 1;
}

export function poseBear(figure: Group, time: number, speed: number): void {
  const joints = jointsOf(figure);
  const breath = Math.sin(time * 1.6);
  joints[bearPart.body]!.scale.set(1 + breath * 0.012, 1 - breath * 0.015, 1 + breath * 0.012);
  joints[bearPart.body]!.rotation.z = Math.sin(time * 9) * 0.12 * speed;
  joints[bearPart.head]!.rotation.set(Math.sin(time * 0.9) * 0.07, 0, Math.sin(time * 0.55) * 0.14);
}

export function poseHen(figure: Group, time: number, speed: number, pecking: number): void {
  const joints = jointsOf(figure);
  joints[henPart.body]!.rotation.set(pecking * 0.45, 0, Math.sin(time * 16) * 0.1 * speed);
  joints[henPart.neck]!.rotation.x = pecking * (1.15 + 0.3 * Math.sin(time * 13)) + Math.sin(time * 16) * 0.22 * speed;
}
