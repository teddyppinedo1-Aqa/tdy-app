-- TDY Finanzas Solidarias (v2.3) — Etapa 1 (Red de Impulsores) + Perfiles Protegidos (PostgreSQL RLS)

create table public.tdy_graduation_cases (
  id                       text primary key,
  beneficiary_user_id      text not null,
  beneficiary_name         text not null,
  vertical                 text not null check (vertical in ('MUJER_EMPRENDEDORA', 'ESTUDIANTE_UNIVERSITARIO', 'ADULTO_MAYOR_60')),
  district                 text not null,
  badge_theme              text not null default 'AGUILA' check (badge_theme in ('AGUILA', 'HONOR', 'COMERCIO')),
  gender                   text not null default 'F' check (gender in ('F', 'M')),
  need_summary             text not null,
  monthly_amount_soles     numeric(10, 2) not null check (monthly_amount_soles >= 50),
  current_month            smallint not null default 1 check (current_month between 1 and 5),
  initial_commitment_pct   smallint not null default 0 check (initial_commitment_pct in (0, 10, 20)),
  provider_name            text not null,
  provider_proof_ref       text,
  status                   text not null default 'BUSCANDO_IMPULSOR' check (status in ('BUSCANDO_IMPULSOR', 'EN_GRADUACION', 'GRADUADO')),
  utm_slug                 text not null unique,
  created_at               timestamptz not null default now()
);

alter table public.tdy_graduation_cases enable row level security;

-- Casos públicos verificados de Etapa 1 (sin datos privados ni rostros de menores)
create policy "tdy_cases_public_read" on public.tdy_graduation_cases
  for select to anon, authenticated using (true);

create policy "tdy_cases_auth_update" on public.tdy_graduation_cases
  for update to authenticated using (true) with check (current_month between 1 and 5);

grant select on public.tdy_graduation_cases to anon;
grant select, insert, update on public.tdy_graduation_cases to authenticated;

create table public.tdy_sponsor_pledges (
  id                   bigint generated always as identity primary key,
  case_id              text not null references public.tdy_graduation_cases(id) on delete cascade,
  sponsor_name         text not null check (char_length(trim(sponsor_name)) >= 2),
  is_anonymous         boolean not null default false,
  is_brand             boolean not null default false,
  monthly_amount_soles numeric(10, 2) not null check (monthly_amount_soles >= 20 and monthly_amount_soles <= 5000),
  months_committed     smallint not null check (months_committed between 1 and 4),
  joined_month         smallint not null default 1 check (joined_month between 1 and 4),
  created_at           timestamptz not null default now()
);

create index tdy_sponsor_pledges_case_idx on public.tdy_sponsor_pledges (case_id);

alter table public.tdy_sponsor_pledges enable row level security;

create policy "tdy_pledges_public_read" on public.tdy_sponsor_pledges
  for select to anon, authenticated using (true);

create policy "tdy_pledges_public_insert" on public.tdy_sponsor_pledges
  for insert to anon, authenticated
  with check (monthly_amount_soles >= 20 and months_committed between 1 and 4);

grant select, insert on public.tdy_sponsor_pledges to anon, authenticated;
grant usage, select on sequence public.tdy_sponsor_pledges_id_seq to anon, authenticated;

-- Perfiles privados de usuarios autenticados (RLS estricto solo propietario)
create table public.tdy_member_profiles (
  id                      text primary key default auth.uid(),
  owner_id                text not null default auth.uid(),
  full_name               text not null,
  vertical                text not null check (vertical in ('MUJER_EMPRENDEDORA', 'ESTUDIANTE_UNIVERSITARIO', 'ADULTO_MAYOR_60')),
  district                text not null,
  badge_theme             text not null default 'AGUILA' check (badge_theme in ('AGUILA', 'HONOR', 'COMERCIO')),
  gender                  text not null default 'F' check (gender in ('F', 'M')),
  initial_commit_soles    numeric(10, 2) not null default 0 check (initial_commit_soles >= 0),
  agreement_version       text not null default 'TDY-ACUERDO-v2.2',
  created_at              timestamptz not null default now()
);

create index tdy_member_profiles_owner_idx on public.tdy_member_profiles (owner_id);

alter table public.tdy_member_profiles enable row level security;

create policy "tdy_profiles_select_own" on public.tdy_member_profiles
  for select to authenticated using ((select auth.uid()) = owner_id);

create policy "tdy_profiles_insert_own" on public.tdy_member_profiles
  for insert to authenticated with check ((select auth.uid()) = owner_id);

create policy "tdy_profiles_update_own" on public.tdy_member_profiles
  for update to authenticated using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

grant select, insert, update on public.tdy_member_profiles to authenticated;

-- Datos iniciales de referencia (3 casos verificados Etapa 1 + Red de Impulsores inicial)
insert into public.tdy_graduation_cases (
  id, beneficiary_user_id, beneficiary_name, vertical, district, badge_theme, gender,
  need_summary, monthly_amount_soles, current_month, initial_commitment_pct,
  provider_name, provider_proof_ref, status, utm_slug
) values
  (
    'grad-lucia-belen', 'u-etapa1-lucia', 'Lucía Tello (Repostería Belén)', 'MUJER_EMPRENDEDORA',
    'Belén, Iquitos', 'COMERCIO', 'F',
    'Insumos de repostería y gas comercial para duplicar pedidos diarios.',
    160.00, 2, 20, 'Distribuidora Mayorista Belén', 'BOL-004218 (Verificado TDY)',
    'EN_GRADUACION', 'graduacion-lucia-reposteria'
  ),
  (
    'grad-kevin-ipae', 'u-nuevo-mateo', 'Kevin Paredes (Estudiante Instituto)', 'ESTUDIANTE_UNIVERSITARIO',
    'Iquitos Centro', 'HONOR', 'M',
    'Materiales técnicos de prácticas y pensión de ciclo para graduarse sin deudas informales.',
    100.00, 1, 10, 'Tesorería / Librería Técnica Iquitos', null,
    'BUSCANDO_IMPULSOR', 'graduacion-kevin-estudiante'
  ),
  (
    'grad-julio-punchana', 'u-aurelio-60', 'Don Julio (+67 años — Bodega Punchana)', 'ADULTO_MAYOR_60',
    'Punchana, Iquitos', 'AGUILA', 'M',
    'Reposición de abarrotes esenciales y medicinas preventivas con pago directo.',
    120.00, 1, 0, 'Abarrotes Mayoristas Punchana / Botica', null,
    'BUSCANDO_IMPULSOR', 'graduacion-julio-bodega'
  )
on conflict (id) do nothing;

insert into public.tdy_sponsor_pledges (
  case_id, sponsor_name, is_anonymous, is_brand, monthly_amount_soles, months_committed, joined_month
) values
  ('grad-lucia-belen', 'Botica Loreto Salud', false, true, 80.00, 4, 1),
  ('grad-lucia-belen', 'Andrea V. (Lima)', false, false, 40.00, 3, 1),
  ('grad-kevin-ipae', 'Luis M. (Egresado)', false, false, 40.00, 2, 1);
