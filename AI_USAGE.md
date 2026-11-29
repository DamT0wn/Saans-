# AI usage

Codex assisted in scaffolding, implementation, tests and debugging. The build prompt specified Compute-then-Explain and the project’s phase checkpoints. The app’s deterministic calculations are checked against hand-derived test expectations. This file records no manual code corrections or live model evaluation.

## Daily plan

Saans ranks eligible actions and computes exposure and operational transport emissions before involving a model. The provider receives action IDs, time anchors, rationale, modelled effects, air category and checkbox settings. It receives no free-text household profile or exact coordinates. The app validates IDs, times, categories represented, citations and numeric-free prose. It attaches all displayed impact figures from the engine after validation. A brief validation repair can precede the configured secondary provider and the rule-based plan. Demo mode always uses the keyless rule-based plan.

For live wording, set DEMO_MODE=false and set GEMINI_MODEL and GEMINI_API_KEY in .env.local. Optionally set COMPAT_PROVIDER to groq, openrouter or ollama and set COMPAT_MODEL. Remote compatible providers require COMPAT_API_KEY. The Ollama adapter points to the loopback service. Choose a structured-output capable model from your provider. Keep keys server-side.

[Gemini structured output](https://ai.google.dev/gemini-api/docs/structured-output) · [OpenAI Chat Completions reference](https://platform.openai.com/docs/api-reference/chat/create)

Run npm run eval for the mocked scenarios. To run npm run eval:live, supply provider settings directly in your process environment with DEMO_MODE=false. The live suite sends the twenty fixture scenarios to the configured provider.

## Ask

Saans recognizes supported topics locally on the server and uses fixed, read-only tools. The model can reorder vetted answer blocks when several tools supply relevant information. It receives the blocks and their identifiers. Raw chat questions are processed by the Saans route and are excluded from provider requests. Numbers and source links are rendered directly from the tool results.

Production also accepts the existing Vercel secret named `API_KEY` when `GEMINI_API_KEY` is unset and `GEMINI_MODEL` is configured. Keep only Gemini credentials in that compatibility variable.
