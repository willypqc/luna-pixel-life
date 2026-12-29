const button = document.querySelector("#sound");
let ac,
  volume,
  rain,
  thunder,
  enabled = false,
  mode = "rain",
  duck = 1;
function mix() {
  if (!ac) return;
  volume.gain.setTargetAtTime(enabled ? 1 : 0, ac.currentTime, 0.045);
  rain.gain.setTargetAtTime(
    ({ rain: 0.39, storm: 0.75 }[mode] || 0) * duck,
    ac.currentTime,
    0.45,
  );
}
export function setWeather(value) {
  mode = value;
  mix();
}
export function speaking(value) {
  duck = value ? 0.45 : 1;
  mix();
}
async function buffer(file) {
  const res = await fetch(file + ".mp3");
  return ac.decodeAudioData(await res.arrayBuffer());
}
function play(data, out, loop = false) {
  const source = ac.createBufferSource();
  source.buffer = data;
  source.loop = loop;
  source.connect(out);
  source.start();
}
export function rumble() {
  if (enabled && thunder) play(thunder, volume);
}
export function click(sent = false) {
  if (!enabled) return;
  const osc = ac.createOscillator(),
    gain = ac.createGain(),
    now = ac.currentTime;
  osc.frequency.value = sent ? 660 : 250 + Math.random() * 100;
  osc.frequency.exponentialRampToValueAtTime(sent ? 990 : 90, now + 0.04);
  gain.gain.value = sent ? 0.052 : 0.028;
  gain.gain.exponentialRampToValueAtTime(0.0001, now + (sent ? 0.22 : 0.07));
  osc.connect(gain).connect(volume);
  osc.start();
  osc.stop(now + 0.23);
}
button.onclick = async () => {
  if (!ac) {
    ac = new AudioContext();
    volume = ac.createGain();
    volume.connect(ac.destination);
    rain = ac.createGain();
    const pan = ac.createStereoPanner();
    pan.pan.value = -0.23;
    rain.connect(pan).connect(volume);
    buffer("rain").then((data) => play(data, rain, true));
    buffer("thunder").then((data) => (thunder = data));
  }
  ac.resume();
  enabled = !enabled;
  mix();
  button.title = enabled ? "Matikan suara" : "Aktifkan suara";
  button.setAttribute("aria-label", button.title);
  document
    .querySelector("#waves")
    .setAttribute(
      "d",
      enabled ? "M16 8q4 4 0 8M19 5q7 7 0 14" : "m16 10 5 5m0-5-5 5",
    );
  click(true);
};
