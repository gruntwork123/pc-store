create index if not exists orders_customer_email_created_at_idx
  on public.orders (lower(customer_email), created_at desc);

create or replace function public.create_guest_order(
  p_customer_name text,
  p_customer_email text,
  p_customer_phone text,
  p_shipping_address text,
  p_items jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_item record;
  v_product_name text;
  v_product_price numeric;
  v_product_stock integer;
  v_item_count integer := 0;
  v_subtotal numeric(12, 2) := 0;
  v_shipping_fee numeric(12, 2) := 0;
  v_total numeric(12, 2) := 0;
  v_exchange_rate numeric(12, 2) := 4100;
  v_free_shipping_threshold numeric(12, 2) := 100;
  v_delivery_fee numeric(12, 2) := 0;
  v_total_khr numeric(14, 0);
  v_items_summary text := '';
  v_order_number text;
  v_recent_orders integer;
begin
  if char_length(trim(coalesce(p_customer_name, ''))) not between 2 and 120
    or char_length(trim(coalesce(p_customer_phone, ''))) not between 5 and 40
    or char_length(trim(coalesce(p_shipping_address, ''))) not between 5 and 500
    or char_length(trim(coalesce(p_customer_email, ''))) > 254
    or trim(coalesce(p_customer_email, '')) !~*
      '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
  then
    raise exception using
      errcode = '22023',
      message = 'Please provide valid contact and delivery details.';
  end if;

  if p_items is null or jsonb_typeof(p_items) is distinct from 'array' then
    raise exception using
      errcode = '22023',
      message = 'The cart is empty or invalid.';
  end if;

  if jsonb_array_length(p_items) not between 1 and 30 then
    raise exception using
      errcode = '22023',
      message = 'The cart contains an invalid number of items.';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_items) as item(value)
    where jsonb_typeof(item.value) is distinct from 'object'
      or jsonb_typeof(item.value -> 'id') is distinct from 'string'
      or char_length(coalesce(item.value ->> 'id', '')) not between 1 and 100
      or jsonb_typeof(item.value -> 'quantity') is distinct from 'number'
      or coalesce(item.value ->> 'quantity', '') !~ '^[1-9][0-9]?$'
  ) then
    raise exception using
      errcode = '22023',
      message = 'The cart contains an invalid item or quantity.';
  end if;

  if exists (
    select item.value ->> 'id'
    from jsonb_array_elements(p_items) as item(value)
    group by item.value ->> 'id'
    having count(*) > 1
  ) then
    raise exception using
      errcode = '22023',
      message = 'The cart contains a duplicate item.';
  end if;

  select count(*)
  into v_recent_orders
  from public.orders as order_row
  where lower(order_row.customer_email) = lower(trim(p_customer_email))
    and order_row.created_at >= now() - interval '15 minutes';

  if v_recent_orders >= 3 then
    raise exception using
      errcode = 'P0001',
      message = 'Too many checkout requests for this email. Please wait a few minutes.';
  end if;

  for v_item in
    select
      item.value ->> 'id' as product_id,
      (item.value ->> 'quantity')::integer as quantity
    from jsonb_array_elements(p_items) as item(value)
    order by item.value ->> 'id'
  loop
    select product.name, product.price, product.stock
    into v_product_name, v_product_price, v_product_stock
    from public.products as product
    join public.categories as category
      on category.id = product.category
      and category.is_active
    where product.id = v_item.product_id
      and product.is_active
    for update of product;

    if not found then
      raise exception using
        errcode = 'P0001',
        message = 'A cart item is no longer available.';
    end if;

    if v_product_stock < v_item.quantity then
      raise exception using
        errcode = 'P0001',
        message = 'A cart item has insufficient stock.';
    end if;

    v_item_count := v_item_count + 1;
    v_subtotal := v_subtotal + (v_product_price * v_item.quantity);
    v_items_summary := concat_ws(
      '; ',
      nullif(v_items_summary, ''),
      format('%s x %s', v_item.quantity, v_product_name)
    );
  end loop;

  if v_item_count <> jsonb_array_length(p_items) then
    raise exception using
      errcode = 'P0001',
      message = 'One or more cart items could not be validated.';
  end if;

  select
    settings.exchange_rate_khr,
    settings.free_shipping_threshold_usd,
    settings.delivery_fee_usd
  into
    v_exchange_rate,
    v_free_shipping_threshold,
    v_delivery_fee
  from public.store_settings as settings
  where settings.id = 'default';

  v_shipping_fee := case
    when v_free_shipping_threshold = 0
      or v_subtotal >= v_free_shipping_threshold then 0
    else v_delivery_fee
  end;
  v_total := v_subtotal + v_shipping_fee;
  v_total_khr := round(v_total * v_exchange_rate, 0);
  v_order_number := 'CPB-'
    || to_char(clock_timestamp(), 'YYMMDDHH24MISS')
    || '-'
    || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  insert into public.orders (
    order_number,
    customer_name,
    customer_email,
    customer_phone,
    shipping_address,
    items_summary,
    status,
    currency,
    subtotal,
    shipping_fee,
    total,
    notes
  )
  values (
    v_order_number,
    trim(p_customer_name),
    lower(trim(p_customer_email)),
    trim(p_customer_phone),
    trim(p_shipping_address),
    v_items_summary,
    'pending',
    'USD',
    v_subtotal,
    v_shipping_fee,
    v_total,
    'Guest order request. Stock and KHQR payment require manual confirmation.'
  );

  return jsonb_build_object(
    'order_number', v_order_number,
    'total_usd', v_total,
    'total_khr', v_total_khr,
    'exchange_rate_khr', v_exchange_rate
  );
end;
$$;

revoke all on function public.create_guest_order(text, text, text, text, jsonb)
  from public, anon, authenticated;
grant execute on function public.create_guest_order(text, text, text, text, jsonb)
  to anon, authenticated;
