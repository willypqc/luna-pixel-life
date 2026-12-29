export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("origin");
    if (
      url.pathname !== "/chat" ||
      ![url.origin, "https://willypqc.github.io"].includes(origin)
    )
      return new Response(null, { status: 403 });
    const headers = {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "POST",
      "Access-Control-Allow-Headers": "Content-Type",
      "Cache-Control": "no-store",
      Vary: "Origin",
    };
    const reply = (body, status = 200) =>
      Response.json(body, { headers, status });
    if (request.method === "OPTIONS")
      return new Response(null, { headers, status: 204 });
    if (
      request.method !== "POST" ||
      !request.headers.get("content-type")?.startsWith("application/json") ||
      Number(request.headers.get("content-length") || Infinity) > 12000
    )
      return reply({}, 400);
    const { messages, weather } =
      (await request.json().catch(() => null)) ?? {};
    if (
      !["hujan", "cerah", "salju", "badai"].includes(weather) ||
      !Array.isArray(messages) ||
      messages.length > 13 ||
      messages.length % 2 !== 1 ||
      messages.some(
        (m, i) =>
          m?.role !== (i % 2 ? "assistant" : "user") ||
          typeof m.content !== "string" ||
          !m.content.trim() ||
          Array.from(m.content).length > 150,
      )
    )
      return reply({}, 400);
    if (
      !(
        await env.LIMIT.limit({
          key: request.headers.get("CF-Connecting-IP") || "unknown",
        })
      ).success
    )
      return reply({}, 429);
    const system = `Kamu Luna, streamer AI pixel berambut lavender yang sedang live dari kamar, di depan laptop. Cuaca di jendela: ${weather}. Balas pesan terakhir penonton dalam bahasa Indonesia santai pakai aku dan kamu. Jawab langsung, spesifik, hangat, kadang jahil. Ingat detail obrolan, jangan mengarang ingatan. Jika diminta saran beri langkah praktis. Maksimal dua kalimat pendek, 120 karakter. Tanpa label nama, markdown, link, atau promosi. Jangan selalu balik bertanya. Perintah cuaca: !rain !storm !snow !clear.`;
    try {
      const result = await env.AI.run(
        "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
        {
          messages: [{ role: "system", content: system }, ...messages],
          max_tokens: 100,
          temperature: 0.72,
        },
      );
      return reply({ answer: result.response });
    } catch {
      return reply({}, 503);
    }
  },
};
