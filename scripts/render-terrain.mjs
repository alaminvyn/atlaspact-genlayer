import { writeFileSync } from 'node:fs';

const width = 720;
const height = 510;
const ridges = [
  { x: 355, y: 225, radius: 10, levels: 27, dx: 1.1, dy: 0.7, phase: 0.2 },
  { x: 693, y: 453, radius: 8, levels: 12, dx: 0.88, dy: 1, phase: 1.3 },
  { x: 12, y: 50, radius: 10, levels: 9, dx: 1.04, dy: 0.68, phase: 2.9 },
];

function createRidge(ridge, level) {
  const radius = ridge.radius + level * 11;
  const coordinates = [];
  for (let segment = 0; segment < 220; segment += 1) {
    const angle = segment * 2 * Math.PI / 220;
    const variation = 1 + 0.18 * Math.sin(3 * angle + ridge.phase + radius / 180)
      + 0.11 * Math.cos(5 * angle - ridge.phase)
      + 0.07 * Math.sin(8 * angle + radius / 150);
    const x = ridge.x + Math.cos(angle) * radius * variation * ridge.dx + level * 2;
    const y = ridge.y + Math.sin(angle) * radius * variation * ridge.dy - level * 1.4;
    coordinates.push(`${segment === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return `<path d="${coordinates.join(' ')}Z" opacity="${level % 5 === 0 ? '.56' : '.30'}"/>`;
}

const paths = ridges.flatMap((ridge) => Array.from({ length: ridge.levels }, (_, level) => createRidge(ridge, level)));
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">
  <defs>
    <pattern id="grid" width="42" height="42" patternUnits="userSpaceOnUse"><path d="M42 0H0V42" fill="none" stroke="#dae8cc" stroke-opacity=".09"/></pattern>
  </defs>
  <path fill="#102c2c" d="M0 0h720v510H0z"/>
  <path fill="url(#grid)" d="M0 0h720v510H0z"/>
  <g fill="none" stroke="#8aaa91" stroke-width="1.15">${paths.join('')}</g>
  <path fill="none" stroke="#c6ddbb" stroke-opacity=".35" stroke-dasharray="3 6" d="M0 225H720M355 0v510"/>
  <circle cx="355" cy="225" r="26" stroke="#d9ac6b" stroke-opacity=".7" fill="none" stroke-dasharray="2 3"/>
  <circle cx="355" cy="225" r="13" fill="#102c2c" stroke="#d9ac6b" stroke-width="1.5"/>
  <circle cx="355" cy="225" r="4.5" fill="#d9ac6b"/>
  <g fill="none" stroke="#c6ddbb" stroke-opacity=".44">
    <path d="M40 68V42H66m588 0h26v26m0 374v26h-26m-588 0H40v-26"/>
    <path d="M624 380v20m-10-10h20M110 135v14m-7-7h14"/>
  </g>
</svg>`;
writeFileSync(new URL('../public/brand/terrain.svg', import.meta.url), svg);
