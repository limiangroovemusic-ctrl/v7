# Pedidos persistentes (Supabase) + estado público

Esta versión usa **Supabase** para:
- Guardar pedidos en DB (persistentes)
- Login de admin (Supabase Auth)
- Panel admin que lista pedidos
- Página pública para consultar **estado** por código + email (`/order.html`)

## 1) Crear proyecto en Supabase
- Crea un proyecto en Supabase
- Ve a **Settings → API**
  - Copia: **Project URL**
  - Copia: **anon public key**
- Edita `supabase-config.js` y pega ambos valores.
- `ADMIN_EMAIL`: `r2b2_xinzo@hotmail.com`

## 2) Crear tabla `orders`
En Supabase → SQL Editor, ejecuta:

```sql
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  tracking_code text not null unique,
  item text not null,
  qty int not null default 1,
  size text,
  name text not null,
  email text not null,
  phone text,
  note text,
  status text not null default 'NEW'
);

alter table public.orders enable row level security;
```

## 3) Políticas RLS
### 3.1) Permitir inserts públicos (preorders)
```sql
create policy "orders_insert_anyone"
on public.orders
for insert
to anon, authenticated
with check (true);
```

### 3.2) SOLO admin puede listar pedidos (recomendado por UID)
1) Crea el usuario admin en **Authentication → Users** (Add user)
   - Email: `r2b2_xinzo@hotmail.com`
   - Password: el que quieras
2) Copia su UUID (UID)
3) Crea policy:

```sql
create policy "orders_select_admin_only"
on public.orders
for select
to authenticated
using ( auth.uid() = 'PON_AQUI_EL_UUID_DEL_ADMIN' );
```

## 4) RPC pública para consultar estado (código + email)
Como RLS no puede filtrar por parámetros de request para usuarios anónimos, usamos una función `security definer`.

```sql
create or replace function public.get_order_status(p_code text, p_email text)
returns table (
  created_at timestamptz,
  tracking_code text,
  item text,
  qty int,
  size text,
  status text
)
language sql
security definer
stable
as $$
  select o.created_at, o.tracking_code, o.item, o.qty, o.size, o.status
  from public.orders o
  where o.tracking_code = upper(p_code)
    and lower(o.email) = lower(p_email)
  limit 1;
$$;

grant execute on function public.get_order_status(text, text) to anon, authenticated;
```

✅ Con esto, cualquiera puede consultar **solo su pedido** si conoce código + email.

## 5) Probar
- Web: `/store.html` envía preorder → queda en DB → muestra código
- Estado: `/order.html` → introduce código + email → muestra status
- Admin: `/admin.html` login con email/password → lista pedidos

## Anti-spam / hardening (opcional)
- Añadir CAPTCHA en `/store.html`
- Rate limiting vía Vercel Functions o Cloudflare