/* Install UI only; no session, authentication or private-record storage. */
(() => {
  'use strict';
  const script = document.currentScript;
  const scope = new URL('./', script.src);
  const buttons = [...document.querySelectorAll('[data-hk-install]')];
  const hints = [...document.querySelectorAll('[data-hk-install-help]')];
  let promptEvent = null, busy = false;
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const show = text => hints.forEach(el => {el.textContent=text; el.hidden=!text;});
  const sync = () => buttons.forEach(b => {b.hidden=standalone(); b.disabled=busy;});
  addEventListener('beforeinstallprompt', event => {event.preventDefault(); promptEvent=event; sync();});
  addEventListener('appinstalled', () => {promptEvent=null; show('Owner app installed. Open HIT Owner from your home screen.'); buttons.forEach(b=>b.hidden=true);});
  buttons.forEach(button => button.addEventListener('click', async () => {
    if (busy || standalone()) return;
    if (!promptEvent) {show('In Chrome, tap the three-dot menu, then Add to Home screen or Install app. Choose Install if offered.'); return;}
    busy=true; sync(); const event=promptEvent; promptEvent=null;
    try {await event.prompt(); const result=await event.userChoice; show(result.outcome==='accepted'?'Installation accepted. Look for HIT Owner on your home screen.':'Installation cancelled. You can install from the Chrome menu.');}
    catch {show('Use the Chrome menu: Add to Home screen or Install app.');}
    finally {busy=false;sync();}
  }));
  sync();
  if ('serviceWorker' in navigator && isSecureContext) {
    navigator.serviceWorker.register(new URL('sw.js',scope), {scope:scope.pathname,updateViaCache:'none'}).catch(()=>{if(!standalone())show('App installation is unavailable in this browser. You can still sign in securely using Chrome.');});
  }
})();
