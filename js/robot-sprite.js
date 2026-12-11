// Draws the EV3 robot from above. Used by the Home teaser and by Robot mode.
function box(c, x, y, w, h, r) {
  c.beginPath();
  if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h);
  c.fill();
}

export function drawRobot(c, { x, y, scale = 1, angle = 0, treads = 0, sensor = '#F2EEE8' }) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(scale, scale);

  // treads
  c.fillStyle = '#262626';
  box(c, -46, -44, 84, 18, 4);
  box(c, -46, 26, 84, 18, 4);
  c.fillStyle = '#3d3d3d';
  for (let i = 0; i < 9; i++) {
    const tx = -46 + (((i * 10 + treads) % 84) + 84) % 84;
    c.fillRect(tx, -44, 3, 18);
    c.fillRect(tx, 26, 3, 18);
  }

  // brick and screen
  c.fillStyle = '#E9E5DE'; box(c, -38, -28, 68, 56, 9);
  c.fillStyle = '#262626'; box(c, -30, -16, 24, 32, 3);
  c.fillStyle = '#8f8a83'; box(c, -1, -10, 17, 20, 3);

  // colour sensor on its arm
  c.fillStyle = '#6E6A64'; c.fillRect(30, -4, 16, 8);
  c.fillStyle = '#1a1a1a'; box(c, 44, -10, 13, 20, 2);
  c.fillStyle = sensor;
  c.beginPath(); c.arc(50.5, 0, 3.6, 0, 7); c.fill();
  c.restore();
}
