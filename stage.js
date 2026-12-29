const rand = Math.random;
const sky = document.querySelector("#city"),
  glass = document.querySelector("#weather");
const city = sky.getContext("2d"),
  drops = glass.getContext("2d");
const host = document.querySelector("#luna"),
  ctx = host.getContext("2d");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const sprite = new Image();
sprite.src = "host.png";
host.width = host.height = 1254;
let reading = 0,
  talking = 0,
  nextBlink = 2700,
  lean = 0;
export function read() {
  reading = performance.now() + 950;
}
export function talk(text) {
  talking = performance.now() + Math.min(5600, 850 + text.length * 64);
}

function face(t) {
  const breath = still.matches
    ? 0
    : Math.sin(t * 0.00155) + 0.24 * Math.sin(t * 0.0034);
  lean += ((t < reading && !still.matches ? 1 : 0) - lean) * 0.14;
  ctx.clearRect(0, 0, 1254, 1254);
  ctx.save();
  ctx.translate(-9 * lean, 6 * lean - 4 * breath);
  ctx.translate(640, 1150);
  ctx.rotate(0.003 * breath - 0.018 * lean);
  ctx.translate(-640, -1150);
  ctx.drawImage(sprite, 0, 0);
  if (t > nextBlink + 155) nextBlink = t + 2300 + rand() * 4300;
  if (!still.matches && t >= nextBlink) {
    for (const [x, y] of [
      [542, 470],
      [732, 422],
    ]) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-0.25);
      ctx.fillStyle = "#ffdad3";
      ctx.beginPath();
      ctx.ellipse(0, 0, 62, 40, 0, 0, 7);
      ctx.fill();
      ctx.strokeStyle = "#301332";
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(-55, 0);
      ctx.quadraticCurveTo(0, 32, 55, 0);
      ctx.stroke();
      ctx.restore();
    }
  }
  const open =
    t < talking ? Math.sin(t * 0.031) + 0.6 * Math.cos(t * 0.019) : -2;
  if (open < 0.26) {
    ctx.translate(663, 556);
    ctx.rotate(-0.25);
    ctx.fillStyle = "#ffdbd4";
    ctx.beginPath();
    ctx.ellipse(0, 0, 54, 44, 0, 0, 7);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-34, -3);
    ctx.quadraticCurveTo(0, 19, 34, -3);
    ctx.strokeStyle = "#812c50";
    ctx.lineWidth = 5;
    ctx.stroke();
    if (open > -0.8) {
      ctx.quadraticCurveTo(0, 48, -34, -3);
      ctx.fillStyle = "#ac3457";
      ctx.fill();
    }
  }
  ctx.restore();
}

function skyline() {
  const w = (sky.width = glass.width = Math.round(glass.clientWidth / 3));
  const h = (sky.height = glass.height = Math.round(glass.clientHeight / 3));
  const gradient = city.createLinearGradient(0, 0, 0, h);
  ["#281752", "#6940ad", "#eb91ee", "#733ca2"].forEach((c, i) =>
    gradient.addColorStop(i / 3, c),
  );
  city.fillStyle = gradient;
  city.fillRect(0, 0, w, h);
  for (let i = 0; i < 95; i++) {
    city.fillStyle = "#ffeaff88";
    city.fillRect(rand() * w, rand() * h * 0.55, 1, 1);
  }
  for (let layer = 0; layer < 3; layer++) {
    for (let x = 0; x < w;) {
      const width = 7 + Math.floor(rand() * 15),
        y = Math.floor(h * (0.44 + layer * 0.13 + rand() * 0.29));
      city.fillStyle = ["#8751b9", "#522d91", "#301962"][layer];
      city.fillRect(x, y, width, h);
      city.fillRect(x + 4, y - 5, 2, 6);
      for (let a = x + 2; a < x + width - 2; a += 4)
        for (let b = y + 2; b < h; b += 6) {
          if (rand() < 0.42) {
            city.fillStyle = ["#ffc292", "#ff87df", "#9b81ff"][
              Math.floor(rand() * 3)
            ];
            city.fillRect(a, b, 2, 3);
          }
        }
      x += width;
    }
  }
}
new ResizeObserver(skyline).observe(glass);
const particles = Array.from({ length: 540 }, () => [rand(), rand(), rand()]);
let rain = 0.65,
  snow = 0,
  last = 0;
export function animate(t, mode) {
  if (t - last < 32) return;
  last = t;
  if (sprite.naturalWidth) face(t);
  rain += (({ rain: 0.65, storm: 1 }[mode] || 0) - rain) * 0.035;
  snow += ((mode === "snow" ? 1 : 0) - snow) * 0.035;
  const { width: w, height: h } = glass;
  drops.clearRect(0, 0, w, h);
  const time = still.matches ? 0 : t;
  for (let i = 0; i < particles.length; i++) {
    const [x, y, z] = particles[i];
    drops.fillStyle = "rgba(230,212,255," + (0.16 + z * 0.64) + ")";
    if (i < rain * 540)
      drops.fillRect(
        Math.floor(x * w),
        Math.floor((y * h + time * (0.09 + 0.21 * z)) % (h + 14)) - 14,
        1,
        2 + z * 11,
      );
    if (i < snow * 190)
      drops.fillRect(
        Math.floor(x * w + 5 * Math.sin(time * 0.001 + y * 30)),
        Math.floor((y * h + time * (0.008 + 0.019 * z)) % h),
        1 + z,
        1 + z,
      );
  }
}
