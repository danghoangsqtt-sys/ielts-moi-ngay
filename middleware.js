// Vercel Edge Middleware — Chống robot cào dữ liệu, công cụ clone trang web & hotlink dữ liệu (Phase 24A · v1.73.0)
// © 2026 Lê Bá Đăng Hoàng · DHsystem (DHSYS-LBDH-2026-IMND-7F3A9C)

const BLOCKED_UA_RE = /(httrack|webcopier|sitesnagger|teleport|webzip|scrapy|python-requests|python-urllib|curl\/|wget\/|go-http-client|libwww-perl|gptbot|ccbot|bytespider|claudebot|ahrefsbot|semrushbot|mj12bot|dotbot|phantomjs|slimerjs)/i;

export const config = {
  matcher: ['/', '/index.html', '/data/:path*', '/js/:path*', '/assets/:path*'],
};

export default function middleware(request) {
  const ua = request.headers.get('user-agent') || '';
  const url = new URL(request.url);

  // 1) Chặn bot cào & công cụ clone trang web
  if (!ua || BLOCKED_UA_RE.test(ua)) {
    return new Response('403 Forbidden — Protected by DHsystem Anti-Scraper Guard', {
      status: 403,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'X-Robots-Tag': 'noindex, nofollow, noarchive',
      },
    });
  }

  // 2) Chặn tải trực tiếp (hotlink) file dữ liệu học tập /data/*.json hoặc mã nguồn /js/*.js từ website lạ
  if (url.pathname.startsWith('/data/') || url.pathname.startsWith('/js/')) {
    const fetchSite = request.headers.get('sec-fetch-site') || '';
    const referer = request.headers.get('referer') || '';
    const isCrossSite = fetchSite === 'cross-site';
    const foreignReferer = referer && !referer.startsWith(url.origin);
    if (isCrossSite || foreignReferer) {
      return new Response('403 Forbidden — Cross-site asset scraping blocked', {
        status: 403,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      });
    }
  }
}
