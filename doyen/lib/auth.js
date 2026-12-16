import crypto from 'crypto';import {cookies} from 'next/headers';
export const token=()=>crypto.createHmac('sha256',process.env.ADMIN_SECRET).update(process.env.ADMIN_PASSWORD).digest('hex');
export const same=(a='',b='')=>a.length===b.length&&crypto.timingSafeEqual(Buffer.from(a),Buffer.from(b));
export const isAdmin=async()=>same((await cookies()).get('adm')?.value,token());
