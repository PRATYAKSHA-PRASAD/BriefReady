# Optional local question matching

On the hosted Review page choose Find more questions, then Run local AI. Try “We need an app where farmers give away unsold vegetables to shelters.” Inspect the suggestion about unclaimed donations. Selecting a suggestion adds an editable missing decision. The model cannot approve anything.

## Design and limitations

The server supplies static files only. On consent a dedicated browser worker uses the same site to fetch approximately 35 MB of assets. The server sees standard asset requests. No client text is submitted. The worker processes the exact source quotes attached to candidate deliverables, falling back to the original request when there are none. The manual review and primary rules work independently.

The worker implements a limited English WordPiece tokenizer, mean pooling and normalization. It compares overlapping windows of up to 112 tokens with examples from topics.js using cosine similarity. It keeps up to three close matches above a tuned threshold. This is semantic retrieval from a finite library, with no generative agent. It may miss context and negation or return irrelevant questions. The score is a ranking signal, never a confidence estimate. Every question requires reviewer selection.

## Attribution

- [all-MiniLM-L6-v2](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2) by the sentence-transformers contributors. Quantized ONNX model and vocabulary from [Xenova revision 751bff3](https://huggingface.co/Xenova/all-MiniLM-L6-v2/tree/751bff37182d3f1213fa05d7196b954e230abad9). Apache 2.0 license in APACHE-LICENSE.txt. The model is renamed from onnx/model_quantized.onnx to minilm.onnx, with unchanged weights. SHA-256 afdb6f1a0e45b715d0bb9b11772f032c399babd23bfc31fed1c170afc848bdb1.
- [ONNX Runtime Web 1.22.0](https://github.com/microsoft/onnxruntime/tree/v1.22.0) by Microsoft. MIT license in ORT-LICENSE.txt. The WASM-only module is renamed from ort.wasm.min.mjs to ort.mjs. The matching single-thread configuration uses the bundled SIMD WebAssembly runtime.
- Synthetic topic examples and client questions are project content prepared with Codex. No model training or fine-tuning was performed.

The main app separately constructs prompts from candidate actions, such as what to do when inputs are missing or a previous step fails. The dialog labels these as From the request. Library results are labeled AI library match. Questions can still be irrelevant and clear requests may have no suggestions.
