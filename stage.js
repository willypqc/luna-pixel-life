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
const laptop = new Image();
laptop.src = "laptop.svg";
host.width = host.height = 1254;
let reading = 0,
  speechStart = 0,
  nextBlink = 2700,
  lean = 0;
// Approximate Indonesian syllables until a voice track supplies real timings.
let cues = [];
export function read() {
  cues = [];
  reading = performance.now() + 950;
}
export function talk(text) {
  cues = [];
  speechStart = performance.now();
  let time = 80;
  const vowels = { a: 1, e: 0.62, i: 0.38, o: 0.78, u: 0.5 };
  for (const ch of text.toLowerCase()) {
    if (vowels[ch]) {
      cues.push({
        start: time,
        strength: vowels[ch],
        round: ch === "o" || ch === "u",
      });
      time += 146;
    } else if (/[.,!?~]/.test(ch)) time += 185;
    else if (ch === " ") time += 65;
    else if (/[a-z]/.test(ch)) time += /[bmp]/.test(ch) ? 65 : 28;
  }
  return time + 55;
}

function mouth(t) {
  let amount = 0,
    round = 0;
  if (!still.matches) {
    for (const cue of cues) {
      const phase = (t - speechStart - cue.start) / 200;
      if (phase < 0 || phase > 1) continue;
      const pulse = Math.sin(Math.PI * phase) ** 2;
      amount = Math.max(amount, pulse * cue.strength);
      if (cue.round) round = pulse;
    }
  }
  ctx.translate(661, 555);
  ctx.rotate(-0.25);
  // Feather the skin around the original open smile.
  ctx.scale(1, 0.84);
  const skin = ctx.createRadialGradient(0, 0, 53, 0, 0, 64);
  skin.addColorStop(0, "#ffdad3");
  skin.addColorStop(1, "#ffdad300");
  ctx.fillStyle = skin;
  ctx.fillRect(-64, -64, 128, 128);
  ctx.scale(1, 1 / 0.84);
  const w = 32 + 9 * amount - 17 * round;
  const y = -4 - 7 * amount;
  const top = 14 - 26 * amount;
  ctx.beginPath();
  ctx.moveTo(-w, y);
  ctx.quadraticCurveTo(0, top, w, y);
  ctx.quadraticCurveTo(0, top + 98 * amount, -w, y);
  ctx.fillStyle = "#761b42";
  ctx.fill();
  ctx.strokeStyle = "#76223f";
  ctx.lineWidth = 4.5;
  ctx.lineJoin = "round";
  ctx.stroke();
  if (amount > 0.15) {
    ctx.clip();
    ctx.fillStyle = "#f97891";
    ctx.beginPath();
    ctx.ellipse(0, 5 + 30 * amount, w * 0.8, 22 * amount, 0, 0, 7);
    ctx.fill();
  }
}

function face(t) {
  const breath = still.matches
    ? 0
    : Math.sin(t * 0.00155) + 0.24 * Math.sin(t * 0.0034);
  lean += ((t < reading && !still.matches ? 1 : 0) - lean) * 0.14;
  ctx.clearRect(0, 0, 1254, 1254);
  ctx.save();
  // Keep the forearms fixed. Upper-body displacement tapers to zero
  // at the elbow line, so the sleeves meet the resting hands.
  const elbow = 960;
  ctx.drawImage(
    sprite,
    0,
    elbow,
    1254,
    1254 - elbow,
    0,
    elbow,
    1254,
    1254 - elbow,
  );
  ctx.translate(0, elbow);
  ctx.transform(
    1,
    0,
    (24 * lean - 3 * breath) / elbow,
    1 + (6 * breath - 11 * lean) / elbow,
    0,
    0,
  );
  ctx.translate(0, -elbow);
  ctx.drawImage(sprite, 0, 0, 1254, elbow, 0, 0, 1254, elbow);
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
  mouth(t);
  ctx.restore();
  if (laptop.naturalWidth) ctx.drawImage(laptop, 291, 876, 616, 378);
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
