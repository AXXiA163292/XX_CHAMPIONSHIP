const API_BASE = "https://api.cloudflare.com/client/v4";
const DATASET = "cloudflare-workers";
const DEFAULT_WORKER = "xx";
const MAX_MINUTES = 7 * 24 * 60;

function json(data, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function constantTimeEqual(a, b) {
  const left = new TextEncoder().encode(String(a));
  const right = new TextEncoder().encode(String(b));
  let diff = left.length ^ right.length;
  const length = Math.max(left.length, right.length);
  for (let i = 0; i < length; i++) {
    diff |= (left[i] || 0) ^ (right[i] || 0);
  }
  return diff === 0;
}

function authorized(request, env, url) {
  const expected = String(env.MONITOR_ACCESS_KEY || "");
  const header = request.headers.get("Authorization") || "";
  const bearer = header.startsWith("Bearer ") ? header.slice(7) : "";
  const supplied = bearer || url.searchParams.get("key") || "";
  return expected.length >= 12 && constantTimeEqual(supplied, expected);
}

function serviceFilter(workerName) {
  return {
    key: "$metadata.service",
    operation: "eq",
    type: "string",
    value: workerName,
  };
}

function buildFilters(workerName, kind) {
  const filters = [serviceFilter(workerName)];
  if (kind === "errors") {
    filters.push({
      kind: "group",
      filterCombination: "or",
      filters: [
        { key: "$metadata.level", operation: "eq", type: "string", value: "error" },
        { key: "$metadata.spanStatus", operation: "eq", type: "string", value: "error" },
      ],
    });
  }
  return filters;
}

async function cloudflareRequest(env, endpoint, body) {
  const response = await fetch(
    `${API_BASE}/accounts/${encodeURIComponent(env.CF_ACCOUNT_ID)}/workers/observability/telemetry/${endpoint}`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.CF_API_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    },
  );

  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.success === false) {
    const details = Array.isArray(payload?.errors)
      ? payload.errors.map((item) => item.message || item.detail || "Unknown Cloudflare API error")
      : [];
    return {
      ok: false,
      status: response.status >= 400 ? response.status : 502,
      error: details.join("; ") || "Cloudflare Observability API request failed.",
    };
  }
  return { ok: true, payload };
}

function parseRange(url) {
  const raw = Number(url.searchParams.get("minutes") || 60);
  const minutes = Number.isFinite(raw)
    ? Math.max(1, Math.min(MAX_MINUTES, Math.floor(raw)))
    : 60;
  const to = Date.now();
  return { minutes, from: to - minutes * 60_000, to };
}

async function handleKeys(env, workerName) {
  const result = await cloudflareRequest(env, "keys", {
    datasets: [DATASET],
    filters: [serviceFilter(workerName)],
    limit: 1000,
  });
  if (!result.ok) return json({ error: result.error }, result.status);
  return json({ worker: workerName, keys: result.payload.result || [] });
}

async function handleQuery(url, env, workerName, view) {
  const { minutes, from, to } = parseRange(url);
  const rawLimit = Number(url.searchParams.get("limit") || 100);
  const limit = Number.isFinite(rawLimit)
    ? Math.max(1, Math.min(250, Math.floor(rawLimit)))
    : 100;
  const kind = String(url.searchParams.get("kind") || "all").toLowerCase();
  const allowedKinds = new Set(["all", "errors", "r2", "championship"]);
  if (!allowedKinds.has(kind)) {
    return json({ error: "kind must be all, errors, r2, or championship." }, 400);
  }

  const parameters = {
    datasets: [DATASET],
    filterCombination: "and",
    filters: buildFilters(workerName, kind),
  };

  const search = String(url.searchParams.get("search") || "").trim();
  const presetSearch = kind === "r2"
    ? "championship/editions.json"
    : kind === "championship"
      ? "championship"
      : "";
  const needle = search || presetSearch;
  if (needle) parameters.needle = { value: needle, matchCase: false };

  const body = {
    queryId: `xx-monitor-${view}-${kind}`,
    timeframe: { from, to },
    view,
    limit,
    dry: true,
    parameters,
  };

  const result = await cloudflareRequest(env, "query", body);
  if (!result.ok) return json({ error: result.error }, result.status);

  return json({
    worker: workerName,
    view,
    kind,
    timeframe: { from, to, minutes },
    result: result.payload.result || {},
  });
}

