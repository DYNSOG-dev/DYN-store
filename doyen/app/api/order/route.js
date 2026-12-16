import {sb} from '../../../lib/db';
export async function POST(req){
 const f=await req.formData(),file=f.get('receipt'),g=k=>String(f.get(k)||'').trim();
 const phone=g('phone').replace(/\D/g,'');
 if(!file||!file.size||!file.type?.startsWith('image/')||file.size>8e6)return Response.json({error:'Please upload a receipt image (max 8MB).'},{status:400});
 if(!g('name')||g('address').length<10||phone.length<9||!['S','M','L','XL'].includes(g('size')))return Response.json({error:'Please complete all details.'},{status:400});
 const d=sb(),path=`${Date.now()}-${crypto.randomUUID()}.${(file.type.split('/')[1]||'jpg').replace(/\W/g,'')}`;
 const up=await d.storage.from('receipts').upload(path,file,{contentType:file.type});
 if(up.error)return Response.json({error:'Upload failed, try again.'},{status:500});
 const {data,error}=await d.rpc('place_order',{p_id:g('pid'),p_size:g('size'),p_name:g('name'),p_addr:g('address'),p_phone:phone,p_receipt:path});
 if(error){await d.storage.from('receipts').remove([path]);return Response.json({error:error.message},{status:400})}
 return Response.json({id:data});}
