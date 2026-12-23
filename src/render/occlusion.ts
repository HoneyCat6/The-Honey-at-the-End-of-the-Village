import { view } from '../data/view.ts';

interface Point3 {
  x: number;
  y: number;
  z: number;
}

/** True when a tree's crown is between the camera and the player's body (F1). */
export function hidesPlayer(camera: Point3, player: { x: number; z: number }, tree: { x: number; z: number }): boolean {
  const body = { x: player.x, y: view.playerHeight / 2, z: player.z };
  const crown = { x: tree.x, y: view.crownHeight, z: tree.z };
  const line = { x: body.x - camera.x, y: body.y - camera.y, z: body.z - camera.z };
  const length = line.x ** 2 + line.y ** 2 + line.z ** 2;
  const along = ((crown.x - camera.x) * line.x + (crown.y - camera.y) * line.y + (crown.z - camera.z) * line.z) / length;
  const part = Math.min(1, Math.max(0, along));
  const gap = Math.hypot(
    crown.x - camera.x - line.x * part,
    crown.y - camera.y - line.y * part,
    crown.z - camera.z - line.z * part,
  );
  // The player has width too, so start fading a little early.
  return gap < view.crownRadius + 0.5;
}
