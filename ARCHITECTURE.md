# Architecture

```mermaid
flowchart LR
  Screen[App Router and browser UI] --> API[Validated API routes]
  Screen --> Local[Profile, ledger and history in browser storage]
  Screen --> Engine[Pure deterministic engine]
  API --> Air[Air and weather services]
  Air --> Meteo[Open-Meteo]
  Air --> Engine
  API --> AI[Plan and chat orchestration]
  AI --> Engine
  AI --> Knowledge[Curated local knowledge]
  AI --> Provider[Configured provider adapters]
```

The engine contains no platform or network code. Services fetch model forecasts, use a bounded process cache and normalize them into a 48-hour snapshot. APIs own input validation and limits. Provider adapters only use fixed destinations and reject redirects.

## Compute then explain

The plan's eligible scenarios, anchors and estimates come from deterministic functions. The provider receives a reduced facts block. The validator enforces membership, unique IDs, family coverage, exact anchors and citations, plus numeric-free prose. Bad drafts receive one repair per available provider within an overall deadline. Engine estimates are attached by candidate ID. The browser stores one modelled scenario per day to avoid summing overlapping estimates.

Chat routes a question to fixed read-only tools. Direct figures and source links are constructed from weather data, the engine, and a curated source catalog. A configured model can reorder vetted blocks. It receives vetted tool blocks and no user chat text. Checked facts are emitted as SSE blocks.

## Degradation and deployment

Air services use fresh data, the last process-cached forecast, then labelled demo fixtures. AI uses configured primary, secondary and rule-based responses. Demo uses fixtures and rule-based responses with no provider calls. Caches and quotas are instance-local. Local fallback uses a shared unattributed quota. On Vercel the limiter accepts its platform-managed forwarding header.

The document CSP uses a new script nonce per request and dynamic rendering. Local storage operations tolerate unavailable or invalid data. This app has no backend user database.
