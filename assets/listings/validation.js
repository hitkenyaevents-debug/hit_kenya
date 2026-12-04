(function(root,factory){const v=factory();if(typeof module==='object'&&module.exports)module.exports=v;else root.HKListingValidation=v})(globalThis,()=>{'use strict';
const limits={photo:10*1024*1024,video:200*1024*1024,duration:120,photos:30,videos:3,parallel:3,minWidth:1200,document:10*1024*1024};
const photoExt=/\.(jpe?g|png|webp|heic|heif)$/i,videoExt=/\.(mp4|mov|webm)$/i;
function mediaType(f){let n=f.name||'',t=(f.type||'').toLowerCase();if(photoExt.test(n)&&(!t||/^image\/(jpeg|png|webp|heic|heif)$/.test(t)))return 'photo';if(videoExt.test(n)&&(!t||/^video\/(mp4|quicktime|webm)$/.test(t)))return 'video';return null}
function mediaError(f,items=[],duration){const type=mediaType(f);if(!type)return 'Choose JPG, PNG, WebP, HEIC, MP4, MOV or WebM.';if(!Number.isFinite(f.size)||f.size<=0||f.size>limits[type])return `File exceeds the ${type==='photo'?10:200} MB limit or is empty.`;if(items.filter(i=>i.type===type).length>=limits[type==='photo'?'photos':'videos'])return `Maximum ${limits[type==='photo'?'photos':'videos']} ${type}s.`;if(type==='video'&&duration!==undefined&&(!Number.isFinite(duration)||duration>limits.duration||duration<=0))return 'Video must be 2 minutes or shorter.';return ''}
const e164=v=>/^\+[1-9]\d{7,14}$/.test(v||'');function phone(prefix,num){let n=String(num||'').replace(/[\s().-]/g,'');if(!n.startsWith('+'))n=prefix+n.replace(/^0/,'');return e164(n)?n:null}
const email=v=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v||'');const amount=v=>v!==''&&v!==null&&Number.isFinite(Number(v))&&Number(v)>=0;
function mediaComplete(items,min,readyOnly=false){const photos=items.filter(i=>i.type==='photo'&&(!readyOnly||i.status==='ready'));return photos.length>=min&&photos.some(i=>i.cover)}
function coordinates(lat,lng){return lat!==''&&lng!==''&&Number.isFinite(+lat)&&Number.isFinite(+lng)&&Math.abs(+lat)<=90&&Math.abs(+lng)<=180}
return {limits,mediaType,mediaError,e164,phone,email,amount,mediaComplete,coordinates};});
