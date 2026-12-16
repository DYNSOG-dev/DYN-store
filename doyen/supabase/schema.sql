
create table products(id uuid primary key default gen_random_uuid(),title text not null,fit text default '',descr text default '',
 price int not null default 59,status text not null default 'Available',featured boolean default false,
 stock jsonb not null default '{"S":0,"M":0,"L":0,"XL":0}',images text[] default '{}',created_at timestamptz default now());
create table orders(id uuid primary key default gen_random_uuid(),product_id uuid references products on delete set null,item text,size text,price int,
 name text,address text,phone text,receipt text,preorder boolean default false,status text default 'Pending Verification',created_at timestamptz default now());
create table settings(key text primary key,value text);
alter table products enable row level security; alter table orders enable row level security; alter table settings enable row level security;
create policy "public read products" on products for select using(true);
create policy "public read settings" on settings for select using(true);
-- orders: no policies = only the server (service role) can touch them.
insert into storage.buckets(id,name,public) values('public-assets','public-assets',true),('receipts','receipts',false) on conflict do nothing;

create function place_order(p_id uuid,p_size text,p_name text,p_addr text,p_phone text,p_receipt text) returns uuid
language plpgsql security definer as $$
declare p products; oid uuid; n int;
begin
 select * into p from products where id=p_id for update;
 if not found or p.status='Unavailable' then raise exception 'Item unavailable'; end if;
 n:=coalesce((p.stock->>p_size)::int,0);
 if p.status<>'Pre-Order' and n<1 then raise exception 'That size just sold out'; end if;
 update products set stock=jsonb_set(stock,array[p_size],to_jsonb(greatest(0,n-1))) where id=p_id;
 insert into orders(product_id,item,size,price,name,address,phone,receipt,preorder)
  values(p_id,p.title,p_size,p.price,p_name,p_addr,p_phone,p_receipt,p.status='Pre-Order') returning id into oid;
 return oid;
end $$;
create function cancel_order(o_id uuid) returns void language plpgsql security definer as $$
declare o orders;
begin
 select * into o from orders where id=o_id for update;
 if not found or o.status='Cancelled' then return; end if;
 update products set stock=jsonb_set(stock,array[o.size],to_jsonb(coalesce((stock->>o.size)::int,0)+1)) where id=o.product_id;
 update orders set status='Cancelled' where id=o_id;
end $$;
revoke execute on function place_order,cancel_order from public,anon,authenticated;

-- seed: 1 featured + 2 archive (add images later in /admin)
insert into products(title,fit,descr,price,status,featured,stock) values
('Doyen Heavy Tee 01','Heavyweight 280gsm · boxy cut · drop shoulder','Raw ink graphic, washed black. Main drop.',59,'Available',true,'{"S":3,"M":5,"L":5,"XL":2}'),
('Sketchbook Longsleeve','Relaxed fit · 240gsm','Archive piece with hand-drawn back print.',69,'Pre-Order',false,'{"S":0,"M":0,"L":0,"XL":0}'),
('Underground Crewneck','Boxy · 400gsm fleece','Past batch. Remaining stock only.',89,'Available',false,'{"S":1,"M":2,"L":0,"XL":1}');