const AGGREGATES = {
  "/api/top-requests": "requests",
  "/api/top-cpu": "cpu",
  "/api/top-errors": "errors",
  "/api/top-rpc": "rpc",
  "/api/request-timeline": "timeline",
};

async function handleAggregate(url, env, workerName, mode) {
  const { minutes, from, to } = parseRange(url);
  const raw = Number(url.searchParams.get("limit") || 60);
  const limit = Number.isFinite(raw) ? Math.max(1, Math.min(60, Math.floor(raw))) : 60;
  const filters = [serviceFilter(workerName),
    {key:"$metadata.type", operation:"eq", type:"string", value:"cf-worker-event"}];
  const rpc = mode === "rpc";
  const timeline = mode === "timeline";
  if (!rpc) filters.push({key:"$workers.eventType",operation:"eq",type:"string",value:"fetch"});
  const field = rpc ? "$workers.event.rpcMethods.0" : "$workers.event.path";
  if (!timeline) filters.push({key:field,operation:"exists",type:"string"});
  if (mode === "errors") filters.push({key:"$workers.event.response.status",operation:"gte",type:"number",value:400});
  const calculations = [{operator:"count",alias:"requests"}];
  if (mode === "cpu") calculations.push(
    {operator:"sum",key:"$workers.cpuTimeMs",keyType:"number",alias:"total_cpu_ms"},
    {operator:"avg",key:"$workers.cpuTimeMs",keyType:"number",alias:"avg_cpu_ms"});
  const parameters = {datasets:[DATASET],filterCombination:"and",filters,calculations,limit};
  if (!timeline) {
    parameters.groupBys = [{value:field,type:"string"}];
    parameters.orderBy = {value:mode === "cpu" ? "total_cpu_ms" : "requests",order:"desc"};
  }
  const result = await cloudflareRequest(env,"query",{
    queryId:"xx-monitor-aggregate-"+mode,timeframe:{from,to},view:"calculations",
    limit,dry:true,ignoreSeries:!timeline,
    ...(timeline ? {granularity:Math.max(1000,Math.ceil((to-from)/limit/1000)*1000)} : {}),
    parameters
  });
  if (!result.ok) return json({error:result.error},result.status);
  return json({worker:workerName,mode,timeframe:{from,to,minutes},limit,
    calculations:result.payload.result?.calculations || []});
}


async function handleDailyUsage(env) {
  const now = new Date();
  const start = new Date(now);
  start.setUTCHours(0,0,0,0);
  const recent = new Date(now.getTime()-3600000);
  const query = `query Usage($account: String!, $from: Time!, $recent: Time!, $to: Time!) {
    viewer { accounts(filter: {accountTag: $account}) {
      daily: workersInvocationsAdaptive(limit: 1000, filter: {datetime_geq: $from, datetime_lt: $to}) { sum { requests } dimensions { scriptName } }
      recent: workersInvocationsAdaptive(limit: 1000, filter: {datetime_geq: $recent, datetime_lt: $to}) { sum { requests } dimensions { scriptName } }
    } }
  }`;
  const response = await fetch(API_BASE+"/graphql", {method:"POST",headers:{Authorization:"Bearer "+env.CF_API_TOKEN,"Content-Type":"application/json"},body:JSON.stringify({query,variables:{account:env.CF_ACCOUNT_ID,from:start.toISOString(),recent:recent.toISOString(),to:now.toISOString()}})});
  const payload = await response.json().catch(()=>null);
  const account = payload?.data?.viewer?.accounts?.[0];
  if (!response.ok || payload?.errors?.length || !Array.isArray(account?.daily) || !Array.isArray(account?.recent)) return json({error:"Cloudflare account analytics unavailable. Check Account Analytics Read permission."},502);
  const workers = account.daily.map(row=>({name:row.dimensions.scriptName,requests:Number(row.sum.requests)})).sort((a,b)=>b.requests-a.requests);
  const used=workers.reduce((sum,row)=>sum+row.requests,0);
  const rate=account.recent.reduce((sum,row)=>sum+Number(row.sum.requests),0);
  const limit=100000, remaining=Math.max(0,limit-used);
  const lifespanSeconds=remaining===0?0:rate>0?remaining/rate*3600:null;
  const reset=start.getTime()+86400000;
  const exhaustion=lifespanSeconds===null?null:now.getTime()+lifespanSeconds*1000;
  return json({used,limit,remaining,percentage:used/limit*100,rate,workers,lifespanSeconds,estimatedLimitReached:exhaustion!==null&&exhaustion<reset?new Date(exhaustion).toISOString():null,withinDailyLimit:exhaustion===null||exhaustion>=reset,updatedAt:now.toISOString(),source:"Cloudflare adaptive account analytics"});
}


