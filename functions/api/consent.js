// Cloudflare Pages Function. Deploy only with D1 CONSENT_DB and CONSENT_LIMITER bindings.
// No raw IP is written to the database; edge rate limiter receives a transient key.
export async function onRequestPost({request,env}) {
 const json=(o,status=200)=>new Response(JSON.stringify(o),{status,headers:{'content-type':'application/json','cache-control':'no-store'}});
 if(!env.CONSENT_DB||!env.CONSENT_LIMITER)return json({ok:false},503);
 if(request.headers.get('origin')!==new URL(request.url).origin||!request.headers.get('content-type')?.startsWith('application/json'))return json({ok:false},403);
 const ip=request.headers.get('CF-Connecting-IP')||'unknown';const limited=await env.CONSENT_LIMITER.limit({key:ip});if(!limited.success)return json({ok:false},429);
 const raw=await request.text();if(raw.length>2048)return json({ok:false},413);let r;try{r=JSON.parse(raw)}catch{return json({ok:false},400)};
 const keys=['preferences','analytics','marketing'];if(r?.version!==2||typeof r.id!=='string'||!/^[a-f0-9-]{20,64}$/i.test(r.id)||!Number.isFinite(r.timestamp)||Math.abs(Date.now()-r.timestamp)>86400000||!keys.every(k=>typeof r.choices?.[k]==='boolean'))return json({ok:false},400);
 await env.CONSENT_DB.prepare('INSERT OR IGNORE INTO consent_records (consent_id,policy_version,client_timestamp,received_at,preferences,analytics,marketing) VALUES (?,?,?,?,?,?,?)').bind(r.id,r.version,r.timestamp,Date.now(),+r.choices.preferences,+r.choices.analytics,+r.choices.marketing).run();return json({ok:true});
}
