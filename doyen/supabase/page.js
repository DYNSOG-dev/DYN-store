
'use client';import {useState,useEffect,useCallback} from 'react';
const SZ=['S','M','L','XL'],STS=['Available','Pre-Order','Unavailable'];
const post=async b=>{const r=await fetch('/api/admin',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)});const j=await r.json();if(!r.ok)alert(j.error);return r.ok};
export default function Admin(){
 const [d,setD]=useState(null),[pw,setPw]=useState(''),[auth,setAuth]=useState(true);
 const load=useCallback(async()=>{const r=await fetch('/api/admin');if(r.status===401)return setAuth(false);setAuth(true);setD(await r.json())},[]);
 useEffect(()=>{load()},[load]);
 const act=async b=>{if(await post(b))load()};
 const up=async(e,target)=>{const fd=new FormData();fd.append('file',e.target.files[0]);fd.append('target',target);const r=await fetch('/api/admin',{method:'POST',body:fd});if(!r.ok)alert((await r.json()).error);load()};
 if(!auth)return <div className="card"><h2>Admin</h2><label>Password</label><input type="password" value={pw} onChange={e=>setPw(e.target.value)}/><button onClick={async()=>{if(await post({a:'login',password:pw}))load()}}>Enter</button></div>;
 if(!d)return <p className="mu">Loading…</p>;
 const save=(p,el)=>{const c=el.closest('[data-p]'),data={stock:{}};
  c.querySelectorAll('[data-f]').forEach(i=>data[i.dataset.f]=i.dataset.f==='price'?+i.value:i.value);c.querySelectorAll('[data-s]').forEach(i=>data.stock[i.dataset.s]=Math.max(0,+i.value||0));act({a:'save',id:p.id,data})};
 const move=(p,k,s)=>{const im=[...p.images],j=k+s;if(j<0||j>=im.length)return;[im[k],im[j]]=[im[j],im[k]];act({a:'save',id:p.id,data:{images:im}})};
 const pend=d.orders.filter(o=>o.status==='Pending Verification').length;
 return <><h2 style={{margin:'18px 0'}}>Admin</h2>
 <div className="card"><h3>Payment QR</h3><div className="row" style={{margin:'8px 0'}}><div className="img thumb">{d.qr?<img src={d.qr} alt="QR"/>:'—'}</div><input type="file" accept="image/*" style={{flex:1}} onChange={e=>up(e,'qr')}/></div></div>
 <h3 style={{marginTop:20}}>Orders ({pend} pending)</h3>
 {d.orders.map(o=>{const msg=encodeURIComponent(`Hi ${o.name}, this is DOYEN. Sorry — we couldn't verify the payment receipt for your ${o.item} (${o.size}), so your order has been cancelled for now. Please resend a clear receipt or contact us. Thank you!`);
  return <div className="card" key={o.id}><div className="row" style={{justifyContent:'space-between'}}><b>{o.item} · {o.size}</b><span className={'tag '+(o.status==='Cancelled'?'bad':'ok')}>{o.status}</span></div>
  <p className="mu">{o.name} · {o.phone}<br/>{o.address}<br/>RM{o.price} · {new Date(o.created_at).toLocaleString()}{o.preorder?' · PRE-ORDER':''}</p>
  <a href={o.receiptUrl} target="_blank" rel="noreferrer"><img className="thumb" src={o.receiptUrl} alt="Receipt"/></a> <span className="mu">tap for full size</span>
  <div className="row" style={{marginTop:8}}>{o.status==='Pending Verification'&&<><button className="sm" onClick={()=>act({a:'order',id:o.id,status:'Approved / Shipped'})}>Approve / Shipped</button><button className="sm ghost" onClick={()=>confirm('Cancel and restore stock?')&&act({a:'cancel',id:o.id})}>Cancel (invalid)</button></>}
  {o.status==='Cancelled'&&<a className="tag ok" href={`https://wa.me/${o.phone}?text=${msg}`} target="_blank" rel="noreferrer">Notify on WhatsApp</a>}</div></div>})}
 <h3 style={{marginTop:20}}>Products</h3>
 {d.products.map(p=><div className="card" data-p key={p.id+JSON.stringify(p)}>
  <label>Title</label><input data-f="title" defaultValue={p.title}/><label>Fit notes</label><input data-f="fit" defaultValue={p.fit}/><label>Description</label><textarea data-f="descr" rows={2} defaultValue={p.descr}/>
  <div className="row"><div style={{flex:1}}><label>Price (RM)</label><input data-f="price" type="number" defaultValue={p.price}/></div><div style={{flex:1}}><label>Status</label><select data-f="status" defaultValue={p.status}>{STS.map(s=><option key={s}>{s}</option>)}</select></div></div>
  <div className="row">{SZ.map(s=><label key={s}>{s} <input data-s={s} type="number" min="0" style={{width:60}} defaultValue={p.stock[s]||0}/></label>)}</div>
  <div className="row" style={{margin:'8px 0'}}>{p.urls.map((u,k)=><div key={k}><img className="thumb" src={u} alt=""/><div className="row mu"><span onClick={()=>move(p,k,-1)}>←</span><span onClick={()=>move(p,k,1)}>→</span><span onClick={()=>act({a:'save',id:p.id,data:{images:p.images.filter((_,i)=>i!==k)}})}>✕</span></div></div>)}</div>
  <label>Add image</label><input type="file" accept="image/*" onChange={e=>up(e,p.id)}/>
  <div className="row"><button className="sm" onClick={e=>save(p,e.target)}>Save</button><button className="sm ghost" onClick={()=>act({a:'feature',id:p.id})}>{p.featured?'★ Main drop':'Make main drop'}</button><button className="sm ghost" onClick={()=>confirm('Delete?')&&act({a:'delete',id:p.id})}>Delete</button></div></div>)}
 <button className="ghost" onClick={()=>act({a:'add'})}>+ Add product</button></>}
import {sb,pub} from '../lib/db';import Shop from './Shop';
export const dynamic='force-dynamic';
export default async function Home(){
 const d=sb(),{data:p}=await d.from('products').select('*').order('created_at'),{data:q}=await d.from('settings').select('value').eq('key','qr').maybeSingle();
 const products=(p||[]).map(x=>({...x,images:(x.images||[]).map(pub)}));
 return <Shop products={products} qr={pub(q?.value)}/>}
