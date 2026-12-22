const PRICES={'visiting-card':199,'poster-pack':299,invite:149,'card-poster-invite-combo':599,resume:299,planner:999,'business-kit':1499,'pet-planner':799,bundle:1999,shaadi:299,career:299,'ai-prompts':199,website:19999,'test-10':10};
const ALLOWED=new Set(['https://shop.mohnish.xyz','https://www.mohnish.xyz','https://mohnish.xyz']);
function cors(req,res){const o=req.headers.origin||'';if(ALLOWED.has(o)){res.setHeader('Access-Control-Allow-Origin',o);res.setHeader('Vary','Origin');}res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS');res.setHeader('Access-Control-Allow-Headers','Content-Type');}
module.exports=async function handler(req,res){
cors(req,res);
if(req.method==='OPTIONS')return res.status(204).end();
if(req.method!=='POST')return res.status(405).json({error:'Method not allowed'});
const keyId=process.env.RAZORPAY_KEY_ID;
const keySecret=process.env.RAZORPAY_KEY_SECRET;
if(!keyId||!keySecret)return res.status(503).json({error:'Razorpay server keys are not configured yet.'});
let body={};
try{body=typeof req.body==='string'?JSON.parse(req.body||'{}'):(req.body||{});}catch(e){return res.status(400).json({error:'Invalid request.'});}
const items=Array.isArray(body.items)?body.items:[];
if(!items.length||items.length>50)return res.status(400).json({error:'Cart is empty.'});
let total=0;const summary=[];
for(const item of items){const price=item?PRICES[item.id]:null;const qty=Number(item&&item.qty);if(!price||!Number.isInteger(qty)||qty<1||qty>99)return res.status(400).json({error:'Invalid cart item.'});total+=price*qty;summary.push(item.id+' x'+qty);}
const customer=body.customer||{};
const auth=Buffer.from(keyId+':'+keySecret).toString('base64');
const response=await fetch('https://api.razorpay.com/v1/orders',{method:'POST',headers:{Authorization:'Basic '+auth,'Content-Type':'application/json'},body:JSON.stringify({amount:total*100,currency:'INR',receipt:'shop_'+Date.now(),notes:{items:summary.join(', ').slice(0,250),name:String(customer.name||'').slice(0,100),whatsapp:String(customer.whatsapp||'').slice(0,30),email:String(customer.email||'').slice(0,100)}})});
const order=await response.json().catch(()=>({}));
if(!response.ok||!order.id)return res.status(502).json({error:(order.error&&order.error.description)||'Razorpay could not create the order.'});
return res.status(200).json({keyId:keyId,orderId:order.id,amount:order.amount,currency:order.currency,total:total});
};
