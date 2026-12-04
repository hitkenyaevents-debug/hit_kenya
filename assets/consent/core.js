(function(root,factory){const c=factory();if(typeof module==='object'&&module.exports)module.exports=c;else root.HKConsentCore=c})(typeof window!=='undefined'?window:globalThis,()=>{
 const keys=['preferences','analytics','marketing']; const choices=(on=false)=>Object.fromEntries(keys.map(k=>[k,on]));
 function valid(r,version,days,now=Date.now()){return !!r&&r.version===version&&Number.isFinite(r.timestamp)&&r.timestamp<=now&&now-r.timestamp<days*86400000&&keys.every(k=>typeof r.choices?.[k]==='boolean')&&typeof r.id==='string'&&/^[a-f0-9-]{20,64}$/i.test(r.id)}
 function allowed(r,key){return key==='necessary'||(keys.includes(key)&&r?.choices?.[key]===true)}
 function record(version,id,c,now=Date.now()){return {version,id,timestamp:now,choices:Object.fromEntries(keys.map(k=>[k,c[k]===true]))}}
 return {keys,choices,valid,allowed,record};
});
