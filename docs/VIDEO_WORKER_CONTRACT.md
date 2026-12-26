# CineMind video worker contract

This is the private server-to-server interface used by the main CineMind Studio application. The browser never receives the worker URL or secret.

## Required Vercel environment

- `CINEMIND_WORKER_URL`: base URL of the private worker service.
- `CINEMIND_WORKER_SECRET`: long random shared secret. Keep it server-only.
- `SUPABASE_SERVICE_ROLE_KEY`: existing server-only Supabase service key. Never expose it to browser code or worker logs.

The worker must run on remote compute suitable for the selected video model. Vercel Functions are only the control plane; they are not the GPU video renderer.

## Start a job

The application sends an authenticated JSON request to `POST {CINEMIND_WORKER_URL}/jobs`:

```json
{
  "generation_id": "uuid",
  "project": {
    "id": "uuid",
    "title": "Film title",
    "genre": "Adventure",
    "duration": "1 à 3 minutes"
  },
  "prompt": "Full user scenario",
  "callback_url": "https://app.example/api/generations/callback",
  "callback_token": "shared secret"
}
```

Headers: `Authorization: Bearer <CINEMIND_WORKER_SECRET>`, `Content-Type: application/json`.

The worker must respond promptly with HTTP 202 and:
```json
{ "job_id": "worker-job-id", "model": "actual-model-id" }
```

The worker must then run inference asynchronously. Do not return a fake job or mark a job complete before a real video exists.

## Report progress

POST JSON to `callback_url` with `Authorization: Bearer <callback_token>`:
```json
{
  "generation_id": "uuid",
  "status": "processing",
  "progress": 35
}
```

Allowed statuses: `processing`, `completed`, `failed`. Progress is an integer from 0 to 100. On failure, include `error_code` and `error_message`.

On completion, the worker must first store the rendered video in the private `cinemind-assets` bucket and register its metadata in `public.assets` using the generation's project and owner IDs, then send `status: "completed"` and `progress: 100`. The worker should use a narrowly scoped upload mechanism; never place Supabase service credentials in client-side code or logs.

## Current limitation

The application-side job orchestration and authenticated callback are implemented. A compatible worker and an actual licensed video model are still required before real video rendering can run. No placeholder MP4 or simulated completion is allowed.
