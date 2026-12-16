import {sb,pub} from '../lib/db';import Shop from './Shop';
export const dynamic='force-dynamic';
export default async function Home(){
 const d=sb(),{data:p}=await d.from('products').select('*').order('created_at'),{data:q}=await d.from('settings').select('value').eq('key','qr').maybeSingle();
 const products=(p||[]).map(x=>({...x,images:(x.images||[]).map(pub)}));
 return <Shop products={products} qr={pub(q?.value)}/>}
