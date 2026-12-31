import * as ort from "./ort.mjs";
import { topics } from "./topics.js";
ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths = new URL("./", self.location.href).href;
ort.env.logLevel = "error";
let vocab, session, examples;
function tokens(text) {
  const ids = [];
  const words =
    text
      .toLowerCase()
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .match(/[\p{L}\p{N}]+|[^\s]/gu) || [];
  for (const word of words) {
    if (word.length > 100) {
      ids.push(100);
      continue;
    }
    const pieces = [];
    for (let i = 0; i < word.length;) {
      let j = word.length,
        id;
      while (j > i) {
        id = vocab.get((i ? "##" : "") + word.slice(i, j));
        if (id !== undefined) break;
        j--;
      }
      if (id === undefined) {
        pieces.splice(0, pieces.length, 100);
        break;
      }
      pieces.push(id);
      i = j;
    }
    ids.push(...pieces);
  }
  return ids;
}
async function encode(pieces) {
  const ids = [101, ...pieces, 102],
    n = ids.length;
  const tensor = (a) =>
    new ort.Tensor("int64", BigInt64Array.from(a, BigInt), [1, n]);
  const out = await session.run({
    input_ids: tensor(ids),
    attention_mask: tensor(ids.map(() => 1)),
    token_type_ids: tensor(ids.map(() => 0)),
  });
  const data = out.last_hidden_state.data;
  const pooled = new Float32Array(384);
  for (let k = 0; k < data.length; k++) pooled[k % 384] += data[k];
  const norm = Math.hypot(...pooled) || 1;
  return pooled.map((x) => x / norm);
}
async function prepare() {
  const [response, model] = await Promise.all([
    fetch("./vocab.txt"),
    ort.InferenceSession.create("./minilm.onnx", {
      executionProviders: ["wasm"],
    }),
  ]);
  if (!response.ok) throw Error("vocabulary unavailable");
  session = model;
  vocab = new Map((await response.text()).split(/\r?\n/).map((w, i) => [w, i]));
  if (vocab.get("[CLS]") !== 101) throw Error("invalid vocabulary");
  postMessage({ status: "Preparing question matches…" });
  const vectors = [];
  for (const [text] of topics) vectors.push(await encode(tokens(text)));
  examples = vectors;
}
self.onmessage = async ({ data }) => {
  try {
    if (!examples) await prepare();
    const parts = tokens(data),
      scores = topics.map(() => 0);
    postMessage({ status: "Checking your request on this device…" });
    for (let i = 0; i < parts.length; i += 96) {
      const query = await encode(parts.slice(i, i + 112));
      examples.forEach(
        (v, k) =>
          (scores[k] = Math.max(
            scores[k],
            v.reduce((s, x, j) => s + x * query[j], 0),
          )),
      );
      if (i + 112 >= parts.length) break;
    }
    const results = topics
      .map(([, title, question], i) => ({ title, question, score: scores[i] }))
      .sort((a, b) => b.score - a.score);
    postMessage({
      results: results
        .filter((r) => r.score >= Math.max(0.38, results[0].score - 0.1))
        .slice(0, 3),
    });
  } catch (error) {
    postMessage({ failed: true });
  }
};
