import {sb,pub} from '../../../lib/db';
import {isAdmin,token,same} from '../../../lib/auth';

const J=(o,s=200)=>Response.json(o,{status:s});

export async function GET(){
 if(!await isAdmin())return J({error:'auth'},401);
 const d=sb(),[p,o,q]=await Promise.all([
  d.from('products').select('*').order('created_at'),
  d.from('orders').select('*').order('created_at',{ascending:false}),
  d.from('settings').select('value').eq('key','qr').maybeSingle()
 ]);
 const orders=await Promise.all((o.data||[]).map(async x=>({...x,receiptUrl:(await d.storage.from('receipts').createSignedUrl(x.receipt,3600)).data?.signedUrl})));
 return J({products:(p.data||[]).map(x=>({...x,urls:x.images.map(pub)})),orders,qr:pub(q.data?.value)});
}

export async function POST(req){
 try{
  const ct=req.headers.get('content-type')||'',d=sb();
  if(ct.includes('json')){
   const b=await req.json();
   if(b.a==='login'){
    if(!same(b.password,process.env.ADMIN_PASSWORD))return J({error:'Wrong password'},401);
    const r=J({ok:1});
    r.headers.append('Set-Cookie',`adm=${token()}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=2592000`);
    return r;
   }
   if(!await isAdmin())return J({error:'auth'},401);
   let r;
   if(b.a==='save')r=await d.from('products').update(b.data).eq('id',b.id);
   if(b.a==='add')r=await d.from('products').insert({title:'New piece'});
   if(b.a==='delete')r=await d.from('products').delete().eq('id',b.id);
   if(b.a==='feature'){await d.from('products').update({featured:false}).neq('id',b.id);r=await d.from('products').update({featured:true}).eq('id',b.id);}
   if(b.a==='order')r=await d.from('orders').update({status:b.status}).eq('id',b.id);
   if(b.a==='cancel')r=await d.rpc('cancel_order',{o_id:b.id});
   return r?.error?J({error:r.error.message},400):J({ok:1});
  }
  if(!await isAdmin())return J({error:'auth'},401);
  const f=await req.formData(),file=f.get('file'),t=f.get('target');
  if(!file?.type?.startsWith('image/'))return J({error:'Image required'},400);
  const ext=file.type.split('/')[1].replace(/\W/g,'')||'jpg';
  const path=`${t==='qr'?'qr':'p'}/${Date.now()}.${ext}`;
  const bytes=new Uint8Array(await file.arrayBuffer());
  const url=`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public-assets/${path}`;
  const key=process.env.SUPABASE_SERVICE_ROLE_KEY;
  console.log('DIRECT_FETCH_START',{path,size:bytes.length,url});
  const res=await fetch(url,{
   method:'POST',
   headers:{
    apikey:key,
    Authorization:`Bearer ${key}`,
    'Content-Type':file.type,
    'x-upsert':'true'
   },
   body:bytes
  });
  console.log('AFTER_UPLOAD_STATUS',res.status);
  if(!res.ok){
   const txt=await res.text();
   console.error('STORAGE_ERR_BODY:',txt);
   return J({error:txt||`Upload failed (${res.status})`},500);
  }
  if(t==='qr'){
   await d.from('settings').upsert({key:'qr',value:path});
   console.log('AFTER_QR_SAVE');
  }else{
   const {data}=await d.from('products').select('images').eq('id',t).single();
   await d.from('products').update({images:[...(data?.images||[]),path]}).eq('id',t);
  }
  return J({ok:1});
 }catch(e){
  console.error('POST_ADMIN_ERR:',e?.message,e?.cause||e);
  return J({error:e?.cause?.message||e?.message||String(e)},500);
 }
}
