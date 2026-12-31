# Generative review on the device

Select **Generate drafts** after reviewing a request. Judges can try the complete rules-based workflow immediately. The model download is optional.

BriefReady checks for an English text model already available through the browser LanguageModel API. If unavailable, the reviewer can choose Qwen3 0.6B. When the browser model fails the retry dialog offers the local Qwen option. Cancel or close the dialog to preserve existing work.

- [Qwen3 0.6B](https://huggingface.co/Qwen/Qwen3-0.6B), [Unsloth Q4_K_M GGUF](https://huggingface.co/unsloth/Qwen3-0.6B-GGUF/tree/50968a4468ef4233ed78cd7c3de230dd1d61a56b), Apache 2.0. The 396,705,472 byte weights are downloaded directly from Hugging Face after opt-in. SHA-256 ac2d97712095a558e31573f62f466a3f9d93990898b0ec79d7c974c1780d524a.
- [Wllama 4.1.0](https://www.npmjs.com/package/@wllama/wllama/v/4.1.0) from the MIT-licensed npm package. The bundled JavaScript and WebAssembly runtime run single-threaded on the CPU in a browser worker. See LICENCE.
- The model host and static host receive normal file requests, including IP addresses. BriefReady sends no request text, prompts or replies to either host. Browser cache storage may retain model files. Clear site data to remove them.

## Checks and limits

The full original request is supplied to the drafting model. Generation is separate from the MiniLM matching tool. The output must have the requested JSON structure. The reviewer selects suggestions. For proposed checklist items the app uses only the exact extracted words, checks source occurrence, suppresses common negative or tentative forms and requires separate approval. The exact quote can still be misleading. Confirm its meaning and check for duplicates.

A comparison is hypothetical and cannot provide a reply. A test condition is drafted only after a user enters a reply. Replacing the comparison or test resets approval. Read and correct the draft before approval. Small models can repeat questions, miss context, invent options or propose weak tests.

Qwen has a conservative input guard of 4,400 serialized characters and a 4,096-token context. Dense text can hit token limits sooner. The main editor still accepts 10,000 characters. First-use transfer, memory and CPU time vary substantially. Prefer a modern desktop browser with sufficient free storage and memory. Restricted downloads, a slow connection, memory pressure or invalid output can prevent generation. The local review is preserved.

## Reproduce the separate real-model smoke test

Build the app and run `node try-model.mjs PATH_TO_Q4_K_M_GGUF` in the repository. The harness verifies the weight digest and serves those exact bytes to a clean local browser profile in place of the model download. The runtime, inference, review UI, ledger and export remain real. This isolates model behavior from network availability. Test diagnostics and screenshots use a sibling work directory. Tests with simulated browser replies are identified separately in tests/ai.spec.ts.