const BREAKDOWN_FIELDS = {
  endpoints: "$workers.event.path",
  countries: "$workers.event.request.cf.country",
  methods: "$workers.event.request.method",
  users: "xxRequestHandle",
};

async function handleBreakdown(env, workerName, mode) {
  const to = Date.now();
  const start = new Date(to);
  start.setUTCHours(0,0,0,0);
  const from = start.getTime();
  const field = BREAKDOWN_FIELDS[mode];
  const filters = [serviceFilter(workerName)];
  if (mode !== "users") filters.push(
    {key:"$metadata.type",operation:"eq",type:"string",value:"cf-worker-event"},
    {key:"$workers.eventType",operation:"eq",type:"string",value:"fetch"});
  filters.push({key:field,operation:"exists",type:"string"});
  const result = await cloudflareRequest(env,"query",{
    queryId:"xx-monitor-breakdown-"+mode+"-"+workerName,timeframe:{from,to},view:"calculations",
    limit:60,dry:true,ignoreSeries:true,
    parameters:{datasets:[DATASET],filterCombination:"and",filters,
      calculations:[{operator:"count",alias:"requests"}],
      groupBys:[{value:field,type:"string"}],
      orderBy:{value:"requests",order:"desc"},limit:60}
  });
  if (!result.ok) return json({error:result.error},result.status);
  return json({worker:workerName,mode,timeframe:{from,to},limit:60,
    source:"retained observability logs; sampling and missing fields may affect counts",
    calculations:result.payload.result?.calculations || []});
}

async function serviceUsage(env, service) {
  const now=new Date(), day=new Date(now), month=new Date(now);
  day.setUTCHours(0,0,0,0);month.setUTCDate(1);month.setUTCHours(0,0,0,0);
  const nextMonth=new Date(month);nextMonth.setUTCMonth(nextMonth.getUTCMonth()+1);
  const specs={
    r2:{dataset:"r2OperationsAdaptiveGroups",fields:"sum { requests } dimensions { actionType bucketName }",from:month,reset:nextMonth},
    durable:{dataset:"durableObjectsInvocationsAdaptiveGroups",fields:"sum { requests }",from:day,reset:new Date(day.getTime()+86400000)}
  };
  if(service==="logs"){
    const result=await cloudflareRequest(env,"query",{queryId:"xx-monitor-log-usage",timeframe:{from:day.getTime(),to:now.getTime()},view:"calculations",limit:1,dry:true,ignoreSeries:true,parameters:{datasets:[DATASET],calculations:[{operator:"count",alias:"events"}],limit:1}});
    if(!result.ok)return json({error:result.error},502);
    return json({service,source:"Retained observability events, not billable ingestion",calculations:result.payload.result?.calculations||[],updatedAt:now.toISOString()});
  }
  if(service==="r2-storage"||service==="durable-storage"){
    const r2=service==="r2-storage";
    const dataset=r2?"r2StorageAdaptiveGroups":"durableObjectsSqlStorageGroups";
    const fields=r2?"max { payloadSize metadataSize objectCount } dimensions { bucketName }":"max { storedBytes } dimensions { namespaceId }";
    const from=new Date(now.getTime()-86400000);
    const query="query Storage($account: String!, $from: Time!, $to: Time!) { viewer { accounts(filter: {accountTag: $account}) { usage: "+dataset+"(limit: 1000, filter: {datetime_geq: $from, datetime_lt: $to}) { "+fields+" } } } }";
    const response=await fetch(API_BASE+"/graphql",{method:"POST",headers:{Authorization:"Bearer "+env.CF_API_TOKEN,"Content-Type":"application/json"},body:JSON.stringify({query,variables:{account:env.CF_ACCOUNT_ID,from:from.toISOString(),to:now.toISOString()}})});
    const payload=await response.json().catch(()=>null),rows=payload?.data?.viewer?.accounts?.[0]?.usage;
    if(!response.ok||payload?.errors?.length||!Array.isArray(rows))return json({error:payload?.errors?.map(e=>e.message).join("; ")||"Storage analytics unavailable"},502);
    return json({service,rows,updatedAt:now.toISOString(),source:"Peak reported storage over the last 24 hours"});
  }
  const spec=specs[service];if(!spec)return json({error:"Unknown service"},400);
  const query="query ServiceUsage($account: String!, $from: Time!, $to: Time!) { viewer { accounts(filter: {accountTag: $account}) { usage: "+spec.dataset+"(limit: 1000, filter: {datetime_geq: $from, datetime_lt: $to}) { "+spec.fields+" } } } }";
  const response=await fetch(API_BASE+"/graphql",{method:"POST",headers:{Authorization:"Bearer "+env.CF_API_TOKEN,"Content-Type":"application/json"},body:JSON.stringify({query,variables:{account:env.CF_ACCOUNT_ID,from:spec.from.toISOString(),to:now.toISOString()}})});
  const payload=await response.json().catch(()=>null),rows=payload?.data?.viewer?.accounts?.[0]?.usage;
  if(!response.ok||payload?.errors?.length||!Array.isArray(rows))return json({error:payload?.errors?.map(e=>e.message).join("; ")||"Analytics unavailable"},502);
  return json({service,rows,from:spec.from.toISOString(),reset:spec.reset.toISOString(),updatedAt:now.toISOString(),source:"Cloudflare account analytics"});
}

