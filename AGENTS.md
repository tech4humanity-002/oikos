# Agent instructions


## T4H execution continuity and blocker scope

Apply the shared policy: https://github.com/tech4humanity-002/the-pen/blob/main/global/EXECUTION_CONTINUITY_AND_BLOCKER_SEMANTICS.md

A blocker applies only to the smallest operation that depends on it. Do not stop the whole task, agent, session or unrelated work because one operation lacks a dependency, permission, authority or provider. Continue independent inspection, preparation, safe testing and recovery.

Classify precisely: INFORMATIONAL / OPTIONAL_DEPENDENCY_UNAVAILABLE (record if useful; continue); DEGRADED (continue with the known limitation); ACTION_GATED (gate only the consequential action requiring approval or reserved authority); OPERATION_BLOCKED (name the exact operation, dependency, impact, owner and executable recovery step; continue independent work); TASK_BLOCKED (only when no safe, lawful or technically viable path remains for the requested outcome).

A red external commit status is not automatically a blocker. Treat it as blocking only after verifying that the exact check is required by the affected branch's protection/ruleset or deployment protection. T4H production delivery is Cloudflare-first; Vercel status is informational unless explicitly required by an applicable rule. GitHub is source control and evidence, not the default execution runner. A missing receipt means unverified, not automatically failed.

Before retrying, inspect side effects; use bounded retries, idempotency and the smallest safe recovery action. Never bypass security, consent, legal, privacy, destructive-action or reserved-authority controls. A restriction on one consequential operation does not prohibit safe preparation or independent work.
