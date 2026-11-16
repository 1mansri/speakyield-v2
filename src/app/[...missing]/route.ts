/**
 * Every address that matches no route (real pages, the API, metadata files and public files always
 * win over a catch-all). The site has two root layouts, (site) in English and (farmer) in Hindi, so
 * there is no single layout for a 404. A rendered not-found page here would reach the browser as
 * Next's empty error shell until JavaScript runs, so this answers with one small, complete HTML
 * document instead: status 404, lang="en", readable without JavaScript, in the site's colours, never
 * indexed. Farmers are pointed to /app, everyone else to /.
 */
const PAGE = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#E5A823">
<title>Page not found · SpeakYield</title>
<style>
body{margin:0;min-height:100vh;display:grid;place-content:center;padding:24px;background:#E5A823;color:#1B1712;font:400 18px/1.6 system-ui,"Noto Sans Devanagari",sans-serif}
main{max-width:560px}
p.hi{font-size:26px;margin:0}
h1{font-size:clamp(32px,6vw,48px);line-height:1.1;margin:8px 0 12px}
nav{display:flex;flex-wrap:wrap;gap:16px;margin-top:24px}
a{display:inline-flex;align-items:center;min-height:48px;padding:0 20px;font-weight:700;text-decoration:none;color:#F3EEDD;background:#24356F;border:2px solid #1B1712;box-shadow:0 0 0 3px #E5A823,0 0 0 5px #1B1712}
a.line{background:transparent;color:#1B1712}
a:focus-visible{outline:3px solid #24356F;outline-offset:6px}
</style>
</head>
<body>
<main>
<p class="hi" lang="hi">यह पन्ना नहीं मिला</p>
<h1>This page does not exist.</h1>
<p>The address may be mistyped, or the page has moved.</p>
<nav><a href="/">Go to the home page</a><a class="line" href="/app" lang="hi">ऐप खोलिए</a></nav>
</main>
</body>
</html>`;

function notFound(): Response {
  return new Response(PAGE, {
    status: 404,
    headers: { "content-type": "text/html; charset=utf-8", "x-robots-tag": "noindex", "cache-control": "public, max-age=300" },
  });
}

export const GET = notFound;
export const HEAD = notFound;
