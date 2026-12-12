# Secure lead-routing specification and task checkpoint

## Checkpoint before edits
- Scope: remove every Telegram mention/link and replace contact prompts with the confirmed phone/email channels; assess Bitrix24 + MAX lead routing without enabling an endpoint.
- Owner decision: the current Telegram destination is not the owner's channel; remove Telegram CTAs/links. Do not invent a MAX link or externally publish.
- Verified baseline: isolated branch `hermes-subagent/subagent-sa-2-ffae60d3`, starting commit `eee808518fc821c57fd0884406c78a93bb1617d4`, clean working tree. `site-config.json` has confirmed phone/email values, `leadEndpoint` and `maxUrl` empty, and a Telegram URL. Source scan found Telegram text and link usage in the home page, contacts page, LeadForm and HeroQuiz. No Bitrix/MAX backend configuration found in source/workflow/scripts search.
- Last project checkpoint available: `PROJECT_STATE.md` (12 Dec 2026) describes current site state; `PROJECT_HISTORY.md` records latest UI cleanup and 11-page build. This isolated branch is based on the stated `eee8085` site commit.
- Last executor/step: parent supplied the worktree and scope; this subagent verified branch, clean tree, config and source occurrences. No backend has been verified or exercised.
- Next: remove Telegram references and field expectation, document secure integration requirements, run source scans/tests/build, commit locally only.
- Status: Telegram removal authorized; backend activation not authorized and prerequisites remain unresolved.

## Secure Bitrix24 + MAX routing proposal (not implemented or activated)

### Recommended boundary
Keep the GitHub Pages site static. Submit only to a separately operated HTTPS serverless/API backend (for example, a Cloudflare Worker or a small service controlled by the owner), never directly to Bitrix24 or MAX from browser code. Store Bitrix24 credentials and MAX bot credentials only as backend secrets. Do not expose secrets in public variables, built assets, query strings, logs, or error responses. The backend validates and normalizes input, applies anti-abuse limits, creates a Bitrix24 lead, and sends a minimal notification to a configured MAX chat. Return a generic result to the browser; never return CRM response bodies or tokens.

### Request/data flow
1. Browser collects only owner-approved fields, displays an explicit privacy notice/consent, and POSTs JSON to a confirmed HTTPS endpoint. Include a honeypot and reasonable input bounds; no credential in static config.
2. Backend enforces origin policy as defense-in-depth (not authentication), content type/size limits, strict schema validation, rate limiting, bot challenge or equivalent abuse control, and idempotency/replay protection. Avoid retaining raw IPs or request bodies beyond the approved retention policy; redact logs.
3. Backend maps fields to an explicit Bitrix24 lead schema and creates the lead using server-side credentials. Do not accept arbitrary CRM fields, URLs, or destination IDs from the browser.
4. On CRM success, send MAX notification to a fixed server-side chat ID with only approved minimum details and a CRM reference; escape message content. Define retry/de-duplication and failure handling so notification failure does not create duplicate leads.
5. Return a non-sensitive success/error response. Add monitoring without PII and a documented deletion/retention path.

### Exact owner inputs required before implementation/activation
- Backend owner/operator and approved hosting/runtime; confirmed HTTPS route/domain, deployment and rollback owner.
- Bitrix24 portal/base URL, credential type and least-privilege scope, approved lead field mapping (including title/source/status/assigned owner and required custom fields), duplicate policy, and test portal/record verification method. Supply secrets only through backend secret management, never chat or source.
- MAX bot/app provisioning owner, approved fixed chat ID and test destination, permitted notification fields, and credentials provisioned as backend secrets. No public MAX link is required or assumed.
- Exact form fields to collect, lawful basis and consent text, privacy notice URL, data controller/contact, purpose, retention/deletion policy, cross-border/data residency constraints, and approved handling of sensitive content.
- Abuse controls and thresholds: rate limits, CAPTCHA/challenge provider if needed, honeypot behavior, allowed origins, alerting, retention/redaction, and incident contact.
- Owner acceptance criteria for success/failure UX, CRM test submission, MAX test notification, retries/idempotency and operational monitoring.

### Current integration status
`leadEndpoint` is empty and `maxUrl` is empty. Source/workflow/script inspection found no configured Bitrix24/MAX receiver, credential wiring or test route. The existing form is intentionally unavailable while the endpoint is empty. No lead was sent, no secrets were read, no external service was configured, and no deployment occurred. Backend work must wait for the inputs above and separate owner approval.