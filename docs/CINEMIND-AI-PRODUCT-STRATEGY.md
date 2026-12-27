# CineMind AI — Product strategy and implementation blueprint

## Product decision

CineMind is a public, general-purpose AI assistant with a freemium access model. The product is not positioned as a film-only studio or as a generic chatbot clone. Its differentiator is the ability to move from a conversation to a finished, organized result.

## Product promise

**Think with CineMind. Make something real.**

A user can ask a question, explore an idea, draft or revise content, work with code, organize research, and turn the result into a reusable project.

## Core product areas

1. **Chat** — general questions, explanations, brainstorming, writing and reasoning.
2. **Projects** — persistent workspaces with project instructions, conversations and user-provided files.
3. **Create** — structured writing, documents, presentations and visual creation as supported model capabilities become available.
4. **Code** — code generation, explanation, debugging and project-oriented assistance.
5. **Research** — source-aware research and synthesis. Clearly distinguish verified sources from model-generated statements.
6. **Studio** — a guided workflow that turns a goal into a sequence of deliverables. The existing film workflow becomes one template, not the whole product.

## Product principles

- Generalist first: the default experience is a useful assistant, not a menu of disconnected tools.
- Project continuity: users can keep context, files and decisions together.
- Honest capabilities: a feature is marked available only when its model/runtime is configured and passes a real end-to-end test.
- No customer API keys: provider/model credentials stay server-side; users never need to supply their own keys.
- Model portability: the application talks to a provider-neutral inference adapter. Model choice can change without rewriting the product.
- Privacy and security: authenticate users, enforce row-level access, keep secrets server-side, validate uploads and apply per-user quotas.
- Accessible UX: responsive, keyboard-friendly, clear usage feedback and transparent limits.

## Freemium proposal

The following are product limits to validate, not promises about current production capacity.

| Capability | Free | Plus | Pro |
|---|---|---|---|
| General chat | Daily message allowance | Higher allowance | Highest allowance |
| Projects | Small number | More projects | Expanded workspace |
| Context and files | Basic limits | Larger limits | Largest limits |
| Creation tools | Essential tools and limited runs | Higher limits | Highest limits |
| Model access | Efficient default model | Stronger model choices where available | Advanced model choices where available |
| History | Standard history | Extended project history | Extended project history |

Do not publish numerical quotas or prices until inference costs, rate limits, storage and abuse controls have been measured. Do not charge users or enable paid upgrades until billing, age/guardian requirements and support processes are properly established.

## Technical architecture

- **Web app:** Next.js UI, authentication and server routes.
- **Identity and data:** Supabase Auth and Postgres with RLS; private storage for user files.
- **AI orchestration:** server-side CineMind gateway with a provider-neutral interface.
- **Inference adapters:** start with a suitable open-weight model or a managed inference host; keep credentials private. A self-hosted model requires compatible compute and model-weight licensing.
- **Jobs:** persistent generation jobs, queue/worker leases, retries, cancellation and progress.
- **Entitlements:** server-side plan and usage ledger. Never trust a client-supplied plan, balance or remaining quota.
- **Observability:** request IDs, latency, token/compute usage, errors and safety events without logging secrets or unnecessary user content.

## Suggested first-release scope

### Release 1 — A real general assistant
- Public landing page explains CineMind AI rather than only a film studio.
- Sign-up, login and private chat.
- Streaming responses, conversation history and delete controls.
- Server-side inference adapter and safe error handling.
- Basic usage accounting and a free daily allowance.
- Explicit unavailable state if no inference backend is configured; never return a fake answer.

### Release 2 — Projects and files
- Create, rename and delete projects.
- Project instructions and multiple conversations per project.
- Private file uploads with type/size limits and ownership checks.
- Context selection so the user knows what the assistant can reference.

### Release 3 — Creation tools
- Writing and document workflows.
- Code workspace.
- Research with citations and source links.
- Image/audio/video generation only when a real compatible model worker is connected and tested.

### Release 4 — Freemium operations
- Plan entitlements and quotas enforced on the server.
- Usage page and clear limit messages.
- Upgrade flow only after pricing, billing and support are ready.
- Abuse prevention, rate limiting, retention policy and account deletion.

## Current repository reality

The repository already has a Next.js application, Supabase integration, project APIs, an experimental CPU compute module and a film-rendering worker prototype. The numerical CPU primitives are not a trained language model. The CPU film worker renders text cards with synthesized narration; it is not generative cinematic video.

The current codebase does not yet demonstrate a working general-purpose chat inference path. The first engineering milestone is therefore a real, authenticated chat route connected to a tested model adapter, not cosmetic AI branding.

## Acceptance criteria for a public AI launch

- A signed-in user can send a message and receive a real model response.
- Conversation history is saved and isolated per user by RLS.
- Server credentials never reach the browser or repository.
- Quotas are enforced server-side and cannot be bypassed by editing client state.
- Empty, failed, timed-out and rate-limited responses are handled clearly.
- Model identity and capability limits are disclosed accurately.
- No demo/fallback text is presented as generated intelligence.
- Build, type checks, security checks and end-to-end tests pass.
