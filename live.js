import { animate, read, talk } from "./stage.js";
import { setWeather, click, speaking, rumble } from "./audio.js";
const log = document.querySelector("#log"),
  form = document.querySelector("form"),
  input = form.querySelector("input");
const colors = {
  Mika: "#ff9ad4",
  Nana: "#ffde86",
  Willy: "#d38aff",
  Luna: "#f4b9ff",
  Kuro: "#8bf3ff",
};
let mode = "rain",
  replyTimer,
  quietTimer,
  autoTimer,
  stormTimer;
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const bubble = document.querySelector("#dialogue");
const words = document.querySelector("#words");
const rest = document.querySelector("#rest");
let typing, dismiss;
function showDialogue(text, duration) {
  clearInterval(typing);
  clearTimeout(dismiss);
  bubble.hidden = false;
  bubble.setAttribute("aria-label", "Luna: " + text);
  const letters = Array.from(text);
  let n = 0;
  function reveal() {
    words.textContent = letters.slice(0, n).join("");
    rest.textContent = letters.slice(n).join("");
    if (n >= letters.length) clearInterval(typing);
  }
  bubble.onclick = () => {
    if (n >= letters.length) bubble.hidden = true;
    else {
      n = letters.length;
      reveal();
    }
  };
  if (matchMedia("(prefers-reduced-motion: reduce)").matches)
    n = letters.length;
  else
    typing = setInterval(() => {
      n++;
      reveal();
    }, 36);
  reveal();
  dismiss = setTimeout(
    () => (bubble.hidden = true),
    Math.max(duration, letters.length * 36) + 3200,
  );
}
function message(name, text) {
  const line = document.createElement("div"),
    tag = document.createElement("strong");
  tag.textContent = name;
  tag.style.color = colors[name];
  line.append(tag, text);
  log.append(line);
  while (
    log.childElementCount > 4 ||
    (log.offsetHeight > innerHeight * 0.35 && log.childElementCount > 1)
  )
    log.firstChild.remove();
  if (name === "Luna") {
    const duration = talk(text);
    showDialogue(text, duration);
    speaking(true);
    clearTimeout(quietTimer);
    quietTimer = setTimeout(() => speaking(false), duration);
  }
}
const descriptions = {
  rain: "Dengerin rintiknya di kaca deh 🌧️",
  storm: "Hujannya makin deras. Kita di sini aja ya.",
  snow: "Lihat, saljunya turun! ❄️",
  clear: "Wah, bintangnya kelihatan lagi ✨",
};
function change(next) {
  mode = next;
  setWeather(next);
  clearTimeout(stormTimer);
  const city = document.querySelector("#city");
  city.style.transition = "filter 2s";
  city.style.filter = {
    rain: "none",
    storm: "brightness(.62)",
    snow: "hue-rotate(-30deg) brightness(1.25)",
    clear: "brightness(1.1)",
  }[next];
  function lightning() {
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
      city.animate([{ opacity: 1 }, { opacity: 0.58 }, { opacity: 1 }], 750);
    rumble();
    stormTimer = setTimeout(lightning, 18000 + Math.random() * 26000);
  }
  if (mode === "storm") stormTimer = setTimeout(lightning, 2300);
  clearTimeout(autoTimer);
  autoTimer = setTimeout(
    () => {
      change(pick(Object.keys(descriptions).filter((key) => key !== mode)));
      message("Luna", descriptions[mode]);
    },
    180000 + Math.random() * 180000,
  );
}
change(mode);
function respond(text) {
  const request =
    text.match(/^!(rain|storm|clear|snow)\b/)?.[1] ||
    (/cerah|berhenti hujan/.test(text)
      ? "clear"
      : /salju/.test(text)
        ? "snow"
        : /badai|hujan deras/.test(text)
          ? "storm"
          : /hujan dong|minta hujan/.test(text)
            ? "rain"
            : null);
  if (request) {
    change(request);
    return descriptions[request];
  }
  if (/cuaca|!help/.test(text)) return "Coba !rain, !clear, !storm atau !snow";
  if (/hai|halo|hello|^hi\b/.test(text)) return "Hai Willy! Lagi ngapain? 💜";
  if (/tidur|ngantuk/.test(text))
    return "Istirahat dulu ya, aku temenin dari sini~";
  if (/kabar/.test(text)) return "Lagi santai sambil baca chat kamu hehe";
  if (/hujan|jendela/.test(text)) return descriptions[mode];
  if (/capek|lelah/.test(text))
    return "Sini, duduk dulu. Mau ditemenin sebentar?";
  return pick([
    "Aku baca kok, Willy 💜",
    "Terus gimana? Ceritain dong~",
    "Hehe, kamu ada-ada aja",
    "Mau ganti suasana? Ketik !help",
  ]);
}
const aiButton = document.querySelector("#ai"),
  state = document.querySelector("#state");
