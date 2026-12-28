/** A body of liquid: its surface is a row of waves of the length `wave`, from x to x + width + wave. */
export function liquid(
  x: number,
  y: number,
  width: number,
  bottom: number,
  wave: number,
  high: number,
) {
  const half = wave / 2;
  const waves = Math.ceil(width / wave) + 1;
  return `M${x} ${y}q${half / 2} ${-high * 2} ${half} 0${`t${half} 0`.repeat(waves * 2 - 1)}V${bottom}H${x}Z`;
}
