/* AWS S3/R2 reference multipart service. Server only; requires authenticated
 * session, rate limiter, transactional repository and processing queue adapters.
 * No credentials or bucket secrets belong in the GitHub Pages frontend. */
import { randomUUID } from 'node:crypto';
import { CreateMultipartUploadCommand, UploadPartCommand, CompleteMultipartUploadCommand, AbortMultipartUploadCommand, ListPartsCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
const MB=1024*1024,PART=8*MB;
const allowed={photo:['image/jpeg','image/png','image/webp','image/heic','image/heif'],video:['video/mp4','video/quicktime','video/webm'],document:['application/pdf','image/jpeg','image/png']};
const max={photo:10*MB,video:200*MB,document:10*MB};
export function createUploadService({s3,bucket,repo,queue}){
 if(!s3||!bucket||!repo||!queue)throw Error('Missing server adapters');
 const assert=(x,msg)=>{if(!x)throw Error(msg)};
 async function owned(actor,id){assert(actor?.id,'Authentication required');const u=await repo.findUploadForOwner(id,actor.id);assert(u&&u.status==='uploading'&&new Date(u.expiresAt)>new Date(),'Upload unavailable');return u}
 async function parts(u){let all=[],marker;do{const r=await s3.send(new ListPartsCommand({Bucket:bucket,Key:u.key,UploadId:u.storageId,PartNumberMarker:marker}));all.push(...(r.Parts||[]));marker=r.IsTruncated?r.NextPartNumberMarker:undefined}while(marker);return all}
 return {
 async start(actor,listingId,data){assert(actor?.id,'Authentication required');assert(await repo.canEditListing(actor.id,listingId),'Access denied');const kind=data.mediaType;assert(allowed[kind]?.includes(data.contentType)&&Number.isSafeInteger(data.size)&&data.size>0&&data.size<=max[kind],'Unsupported file or size');assert(Boolean(data.private)===(kind==='document'),'Invalid storage classification');if(data.resumeId){const u=await owned(actor,data.resumeId);assert(u.listingId===listingId&&u.size===data.size&&u.kind===kind&&u.contentType===data.contentType,'Resume does not match file');return {id:u.id,partSize:PART,parts:(await parts(u)).map(p=>({number:p.PartNumber,etag:p.ETag}))}}const id=randomUUID(),key=`quarantine/${listingId}/${id}`;await repo.reserveUpload({actorId:actor.id,listingId,vehicleId:data.vehicleId||null,kind,id,size:data.size});let storageId;try{const r=await s3.send(new CreateMultipartUploadCommand({Bucket:bucket,Key:key,ContentType:data.contentType}));storageId=r.UploadId;assert(storageId,'Multipart initiation failed');await repo.activateUpload({id,ownerId:actor.id,listingId,key,storageId,size:data.size,kind,contentType:data.contentType,private:kind==='document',partSize:PART,expiresAt:new Date(Date.now()+7*86400000)});return {id,partSize:PART,parts:[]}}catch(e){if(storageId)await s3.send(new AbortMultipartUploadCommand({Bucket:bucket,Key:key,UploadId:storageId})).catch(()=>{});await repo.releaseReservation(id);throw e}},
 async signPart(actor,id,number){const u=await owned(actor,id);assert(Number.isInteger(number)&&number>=1&&number<=Math.ceil(u.size/PART),'Invalid part number');const size=Math.min(PART,u.size-(number-1)*PART);return {url:await getSignedUrl(s3,new UploadPartCommand({Bucket:bucket,Key:u.key,UploadId:u.storageId,PartNumber:number,ContentLength:size}),{expiresIn:300}),headers:{}}},
 async checkpoint(actor,id){const u=await owned(actor,id);return {parts:(await parts(u)).map(p=>({number:p.PartNumber,etag:p.ETag}))}},
 async complete(actor,id){const u=await owned(actor,id),p=(await parts(u)).sort((a,b)=>a.PartNumber-b.PartNumber);assert(p.length===Math.ceil(u.size/PART)&&p.every((x,i)=>x.PartNumber===i+1&&x.Size===Math.min(PART,u.size-i*PART)),'Incomplete or oversized upload');await s3.send(new CompleteMultipartUploadCommand({Bucket:bucket,Key:u.key,UploadId:u.storageId,MultipartUpload:{Parts:p.map(x=>({ETag:x.ETag,PartNumber:x.PartNumber}))}}));await repo.markProcessing(id);await queue.enqueue({id,listingId:u.listingId,storageKey:u.key,kind:u.kind,private:u.private});return {uploadId:id,status:'processing'}},
 async abort(actor,id){const u=await owned(actor,id);await s3.send(new AbortMultipartUploadCommand({Bucket:bucket,Key:u.key,UploadId:u.storageId}));await repo.markAborted(id)}
 };
}
/* Processing worker contract: fetch quarantine object with a size cap, sniff
 * magic bytes, malware scan, decode, enforce 120s duration, strip all EXIF/GPS,
 * transcode images (WebP/AVIF variants; HEIC decode) and videos (H264/MP4 or HLS,
 * poster), moderate (automated + human queue), then atomically promote only
 * approved public derivatives. Private files never get public URLs. Fail closed.
 * Worker must be idempotent; queue retries and 7-day abandoned upload cleanup. */