let worker,
  ready = false,
  busy = false,
  timeout,
  history = [],
  waiting = [];
function stopAI(reason = "") {
  clearTimeout(timeout);
  worker?.terminate();
  worker = null;
  ready = busy = false;
  waiting = [];
  history = [];
  state.textContent = reason;
  aiButton.textContent = "✦ AI";
  aiButton.title = "Aktifkan AI lokal";
  aiButton.setAttribute("aria-pressed", "false");
}
function fail() {
  const last = waiting.at(-1);
  stopAI("AI gagal dimuat • Chat biasa aktif");
  if (last) message("Luna", respond(last.toLowerCase()));
}
function generate() {
  if (!ready || busy || !waiting.length) return;
  busy = true;
  state.textContent = "Luna sedang mengetik…";
  timeout = setTimeout(fail, 60000);
  worker.postMessage({
    mode,
    messages: [...history, { role: "user", content: waiting[0] }],
  });
}
aiButton.onclick = () => {
  if (worker) {
    stopAI();
    return;
  }
  if (
    !confirm(
      "Aktifkan AI lokal (beta)? Jawaban bisa keliru atau kurang nyambung. Unduhan pertama sekitar 540 MB. Disarankan Wi-Fi dan RAM 4 GB atau lebih. Chat diproses di perangkat ini.",
    )
  )
    return;
  aiButton.setAttribute("aria-pressed", "true");
  aiButton.title = "Matikan AI dan hapus ingatan sesi";
  state.textContent = "Memuat AI…";
  try {
    const instance = new Worker("./luna-worker.js", { type: "module" });
    worker = instance;
    timeout = setTimeout(fail, 600000);
    instance.onerror = () => {
      if (worker === instance) fail();
    };
    instance.onmessage = ({ data }) => {
      if (worker !== instance) return;
      if (data.failed) {
        fail();
        return;
      }
      if (data.progress !== undefined) {
        state.textContent =
          data.progress >= 100
            ? "Menyiapkan AI…"
            : "Mengunduh AI " + data.progress + "%";
        return;
      }
      clearTimeout(timeout);
      if (data.ready) {
        ready = true;
        aiButton.textContent = "✦ AI aktif";
        state.textContent = "";
        generate();
        return;
      }
      busy = false;
      state.textContent = "";
      const user = waiting.shift();
      history.push(
        { role: "user", content: user },
        { role: "assistant", content: data.answer },
      );
      history = history.slice(-8);
      message("Luna", data.answer);
      generate();
    };
    instance.postMessage({ init: true });
  } catch {
    fail();
  }
};

form.onsubmit = (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  const useAI = worker && !/^!(rain|storm|clear|snow|help)\b/i.test(text);
  if (useAI && waiting.length >= 3) {
    state.textContent = "Tunggu balasan Luna dulu ya";
    return;
  }
  input.value = "";
  click(true);
  message("Willy", text);
  read();
  clearTimeout(replyTimer);
  if (useAI) {
    waiting.push(text);
    generate();
    return;
  }
  const answer = respond(text.toLowerCase());
  replyTimer = setTimeout(() => message("Luna", answer), 980);
};
input.oninput = () => click();
message("Mika", "Hujannya adem banget");
message("Nana", "Hai Luna!");
message("Willy", "Aku baru datang 👋");
message("Luna", "Hai Willy! 💜");
setInterval(() => {
  if (waiting.length || document.hidden || input.value || !bubble.hidden)
    return;
  const [name, text] = pick([
    ["Nana", "Luna udah makan?"],
    ["Kuro", "Tim begadang hadir 👋"],
    ["Mika", "Enak banget buat nemenin kerja"],
    ["Luna", descriptions[mode]],
    ["Luna", "Mau ganti cuaca? Coba !help"],
    ["Mika", "💜💜💜"],
  ]);
  message(name, text);
}, 17500);
requestAnimationFrame(function frame(t) {
  animate(t, mode);
  requestAnimationFrame(frame);
});
