// Cloudflare Worker — reverse proxy for API routes + static asset serving.
// این فایل جلوی asset handler کلادفلر می‌ایستد تا درخواست‌های POST به /api/*
// به‌جای 405، به بک‌اند (suga.run) فوروارد شوند. معادل frontend/vercel.json.
//
// مسیرهای پروکسی‌شده: /api/*, /auth/*, /upload/*
// بقیه‌ی مسیرها (SPA و فایل‌های استاتیک) از طریق ASSETS سرو می‌شوند.

const DEFAULT_BACKEND = 'https://ebxh6cw8k0fy-production-ie00nenq.us-central1.suga.run';

const PROXY_PREFIXES = ['/api', '/auth', '/upload'];

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const needsProxy = PROXY_PREFIXES.some(
      (prefix) => url.pathname === prefix || url.pathname.startsWith(`${prefix}/`)
    );

    if (!needsProxy) {
      // SPA + فایل استاتیک (index.html برای مسیرهای ناشناخته طبق not_found_handling)
      return env.ASSETS.fetch(request);
    }

    const backend = (env.BACKEND_ORIGIN || DEFAULT_BACKEND).replace(/\/+$/, '');
    const target = new URL(url.pathname + url.search, backend);

    // هدرها را کپی می‌کنیم ولی Host را حذف می‌کنیم تا fetch خودش ست کند
    const headers = new Headers(request.headers);
    headers.delete('host');

    const init = {
      method: request.method,
      headers,
      redirect: 'manual',
    };
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      init.body = await request.arrayBuffer();
    }

    const upstream = await fetch(target, init);

    // هدرهای پاسخ را برمی‌گردانیم (شامل Set-Cookie چندگانه)
    const responseHeaders = new Headers();
    for (const [key, value] of upstream.headers.entries()) {
      if (key.toLowerCase() === 'set-cookie') continue; // جداگانه اضافه می‌شود
      responseHeaders.append(key, value);
    }
    const setCookies =
      typeof upstream.headers.getSetCookie === 'function'
        ? upstream.headers.getSetCookie()
        : [];
    for (const cookie of setCookies) responseHeaders.append('set-cookie', cookie);

    return new Response(upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: responseHeaders,
    });
  },
};
