// Distances are in track metres. Only an unprotected collision starts
// the danger timer, even when the officer is close at the starting line.
export const recoveryTime = 9;
export const startGap = 1.85;
export const maxGap = 17;

export function pursue(s, dt) {
  s.pressure = Math.max(0, s.pressure - dt / recoveryTime);
  if (s.pressure < 1e-10) s.pressure = 0;
  const danger = s.pressure > 0;
  const progress = danger ? 1 - s.pressure : 0;
  const target = s.crash ? .58 : danger ? 1.28 + progress ** 2 * 6.8 : maxGap;
  const gain = .34 + Math.max(0, s.speed - 12.7) * .18 + s.boost * 4;
  if (target < s.policeGap) {
    // Approach over several frames instead of teleporting on impact.
    s.policeGap += (target - s.policeGap) * (1 - Math.exp(-dt * (s.crash ? 14 : 6)));
  } else {
    s.policeGap = Math.min(target, s.policeGap + dt * gain);
  }
  // Keep the player's silhouette clear. Cut in toward the shoulder at capture.
  const shoulder = (1 - s.crash * .67) * .92;
  s.policeX += (s.x - shoulder - s.policeX) * (1 - Math.exp(-dt * 9));
  s.policePhase += dt * (12.1 + Math.min(s.speed, 27) * .21 + s.pressure * 2);
}
