/* Pure validation helpers, usable in Node and the browser. Server must revalidate. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.HitAuthValidation=api})(globalThis,function(){'use strict';
const countries={ke:{name:'Kenya',prefix:'+254',currency:'KES',length:9},ug:{name:'Uganda',prefix:'+256',currency:'UGX',length:9},rw:{name:'Rwanda',prefix:'+250',currency:'RWF',length:9}};
const email=v=>typeof v==='string'&&v.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
const password=v=>typeof v==='string'&&v.length>=8&&v.length<=128&&/\p{L}/u.test(v)&&/\d/.test(v);
const strength=v=>[v.length>=8,/\p{L}/u.test(v)&&/\d/.test(v),v.length>=12,/[^\p{L}\d\s]/u.test(v)].filter(Boolean).length;
function phone(v,c){if(!countries[c]||typeof v!=='string'||!/^[+\d\s().-]+$/.test(v))return null;let p=v.replace(/[\s().-]/g,'');if(!p.startsWith('+')){p=p.replace(/^0/,'');p=countries[c].prefix+p}if(!/^\+[1-9]\d{7,14}$/.test(p))return null;const country=countries[c];if(!p.startsWith(country.prefix)||p.length!==country.prefix.length+country.length||p[country.prefix.length]==='0')return null;return p}
// Only allow a relative or absolute same-origin URL inside the deployed site root.
function safeNext(value,base){if(!value||typeof value!=='string'||/[\x00-\x20\\]/.test(value)||value.startsWith('//'))return null;try{const root=new URL(base),u=new URL(value,root);if(u.origin!==root.origin||u.username||u.password||!u.pathname.startsWith(root.pathname)||/\/(?:login|signup|forgot-password|reset-password|verify-email)(?:\/|$)/i.test(u.pathname)||/%(?:2f|5c|00)/i.test(u.pathname))return null;return u.href}catch{return null}}
return {countries,email,password,strength,phone,safeNext};});
