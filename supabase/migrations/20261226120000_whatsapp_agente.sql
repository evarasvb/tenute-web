-- Agente de WhatsApp de Tenute. Solo agrega dos tablas nuevas; no toca productos ni pedidos.
-- Sin acceso público: solo las usa el servidor (service_role).
-- Solo guardan conversaciones que partieron con "Hola Tenute".

create table if not exists public.whatsapp_conversaciones (
  telefono text primary key,
  activa_hasta timestamptz not null,
  -- Última vez que Enrique escribió desde su teléfono: el agente se retira.
  enrique_escribio timestamptz,
  items jsonb not null default '[]'::jsonb,
  enviado boolean not null default false
);

create table if not exists public.whatsapp_mensajes (
  id bigint generated always as identity primary key,
  -- Identificador de WhatsApp: evita responder dos veces si el aviso se repite.
  wamid text unique,
  telefono text not null references public.whatsapp_conversaciones(telefono) on delete cascade,
  rol text not null check (rol in ('user', 'assistant')),
  texto text not null,
  creado_en timestamptz not null default now()
);

create index if not exists whatsapp_mensajes_telefono_idx on public.whatsapp_mensajes (telefono, id desc);

alter table public.whatsapp_conversaciones enable row level security;
alter table public.whatsapp_mensajes enable row level security;
revoke all on public.whatsapp_conversaciones, public.whatsapp_mensajes from anon, authenticated;
grant all on public.whatsapp_conversaciones, public.whatsapp_mensajes to service_role;
