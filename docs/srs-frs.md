# Requirements and verification

| Area      | Delivered                                                                                                 | Verification                                       |
| --------- | --------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| Air       | City search, opt-in location, modelled and demo snapshots, rolling PM estimate, forecast and stale status | Engine and cache tests, Today browser tests        |
| Profile   | Three-step representative-member setup, export and clear, browser persistence                             | Onboarding browser journey                         |
| Plan      | Filtered, time-anchored scenarios, provider repair and fallback, typed impact                             | Contract tests and twenty golden fixture scenarios |
| Impact    | Client-side comparison, methodology and local daily/weekly ledger                                         | Hand calculation and browser journey               |
| Ask       | Current air, forecast, model comparisons, reference lookup, SSE events and persistent chat                | Contract and browser tests                         |
| Hardening | CSP, fixed provider destinations, bounded API inputs, quota and size checks                               | Automated verification and CI                      |

The current profile models one representative member. Guidance and modelled scenarios are informational. The app has two languages for Today, Plan and Ask, with English simulator, methodology and setup screens. The challenge PDF covers a wider follow-on specification including PWA installability and community-scale illustration.
