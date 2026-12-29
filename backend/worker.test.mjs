import worker from "./worker.mjs";
import assert from "node:assert/strict";
const origin = "https://willypqc.github.io";
const messages = [{ role: "user", content: "Hai" }];
async function run(role = "user", success = true) {
  const body = JSON.stringify({
    weather: "hujan",
    messages: [{ role, content: "Hai" }],
  });
  const req = new Request("https://example.workers.dev/chat", {
    method: "POST",
    headers: {
      origin,
      "content-type": "application/json",
      "content-length": String(body.length),
    },
    body,
  });
  return worker.fetch(req, {
    LIMIT: { limit: () => ({ success }) },
    AI: {
      run: (_, args) => {
        assert.deepEqual(args.messages.slice(1), messages);
        return { response: "Halo!" };
      },
    },
  });
}
assert.deepEqual(await (await run()).json(), { answer: "Halo!" });
assert.equal((await run("system")).status, 400);
assert.equal((await run("user", false)).status, 429);
