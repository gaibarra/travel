// Dev-only in-memory Spark KV shim
// This file provides a tiny async-compatible KV store that mimics
// the shape of window.spark.kv used by the app. It prevents network
// 404 errors when the Spark runtime is not running locally.

const store = new Map<string, any>();

// Populate sensible defaults for development so the app can run without
// a real Spark runtime. These are intentionally lightweight and serializable.
const defaultEmailTemplate = {
  id: 'weekly-performance-report',
  name: 'Reporte Semanal de Rendimiento',
  subject: 'Reporte Semanal - {{week}}',
  htmlContent: '<div><h1>Reporte Semanal</h1><p>Contenido de ejemplo</p></div>',
  textContent: 'Reporte Semanal - contenido de ejemplo',
  variables: ['week', 'weekStart', 'weekEnd', 'totalExpenses']
};

const defaultAutomationConfig = {
  isEnabled: false,
  autoStart: true,
  checkInterval: 1,
  defaultSchedule: {
    frequency: 'weekly',
    dayOfWeek: 1,
    hour: 9,
    minute: 0
  },
  notifications: {
    onSuccess: true,
    onError: true,
    dailySummary: false
  }
};

// Keys and defaults used by the app
const defaults: Record<string, any> = {
  // Demo user can be toggled via Vite env var VITE_DEV_DEMO_USER=true
  // Default will be null unless running in DEV and the env var is set.
  'current-user': null,
  'email-templates': [defaultEmailTemplate],
  'email-schedules': [],
  'email-logs': [],
  'email-automation-config': defaultAutomationConfig,
  'enhanced-email-templates': [],
  'enhanced-email-schedules': [],
  'enhanced-email-logs': [],
  'performance-snapshots': [],
  'weekly-performance-reports': [],
  'email-providers': []
};

// Initialize store with defaults if missing
for (const [k, v] of Object.entries(defaults)) {
  if (!store.has(k)) store.set(k, v);
}

// Optionally enable demo user in development via Vite env var
// Use runtime-safe checks to avoid TypeScript declaration issues.
if (typeof window !== 'undefined' && typeof import.meta !== 'undefined' && (import.meta as any).env && (import.meta as any).env.DEV) {
  const enableDemo = String((import.meta as any).env.VITE_DEV_DEMO_USER) === 'true';
  if (enableDemo) {
    const demoUser = {
      id: 'user-demo-1',
      email: 'demo.user@example.com',
      name: 'Demo User',
      role: 'SUPER_ADMIN',
      companyId: 'company-demo-1',
      avatarUrl: undefined,
      isActive: true,
      createdAt: new Date().toISOString()
    };
    store.set('current-user', demoUser);
    console.info('[dev-spark-kv] demo user enabled via VITE_DEV_DEMO_USER');
  }
}

async function get(key: string) {
  const val = store.has(key) ? store.get(key) : undefined;
  console.log('[dev-spark-kv] get', key, val);
  // return a shallow clone for objects to reduce accidental mutation
  if (val && typeof val === 'object') return JSON.parse(JSON.stringify(val));
  return val;
}

async function set(key: string, value: any) {
  // Store a clone to mimic serialization behaviour
  const toStore = (value && typeof value === 'object') ? JSON.parse(JSON.stringify(value)) : value;
  store.set(key, toStore);
  console.log('[dev-spark-kv] set', key, toStore);
  return true;
}

async function del(key: string) {
  const existed = store.delete(key);
  console.log('[dev-spark-kv] delete', key, 'existed=', existed);
  return existed;
}

async function keys() {
  const k = Array.from(store.keys());
  console.log('[dev-spark-kv] keys', k);
  return k;
}

// Attach to window.spark.kv if not present
if (typeof window !== 'undefined') {
  (window as any).spark = (window as any).spark || {};
  // only set kv if it's missing to avoid stomping a real runtime
  if (!(window as any).spark.kv) {
    (window as any).spark.kv = {
      get,
      set,
      delete: del,
      keys
    };
    console.info('[dev-spark-kv] initialized in-memory KV shim');
  } else {
    console.info('[dev-spark-kv] window.spark.kv already present; shim not applied');
  }
}

