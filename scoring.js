// A checkpoint award is already included in the earned coins.
export function points(metres, coins) {
  return Math.floor(metres) + 10 * coins;
}
