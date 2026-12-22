# XX Cloudflare Monitor

A separate, read-only Cloudflare Worker for inspecting the stored Workers Observability data produced by the existing `xx` Worker.

It does not import, modify, or deploy the main application. It has no R2 or Durable Object bindings. It only calls Cloudflare's Workers Observability Telemetry API.

## What it can query

- `/api/keys`: available telemetry fields for Worker `xx`.
- `/api/events`: stored log and telemetry events.
- `/api/traces`: distributed trace summaries.
- `/api/invocations`: invocation records.
- `/health`: confirms the monitor is configured and reachable.

All endpoints require the monitor access key. All queries are read-only and use `dry: true`.

Event query options:

- `minutes`: lookback window, 1 to 10080. Default 60.
- `limit`: maximum returned events, 1 to 250. Default 100. Use `limit=60` for ChatGPT-assisted diagnostic requests.
- `kind`: `all`, `errors`, `r2`, or `championship`.
- `search`: optional text search.

Examples:

- `/api/events?kind=errors&minutes=60`
- `/api/events?kind=r2&minutes=120`
- `/api/events?kind=championship&minutes=1440`
- `/api/traces?minutes=60`
- `/api/invocations?minutes=60`

The R2 preset searches telemetry events for `championship/editions.json`. The events endpoint is also useful for inspecting individual span/event metadata. Trace summaries may not include every span detail.

## Aggregated diagnostics

All five endpoints use server-side calculations over retained telemetry. Default and maximum limit: 60 groups (or approximately 60 time buckets for timeline). Existing authentication is unchanged.

- `/api/top-requests?minutes=1440&limit=60`: HTTP invocation counts grouped by path.
- `/api/top-cpu?minutes=1440&limit=60`: total and average CPU by path, ordered by total CPU.
- `/api/top-errors?minutes=1440&limit=60`: HTTP status 400 and above grouped by path.
- `/api/top-rpc?minutes=1440&limit=60`: invocation counts grouped by first recorded RPC method (not individual RPC calls).
- `/api/request-timeline?minutes=1440&limit=60`: HTTP invocation counts over time.

Counts use invocation log records rather than application log messages. Sampling and retention can affect totals. These are not billing counters. Redeploy the monitor after updating its source.

## Required Cloudflare credentials

Create a Cloudflare API token scoped to the account that owns Worker `xx`.

Required permission:

- Account
- Workers Observability
- Read

Do not use the Global API Key. Do not grant edit, deploy, R2, or Durable Objects permissions.

You need these three Worker secrets:

- `CF_ACCOUNT_ID`: your Cloudflare account ID.
- `CF_API_TOKEN`: the scoped read-only API token.
- `MONITOR_ACCESS_KEY`: a separate random secret of at least 12 characters. This protects the monitor endpoint.

Optional setting:

- `CF_WORKER_NAME`: defaults to `xx`.

Never commit these values or send them in chat.

## Deploy

From the repository root:

```sh
npx wrangler secret put CF_ACCOUNT_ID --config cloudflare/monitor/wrangler.jsonc
npx wrangler secret put CF_API_TOKEN --config cloudflare/monitor/wrangler.jsonc
npx wrangler secret put MONITOR_ACCESS_KEY --config cloudflare/monitor/wrangler.jsonc
npx wrangler deploy --config cloudflare/monitor/wrangler.jsonc
```

When prompted, enter each value directly in the terminal. The token and access key are stored as Worker secrets.

The deployed URL will use the `xx-cloudflare` Worker subdomain shown by Wrangler.

## Call it

Send the monitor access key as a Bearer token, or use the `key` query parameter to open an endpoint directly in a browser:

```sh
curl -H "Authorization: Bearer YOUR_MONITOR_ACCESS_KEY" \
  "https://YOUR-MONITOR-URL/api/events?kind=r2&minutes=120"
```

Browser URL example:

```
https://YOUR-MONITOR-URL/api/events?kind=r2&minutes=120&key=YOUR_MONITOR_ACCESS_KEY
```

URL authentication is less private because the key can appear in browser history and request logs. Prefer the Bearer header when possible. If the key contains characters such as `+`, URL-encode it as `%2B`.

For ChatGPT-assisted investigation, retrieve the JSON from the relevant endpoint and share its response. Do not share either secret.

## Notes

- This reads data Cloudflare has already retained. It cannot recover telemetry that was never captured or has expired.
- The main `xx` Worker already has Workers Logs and tracing enabled in the repository's `wrangler.jsonc`. Traces are subject to Cloudflare's retention and account-level observability limits.
- A successful R2 span confirms the storage operation completed. To prove which edition fields were saved, the application must also log safe, structured save details. This monitor does not expose R2 object contents.
