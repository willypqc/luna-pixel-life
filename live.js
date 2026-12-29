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
let nickname = "",
  pet = "";
function respond(text) {
  const name = text.match(/(?:panggil aku|namaku) ([a-z-]+)/i)?.[1];
  if (name && !/^(apa|siapa)$/i.test(name)) {
    nickname = name[0].toUpperCase() + name.slice(1);
    return "Oke, aku panggil kamu " + nickname + " ya 💜";
  }
  if (nickname && /namaku|nama aku/.test(text))
    return "Kamu " + nickname + ", kan? 💜";
  const animal = text.match(
    /(?:kucing|anjing|kelinci)(?:ku)? (?:namanya|bernama) ([a-z-]+)/i,
  )?.[1];
  if (animal && !/^(apa|siapa)$/i.test(animal)) {
    pet = animal[0].toUpperCase() + animal.slice(1);
    return pet + "! Dia suka main apa?";
  }
  if (pet && /nama/.test(text) && /kucing|anjing|kelinci/.test(text))
    return pet + ", dong! 💜";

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
  if (/hai|halo|hello|^hi\b/.test(text))
    return "Hai " + (nickname || "Willy") + "! Lagi ngapain? 💜";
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
// Set this to the deployed Worker URL for GitHub Pages.
const endpoint = location.hostname.endsWith(".workers.dev") ? "/chat" : "";
aiButton.hidden = !endpoint;
document.querySelector("#privacy").hidden = !endpoint;
let enabled = Boolean(endpoint),
  active;
const waiting = [],
  history = [];
function finish(text) {
  message("Luna", text);
  waiting.shift();
  active = null;
  generate();
}
async function generate() {
  if (active || !waiting.length || !enabled) return;
  const user = { role: "user", content: waiting[0] };
  const controller = new AbortController();
  active = controller;
  const timeout = setTimeout(() => controller.abort(), 18000);
  state.textContent = "Luna sedang mengetik…";
  const weather = {
    rain: "hujan",
    storm: "badai",
    clear: "cerah",
    snow: "salju",
  }[mode];
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      signal: controller.signal,
      credentials: "omit",
      referrerPolicy: "no-referrer",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        weather,
        messages: [...history, user],
      }),
    });
    if (!response.ok) throw Error("offline");
    const data = await response.json();
    const raw = data.answer;
    if (typeof raw !== "string" || !raw.trim()) throw Error("empty");
    if (active !== controller) return;
    const text = raw
      .replace(/^Luna\s*:\s*/i, "")
      .replace(/\s+/g, " ")
      .trim();
    const chars = Array.from(text);
    const answer =
      chars.length > 145
        ? chars
            .slice(0, 142)
            .join("")
            .replace(/\s+\S*$/, "") + "…"
        : text;
    history.push(user, { role: "assistant", content: answer });
    if (history.length > 12) history.splice(0, 2);
    state.textContent = "";
    finish(answer);
  } catch {
    if (active !== controller) return;
    state.textContent = "AI sibuk • Balasan lokal";
    finish(respond(user.content.toLowerCase()));
  } finally {
    clearTimeout(timeout);
  }
}
aiButton.onclick = () => {
  enabled = !enabled;
  active?.abort();
  active = null;
  history.length = waiting.length = 0;
  state.textContent = "";
  aiButton.setAttribute("aria-pressed", String(enabled));
  aiButton.textContent = enabled ? "✦ AI aktif" : "✦ AI mati";
  aiButton.title = enabled
    ? "Matikan AI dan hapus konteks"
    : "Aktifkan Cloudflare AI";
  document.querySelector("#privacy").hidden = !enabled;
};
form.onsubmit = (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  const useAI = enabled && !/^!(rain|storm|clear|snow|help)\b/i.test(text);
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
