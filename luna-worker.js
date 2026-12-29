// Keep model loading and CPU inference off the animation thread.
let model;
async function load() {
  const { pipeline, env } =
    await import("https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js");
  env.allowLocalModels = false;
  env.backends.onnx.wasm.numThreads = 1;
  let percent = -1;
  model = await pipeline(
    "text-generation",
    "onnx-community/Qwen2.5-0.5B-Instruct",
    {
      device: "wasm",
      dtype: "q8",
      progress_callback(event) {
        if (event.status !== "progress" || !event.file.endsWith(".onnx"))
          return;
        const value = Math.floor(event.progress);
        if (value !== percent && Number.isFinite(value)) {
          percent = value;
          postMessage({ progress: value });
        }
      },
    },
  );
  postMessage({ ready: true });
}
self.onmessage = async ({ data }) => {
  try {
    if (data.init) {
      await load();
      return;
    }
    const known = recall(data.messages);
    if (known) {
      postMessage({ answer: known });
      return;
    }
    const weather = {
      rain: "hujan",
      clear: "cerah",
      storm: "badai",
      snow: "bersalju",
    }[data.mode];
    const latest = data.messages.at(-1).content.toLowerCase();
    const terms = latest.match(/[a-z]{4,}/g) || [];
    const followUp =
      terms.length < 2 ||
      /tadi|itu|dia|nya\b|lanjut|terus|lagi|kenapa/.test(latest) ||
      data.messages
        .slice(0, -1)
        .some((m) =>
          terms.some(
            (term) =>
              ![
                "kamu",
                "saya",
                "luna",
                "yang",
                "dari",
                "mau",
                "ingin",
                "bisa",
              ].includes(term) && m.content.toLowerCase().includes(term),
          ),
        );
    const messages = [
      {
        role: "system",
        content:
          "Kamu Luna. Jawab singkat dalam bahasa Indonesia." +
          (/hujan|cuaca|salju/.test(latest)
            ? " Cuaca sekarang " + weather + "."
            : ""),
      },
      ...(followUp ? data.messages : data.messages.slice(-1)),
    ];
    const [result] = await model(messages, {
      max_new_tokens: 32,
      no_repeat_ngram_size: 3,
      do_sample: false,
      return_full_text: false,
      repetition_penalty: 1.08,
    });
    const answer = result.generated_text
      .at(-1)
      .content.replace(/^Luna\s*:\s*/i, "")
      .trim()
      .split("\n")[0];
    if (!answer) throw Error("Empty response");
    const chars = Array.from(
      answer.match(/^.{10,105}?[.!?](?=\s|$)/u)?.[0] || answer,
    );
    postMessage({
      answer:
        chars.length > 110
          ? chars
              .slice(0, 107)
              .join("")
              .replace(/\s+\S*$/, "") + "…"
          : chars.join(""),
    });
  } catch (error) {
    console.warn("Luna AI", error.message);
    postMessage({ failed: true });
  }
};
// Resolve explicit introductions from viewer turns only. Never treat the
// model's own guesses as names supplied by the viewer.
function recall(messages) {
  const names = new Map();
  for (const { role, content } of messages) {
    if (role !== "user") continue;
    const pet = content.match(
      /\b(kucing|anjing|kelinci|hamster|burung)(?:ku)?[ ,]+(?:yang )?(?:namanya adalah|namanya|bernama)\s+([\p{L}-]+)/iu,
    );
    if (pet && !/^(apa|siapa|adalah)$/i.test(pet[2]))
      names.set(pet[1].toLowerCase(), pet[2]);
    const intro = content.match(
      /\b(?:namaku|nama aku|panggil aku)\s+([\p{L}-]+)/iu,
    );
    if (intro && !/^(apa|siapa|adalah)$/i.test(intro[1]))
      names.set("viewer", intro[1]);
  }
  const text = messages.at(-1).content.toLowerCase();
  for (const [key, name] of names) {
    if (key === "viewer") continue;
    if (text.includes(key) && /nama|bernama/.test(text)) {
      if (/siapa|apa nam|ingat|inget/.test(text))
        return name + ", kan? Aku masih ingat kok 💜";
      return (
        name +
        "! Lucu banget namanya. Dia tipe yang manja atau suka main sendiri?"
      );
    }
  }
  if (names.has("viewer") && /namaku|nama aku|panggil aku/.test(text)) {
    return /siapa|apa nam|ingat|inget/.test(text)
      ? "Kamu " + names.get("viewer") + ", kan? 💜"
      : "Oke, aku panggil kamu " + names.get("viewer") + " ya!";
  }
}
