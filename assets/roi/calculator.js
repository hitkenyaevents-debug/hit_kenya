/* Shared HIT KENYA estimator. Reference assumptions, not a billing engine. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.HitROI=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
// Reference amounts implied by the supplied KES sample at 130.1 KES/USD.
const TIERS=Object.freeze([
 {id:'beginner',name:'Beginner',range:'0–999',from:0,payout:5},
 {id:'nano',name:'Nano',range:'1K–10K',from:1000,payout:35},
 {id:'micro',name:'Micro',range:'10K–50K',from:10000,payout:100},
 {id:'mid',name:'Mid-tier',range:'50K–500K',from:50000,payout:200},
 {id:'macro',name:'Macro',range:'500K–1M',from:500000,payout:400},
 {id:'top',name:'Top-tier',range:'1M+',from:1000000,payout:700}
]);
const CONFIG=Object.freeze({sampleFx:130.1,escrowUplift:0.10,creationFeeUsd:50,referenceFeeRate:0.25,comfort:1.25,strong:1.5,monthlyMaxSaving:0.5});
const DEFAULTS=Object.freeze({tier:'micro',creators:5,videos:1,views:5000,cpm:15,budget:null,host:'none',includeFee:true,fx:130.1});
function calculate(input={}){
 const v={...DEFAULTS,...input};const tier=TIERS.find(t=>t.id===v.tier);if(!tier)throw Error('Select a tier.');
 for(const k of ['creators','videos','views','cpm','fx']){const n=v[k];if(typeof n!=='number'||!Number.isFinite(n)||n<(k==='creators'||k==='videos'?1:0)||((k==='creators'||k==='videos')&&!Number.isSafeInteger(n))||(k==='fx'&&n<=0))throw Error('Invalid '+k+'.');}
 if(v.budget!==null&&(typeof v.budget!=='number'||!Number.isFinite(v.budget)||v.budget<0))throw Error('Invalid planned budget.');
 if(!['none','monthly','enterprise'].includes(v.host))throw Error('Select a valid host scenario.');
 const reach=v.creators*v.videos*v.views, minimum=v.creators*tier.payout*(1+CONFIG.escrowUplift)*v.fx;
 const escrow=Math.max(minimum,(v.budget??0)*v.fx);
 // Illustrative only: apply maximum host discount to creation fee, not to creator escrow.
 const discount=v.host==='monthly'?CONFIG.monthlyMaxSaving:v.host==='enterprise'?1:0;
 const fee=v.includeFee?CONFIG.creationFeeUsd*v.fx*(1-discount):0;
 const total=escrow+fee,current=reach/1000*v.cpm*v.fx,savings=current-total;
 if(![reach,minimum,escrow,fee,total,current,savings].every(Number.isFinite))throw Error('Values are too large.');
 return {tier,reach,minimum,comfort:minimum*CONFIG.comfort,strong:minimum*CONFIG.strong,escrow,fee,total,current,savings,roi:total?savings/total*100:null,impliedCpm:reach?total/(reach/1000):null,payout:tier.payout*v.fx,referenceFee:tier.payout*v.fx*CONFIG.referenceFeeRate,discount};
}
function money(n){return n===null?'—':(n<0?'-':'')+'KSh'+Math.abs(n).toLocaleString('en-KE',{minimumFractionDigits:2,maximumFractionDigits:2});}
return {TIERS,CONFIG,DEFAULTS,calculate,money};
});