export default {
  async fetch(request, env) {
    if (request.method !== "GET") {
      return json({ error: "Method not allowed." }, 405);
    }

    if (!env.CF_ACCOUNT_ID || !env.CF_API_TOKEN || !env.MONITOR_ACCESS_KEY) {
      return json({ error: "Monitor secrets are not configured." }, 503);
    }
    const url = new URL(request.url);
    if (!authorized(request, env, url)) {
      return json({ error: "Unauthorized." }, 401);
    }

    const workerName = String(env.CF_WORKER_NAME || DEFAULT_WORKER).trim();
    if (!workerName) return json({ error: "CF_WORKER_NAME is empty." }, 500);

    const breakdown = /^\/api\/breakdown\/(endpoints|countries|methods|users)$/.exec(url.pathname);
    if (breakdown?.[1] === "endpoints") {
      const names = [...new Set([workerName,"xx","axxia163292","xx-cloudflare"])];
      const results = await Promise.all(names.map(async name => {
        try {
          const response = await handleBreakdown(env,name,"endpoints");
          const payload = await response.json();
          return {worker:name,...payload,...(!response.ok?{error:payload.error||"Endpoint analytics unavailable."}:{})};
        } catch { return {worker:name,error:"Endpoint analytics unavailable."}; }
      }));
      return json({mode:"endpoints",workers:results,source:"Retained observability logs"});
    }
    if (breakdown) return handleBreakdown(env, workerName, breakdown[1]);
    if (/^\/api\/service\/(r2|durable|logs|r2-storage|durable-storage)$/.test(url.pathname)) return serviceUsage(env,url.pathname.split("/").pop());
    if (url.pathname === "/api/daily-usage") return handleDailyUsage(env);
    if (Object.hasOwn(AGGREGATES, url.pathname)) return handleAggregate(url, env, workerName, AGGREGATES[url.pathname]);
    if (url.pathname === "/health") {
      return json({ ok: true, worker: workerName, service: "XX Cloudflare Monitor" });
    }
    if (url.pathname === "/api/keys") {
      return handleKeys(env, workerName);
    }
    if (url.pathname === "/api/events") {
      return handleQuery(url, env, workerName, "events");
    }
    if (url.pathname === "/api/traces") {
      return handleQuery(url, env, workerName, "traces");
    }
    if (url.pathname === "/api/invocations") {
      return handleQuery(url, env, workerName, "invocations");
    }

    return json({
      service: "XX Cloudflare Monitor",
      endpoints: ["/health", "/api/keys", "/api/events", "/api/traces", "/api/invocations", ...Object.keys(AGGREGATES)],
      authentication: "Bearer token or key query parameter required",
    }, 404);
  },
};
