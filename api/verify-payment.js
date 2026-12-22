const crypto=require('crypto');
const ALLOWED=new Set(['https://shop.mohnish.xyz','https://www.mohnish.xyz','https://mohnish.xyz']);
module.exports=function handler(req,res){
const origin=req.headers.origin||'';
if(ALLOWED.has(origin)){res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Vary','Origin');}
res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS');
res.setHeader('Access-Control-Allow-Headers','Content-Type');
if(req.method==='OPTIONS')return res.status(204).end();
if(req.method!=='POST')return res.status(405).json({verified:false,error:'Method not allowed'});
const secret=process.env.RAZORPAY_KEY_SECRET;
if(!secret)return res.status(503).json({verified:false,error:'Razorpay server keys are not configured yet.'});
let body={};
try{body=typeof req.body==='string'?JSON.parse(req.body||'{}'):(req.body||{});}catch(e){return res.status(400).json({verified:false,error:'Invalid request.'});}
const orderId=String(body.razorpay_order_id||'');
const paymentId=String(body.razorpay_payment_id||'');
const signature=String(body.razorpay_signature||'');
if(!orderId||!paymentId||!signature)return res.status(400).json({verified:false,error:'Missing payment details.'});
const expected=crypto.createHmac('sha256',secret).update(orderId+'|'+paymentId).digest('hex');
const a=Buffer.from(expected);
const b=Buffer.from(signature);
const verified=a.length===b.length&&crypto.timingSafeEqual(a,b);
return res.status(verified?200:400).json({verified:verified,paymentId:paymentId,orderId:orderId});
};
