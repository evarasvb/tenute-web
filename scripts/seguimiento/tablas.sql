-- Seguimiento de la compra en tenute.cl. BORRADOR: aplicar en FirmaVB-PROD solo con el sí del dueño.
create table public.tenute_eventos (
  id bigint generated always as identity primary key,
  creado_en timestamptz not null default now(),
  visitante uuid not null,
  evento text not null,
  origen text,
  pagina text,
  producto text,
  cantidad integer,
  monto numeric(12,0),
  detalle text,
  celular boolean
);
create index tenute_eventos_fecha on public.tenute_eventos (creado_en);
create index tenute_eventos_visitante on public.tenute_eventos (visitante, creado_en);

alter table public.tenute_eventos enable row level security;
revoke all on public.tenute_eventos from anon, authenticated;

-- Embudo por origen: cuántas personas distintas llegan a cada paso.
create function public.tenute_embudo(p_desde timestamptz, p_hasta timestamptz default now())
returns table (origen text, personas bigint, vieron_producto bigint, agregaron bigint, empezaron_compra bigint,
               eligieron_envio bigint, eligieron_pago bigint, pedidos bigint, monto_pedidos numeric, whatsapp bigint)
language sql stable set search_path = '' as $$
  with base as (
    select e.*, first_value(e.origen) over (partition by e.visitante order by e.creado_en) as llegada
    from public.tenute_eventos e where e.creado_en >= p_desde and e.creado_en < p_hasta
  )
  select coalesce(llegada, 'directo'),
    count(distinct visitante),
    count(distinct visitante) filter (where evento = 'producto'),
    count(distinct visitante) filter (where evento = 'agrega'),
    count(distinct visitante) filter (where evento = 'compra'),
    count(distinct visitante) filter (where evento = 'resumen'),
    count(distinct visitante) filter (where evento = 'pago'),
    count(distinct detalle) filter (where evento = 'pedido'),
    coalesce(sum(monto) filter (where evento = 'pedido'), 0),
    count(distinct visitante) filter (where evento = 'whatsapp')
  from base group by 1 order by 2 desc;
$$;

-- Carro abandonado: agregó algo, pasaron 24 horas y no hizo pedido después.
create function public.tenute_carros_abandonados(p_desde timestamptz, p_hasta timestamptz default now())
returns table (visitante uuid, ultima_vez timestamptz, origen text, productos text[], monto_agregado numeric, ultimo_paso text)
language sql stable set search_path = '' as $$
  select a.visitante, max(a.creado_en), (array_agg(a.origen order by a.creado_en))[1],
    array_agg(distinct a.producto), sum(a.monto),
    (select e.evento from public.tenute_eventos e
      where e.visitante = a.visitante and e.evento in ('agrega','carro','compra','envio','resumen','pago')
      order by e.creado_en desc limit 1)
  from public.tenute_eventos a
  where a.evento = 'agrega' and a.creado_en >= p_desde and a.creado_en < p_hasta
    and not exists (select 1 from public.tenute_eventos p
      where p.visitante = a.visitante and p.evento = 'pedido' and p.creado_en >= a.creado_en)
  group by a.visitante
  having max(a.creado_en) < now() - interval '24 hours'
  order by sum(a.monto) desc;
$$;

revoke all on function public.tenute_embudo(timestamptz, timestamptz) from public, anon, authenticated;
revoke all on function public.tenute_carros_abandonados(timestamptz, timestamptz) from public, anon, authenticated;
grant execute on function public.tenute_embudo(timestamptz, timestamptz) to service_role;
grant execute on function public.tenute_carros_abandonados(timestamptz, timestamptz) to service_role;