// Also intercept fetch requests to the Spark KV HTTP endpoints when in dev
// so code that uses the KV HTTP client doesn't hit a missing backend.
if (typeof window !== 'undefined' && typeof fetch === 'function') {
  const originalFetch = window.fetch.bind(window);

  window.fetch = async (input: RequestInfo, init?: RequestInit) => {
    try {
      const url = typeof input === 'string' ? input : input instanceof Request ? input.url : String(input);

      // Only intercept local spark endpoints
      const parsed = new URL(url, window.location.href);

      // Handle a simple loaded probe
      if (parsed.pathname === '/_spark/loaded' || parsed.pathname === '/_spark/loaded/') {
        return new Response(JSON.stringify({ loaded: true }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }

      const kvPath = '/_spark/kv';
      if (parsed.pathname.startsWith(kvPath)) {
        // Examples:
        // GET  /_spark/kv/:key
        // PUT/POST /_spark/kv/:key
        // DELETE /_spark/kv/:key
        // GET  /_spark/kv (list keys)
  const parts = parsed.pathname.slice(kvPath.length).split('/').filter(Boolean);
  const key = parts[0];
  const subroute = parts[0] ? parts.join('/') : '';

        const method = (init && init.method) ? init.method.toUpperCase() : 'GET';

        if (method === 'GET' && key) {
          const value = await get(key);
          return new Response(JSON.stringify({ value }), { status: 200, headers: { 'Content-Type': 'application/json' } });
        }

        if (method === 'GET' && !key) {
          const k = await keys();
          return new Response(JSON.stringify({ keys: k }), { status: 200, headers: { 'Content-Type': 'application/json' } });
        }

        if ((method === 'PUT' || method === 'POST') && key) {
          // Accept JSON body, form-encoded or Request.json()
          let body: any = undefined;
          // Try init.body first
          if (init && init.body) {
            try { body = JSON.parse(String(init.body)); } catch {}
            if (body === undefined) {
              // try to parse as urlencoded
              try {
                const params = new URLSearchParams(String(init.body));
                body = Object.fromEntries(params.entries());
              } catch {}
            }
          }
          // If still undefined and input is Request, try reading it
          if (body === undefined && input instanceof Request) {
            try { body = await (input as Request).json(); } catch {}
            if (body === undefined) {
              try { const txt = await (input as Request).clone().text(); const params = new URLSearchParams(txt); body = Object.fromEntries(params.entries()); } catch {}
            }
          }

          // If the body contains { key, value } and the path was root (/ _spark/kv), handle it.
          if (!key && body && body.key) {
            await set(body.key, body.value ?? body.defaultValue ?? null);
            return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'Content-Type': 'application/json' } });
          }

          // Normal case: set by path
          await set(key, body);
          return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'Content-Type': 'application/json' } });
        }

        // Support getOrSet patterns
        if (method === 'POST' && (subroute === '_getOrSet' || subroute === 'getOrSet' || subroute === 'get-or-set')) {
          // Expect body { key, defaultValue }
          let body: any = undefined;
          if (init && init.body) {
            try { body = JSON.parse(String(init.body)); } catch {}
          }
          if (!body && input instanceof Request) {
            try { body = await (input as Request).json(); } catch {}
          }
          if (!body || !body.key) {
            return new Response(JSON.stringify({ error: 'missing key' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
          }
          const existing = await get(body.key);
          if (existing !== undefined && existing !== null) {
            return new Response(JSON.stringify({ value: existing }), { status: 200, headers: { 'Content-Type': 'application/json' } });
          }
          await set(body.key, body.defaultValue ?? null);
          return new Response(JSON.stringify({ value: body.defaultValue ?? null }), { status: 200, headers: { 'Content-Type': 'application/json' } });
        }

        if (method === 'DELETE' && key) {
          const ok = await del(key);
          return new Response(JSON.stringify({ ok }), { status: ok ? 200 : 404, headers: { 'Content-Type': 'application/json' } });
        }
        // Unhandled KV route: log details so developer can inspect exact shape,
        // then fallthrough to original fetch which will 404 if no runtime is present.
        try {
          let shortBody: string | undefined = undefined;
          if (init && init.body) {
            const s = String(init.body);
            shortBody = s.length > 200 ? s.slice(0, 200) + '...truncated' : s;
          } else if (input instanceof Request) {
            try { const t = await (input as Request).clone().text(); shortBody = t.length > 200 ? t.slice(0,200)+'...truncated' : t; } catch {}
          }
          console.warn('[dev-spark-kv] unhandled KV request', { method, url: parsed.pathname + parsed.search, body: shortBody });
        } catch (logErr) {
          console.warn('[dev-spark-kv] unhandled KV request (failed to extract body)', parsed.pathname + parsed.search);
        }
      }
    } catch (err) {
      console.error('[dev-spark-kv] fetch interceptor error', err);
      // fallthrough to original fetch
    }

    return originalFetch(input, init);
  };
}

// Also intercept XMLHttpRequest used by some clients
if (typeof window !== 'undefined' && (window as any).XMLHttpRequest) {
  const NativeXHR = (window as any).XMLHttpRequest;
  function DevXHR() {
    const xhr = new NativeXHR();
    let _url: string | null = null;
    const open = xhr.open;
    xhr.open = function(method: string, url: string | URL, async?: boolean, user?: string, password?: string) {
      _url = typeof url === 'string' ? url : String(url);
      return open.apply(xhr, arguments as any);
    };
    const send = xhr.send;
    xhr.send = function(body?: any) {
      try {
        const parsed = new URL(_url || '', window.location.href);
        if (parsed.pathname.startsWith('/_spark/kv') || parsed.pathname === '/_spark/loaded') {
          // emulate async response
          (async () => {
            // reuse fetch-path logic by calling window.fetch which is already intercepted
            try {
              const resp = await window.fetch(_url || '', { method: (xhr as any).method || 'GET', body });
              const text = await resp.text();
              // call onload if present
              (xhr as any).status = resp.status;
              (xhr as any).responseText = text;
              if (typeof (xhr as any).onload === 'function') (xhr as any).onload({ target: xhr });
            } catch (err) {
              if (typeof (xhr as any).onerror === 'function') (xhr as any).onerror(err);
            }
          })();
          return;
        }
      } catch (e) {
        // fallthrough
      }
      return send.apply(xhr, arguments as any);
    };
    return xhr;
  }
  try { (window as any).XMLHttpRequest = DevXHR as any; } catch (e) { console.warn('[dev-spark-kv] failed to patch XHR', e); }
}

export {};
