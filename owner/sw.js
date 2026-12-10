/* Mobile readability release 2026-12-10. */
/* Deliberately network-only, owner scope only. No CacheStorage, background sync,
   API interception or authenticated data persistence. */
'use strict';
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
  const req=event.request, url=new URL(req.url), scope=new URL(self.registration.scope);
  if(req.method!=='GET'||req.mode!=='navigate'||url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return;
  event.respondWith(fetch(req,{cache:'no-store'}).catch(()=>new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer"><title>HIT KENYA Owner — Offline</title><style>body{background:#101012;color:white;font:16px system-ui;margin:0;min-height:100vh;display:grid;place-items:center}main{padding:30px;max-width:360px}strong,a{color:#ffc54b}a{display:inline-block;margin-top:18px}</style><main><strong>HIT KENYA OWNER</strong><h1>Connection required</h1><p>Connect to the internet to sign in and access your private dashboard. No private business records are available offline.</p><a href="${scope.pathname}">Try again when connected</a></main></html>`,{status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer'}})));
});
