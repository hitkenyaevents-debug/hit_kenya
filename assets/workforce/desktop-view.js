/* Responsive presentation only. Never modify credentials, sessions or record data. */
(()=>{
 'use strict';
 const viewport=document.querySelector('meta[name="viewport"]');
 if(viewport)viewport.setAttribute('content','width=device-width, initial-scale=1');
 document.documentElement.classList.remove('hk-desktop-touch');
 const view=document.getElementById('view');
 if(!view)return;
 function enhanceTables(){
  view.querySelectorAll('.table-wrap').forEach(w=>{
   if(w.dataset.hkResponsive)return;
   w.dataset.hkResponsive='true';w.tabIndex=0;w.setAttribute('role','region');w.setAttribute('aria-label','Records table, scroll horizontally for more columns');
   const hint=document.createElement('p');hint.className='hk-table-hint';hint.textContent='Swipe left or right to view every table column →';w.before(hint);
  });
 }
 new MutationObserver(enhanceTables).observe(view,{childList:true,subtree:true});enhanceTables();
})();
