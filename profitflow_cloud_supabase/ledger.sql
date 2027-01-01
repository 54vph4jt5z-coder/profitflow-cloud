alter table public.orders
 add column if not exists pp_product_id uuid,
 add column if not exists pp_unit_cost numeric(14,2),
 add column if not exists pp_refund numeric(14,2),
 add column if not exists pp_returned integer,
 add column if not exists pp_revision integer;
alter table public.products add column if not exists pp_category text;
alter table public.costs add column if not exists pp_stock_purchase boolean;

create or replace function public.pp_record_sale(b uuid, payload jsonb, operation text)
returns uuid language plpgsql security invoker set search_path='' as $$
declare
 oldrow public.orders;
 item public.products;
 oid uuid:=(payload->>'id')::uuid;
 pid uuid:=(payload->>'pp_product_id')::uuid;
 qty int:=(payload->>'quantity')::int;
 ret int:=coalesce((payload->>'pp_returned')::int,0);
 refund numeric(14,2):=coalesce((payload->>'pp_refund')::numeric,0);
 price numeric(14,2):=(payload->>'sale_price')::numeric;
 cost numeric(14,2):=(payload->>'pp_unit_cost')::numeric;
 fee numeric(14,2):=coalesce((payload->>'fees')::numeric,0);
 ship numeric(14,2):=coalesce((payload->>'shipping')::numeric,0);
 delta int; title text;
begin
 if operation is null or operation not in ('add','edit','delete') or not exists(
  select 1 from public.business_members where business_id=b and user_id=auth.uid()
  and (role in ('owner','admin') or (role='staff' and operation<>'delete'))
 ) then raise exception 'Access denied'; end if;
 if operation<>'add' then
  select * into strict oldrow from public.orders where id=oid and business_id=b for update;
  if coalesce(oldrow.pp_revision,0) is distinct from coalesce((payload->>'pp_revision')::int,0) then raise exception 'Sale changed. Refresh before editing.'; end if;
  if operation='delete' then pid:=null;
  elsif oldrow.pp_product_id is null then
   if pid is not null or qty is distinct from oldrow.quantity or ret<>0 then raise exception 'Legacy sale has no stock link'; end if;
   title:=oldrow.product;
  elsif pid is null then raise exception 'Select a product'; end if;
 elsif pid is null then raise exception 'Select a product'; end if;
 if operation<>'delete' and (qty is null or qty<1 or ret<0 or ret>qty or price is null or price<0 or refund<0 or refund>price or ship<0 or fee<0 or cost<0 or (pid is not null and cost is null)) then raise exception 'Invalid amounts or quantities'; end if;
 for item in select * from public.products where business_id=b and id in (oldrow.pp_product_id,pid) order by id for update loop
  delta:=0;
  if item.id=oldrow.pp_product_id then delta:=oldrow.quantity-coalesce(oldrow.pp_returned,0); end if;
  if item.id=pid then
   title:=case when oldrow.pp_product_id=pid then oldrow.product else item.name end;
   delta:=delta-qty+ret;
  end if;
  if delta<>0 then
   if coalesce(item.stock,0)+delta<0 then raise exception 'Not enough stock. Refresh and check quantity.'; end if;
   update public.products set stock=coalesce(stock,0)+delta where id=item.id and business_id=b;
   if not found then raise exception 'Stock update denied'; end if;
   insert into public.stock_movements(business_id,user_id,product_id,product_name,change_amount,new_stock,reason)
    values(b,auth.uid(),item.id,item.name,delta,coalesce(item.stock,0)+delta,'Sale '||operation);
  end if;
 end loop;
 if oldrow.pp_product_id is not null and not exists(select 1 from public.products where business_id=b and id=oldrow.pp_product_id) then raise exception 'Original product missing. Review inventory.'; end if;
 if pid is not null and title is null then raise exception 'Product unavailable'; end if;
 if operation='delete' then
  delete from public.orders where id=oid and business_id=b;
 elsif operation='add' then
  insert into public.orders(id,business_id,user_id,order_date,product,platform,quantity,sale_price,fees,shipping,customer_name,customer_email,pp_product_id,pp_unit_cost,pp_refund,pp_returned,pp_revision)
   values(oid,b,auth.uid(),(payload->>'order_date')::date,title,payload->>'platform',qty,price,fee,ship,payload->>'customer_name',payload->>'customer_email',pid,cost,refund,ret,1);
 else
  update public.orders set order_date=(payload->>'order_date')::date,product=title,platform=payload->>'platform',quantity=qty,sale_price=price,fees=fee,shipping=ship,customer_name=payload->>'customer_name',customer_email=payload->>'customer_email',pp_product_id=pid,pp_unit_cost=cost,pp_refund=refund,pp_returned=ret,pp_revision=coalesce(pp_revision,0)+1 where id=oid and business_id=b;
 end if;
 if not found then raise exception 'Sale change denied'; end if;
 return oid;
end $$;
revoke execute on function public.pp_record_sale(uuid,jsonb,text) from public,anon;
grant execute on function public.pp_record_sale(uuid,jsonb,text) to authenticated;

create or replace function public.pp_inventory_batch(b uuid, changes jsonb)
returns int language plpgsql security invoker set search_path='' as $$
declare rec jsonb; item public.products; n int:=0; amount int;
begin
 if not exists(select 1 from public.business_members where business_id=b and user_id=auth.uid() and role in ('owner','admin','staff')) then raise exception 'Access denied'; end if;
 for rec in select value from jsonb_array_elements(changes) order by value->>'id' loop
  select * into strict item from public.products where business_id=b and id=(rec->>'id')::uuid for update;
  if coalesce(item.stock,0) is distinct from (rec->>'stock')::int then raise exception 'Stock changed. Refresh and retry.'; end if;
  amount:=coalesce((rec->>'delta')::int,0);
  if coalesce(item.stock,0)+amount<0 or (rec->>'price')::numeric<0 then raise exception 'Invalid stock or price'; end if;
  update public.products set stock=coalesce(stock,0)+amount,pp_category=coalesce(rec->>'category',pp_category),sell_price=coalesce((rec->>'price')::numeric,sell_price) where id=item.id and business_id=b;
  if not found then raise exception 'Update denied'; end if;
  if amount<>0 then
   insert into public.stock_movements(business_id,user_id,product_id,product_name,change_amount,new_stock,reason) values(b,auth.uid(),item.id,item.name,amount,coalesce(item.stock,0)+amount,'Stock adjustment');
  end if;
  n:=n+1;
 end loop;
 return n;
end $$;
revoke execute on function public.pp_inventory_batch(uuid,jsonb) from public,anon;
grant execute on function public.pp_inventory_batch(uuid,jsonb) to authenticated;
