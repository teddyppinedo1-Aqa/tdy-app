-- ============================================================================
-- TDY — ESQUEMA DE BASE DE DATOS POSTGRESQL / SUPABASE (PILOTO IQUITOS, PERÚ)
-- Validado por: Agente 1 (Legal Perú: BCRP / Ley 31143 / Ley 32183 / Ley 29733)
--               Agente 2 (Arquitecto Backend & Motor Financiero)
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. ENUMS CON GLOSARIO FINANCIERO OFICIAL DE TDY
-- ----------------------------------------------------------------------------
create type tdy_credit_status as enum (
  'ACTIVO',
  'MIEMBRO_DUPLA_DISUELTA',
  'POC',  -- Participante en Observación Crediticia (1.ª incidencia)
  'PTS',  -- Participante bajo Tutela Solidaria (2.ª incidencia)
  'CII',  -- Cuenta Inhabilitada por Incumplimiento (3.ª incidencia)
  'VIP'   -- Dupla Solidaria VIP
);

create type tdy_vertical as enum (
  'MUJER_EMPRENDEDORA',
  'ESTUDIANTE_UNIVERSITARIO',
  'ADULTO_MAYOR_60'
);

create type tdy_payment_frequency as enum (
  'SEMANAL',
  'QUINCENAL',
  'MENSUAL'
);

create type tdy_group_category as enum (
  'DUPLA_SOLIDARIA',
  'CUARTETO_SOLIDARIO',
  'SEXTETO_SOLIDARIO',
  'OCTETO_CONSOLIDADO',
  'DUPLA_VIP'
);

create type tdy_wallet_provider as enum (
  'YAPE',
  'PLIN',
  'BIM'
);

create type tdy_poc_reincorporation_option as enum (
  'OPCION_A_CLIENTE_NUEVO',
  'OPCION_B_DUPLA_DISUELTA',
  'OPCION_C_APADRINAMIENTO_VIP'
);

-- ----------------------------------------------------------------------------
-- 2. PERFILES DE USUARIOS (Login sin SMS: DNI + PIN mapeado a Supabase Auth)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  dni char(8) not null unique check (dni ~ '^[0-9]{8}$'),
  full_name text not null,
  vertical tdy_vertical not null,
  role text not null default 'CLIENTE' check (role in ('CLIENTE', 'ADMIN')),
  credit_status tdy_credit_status not null default 'ACTIVO',
  incidences_count smallint not null default 0 check (incidences_count between 0 and 3),

  -- Operatividad 100% digital (Iquitos)
  city text not null default 'Iquitos',
  district text not null default 'Iquitos',
  wallet_provider tdy_wallet_provider not null,
  wallet_phone varchar(15) not null,
  payment_frequency tdy_payment_frequency not null,

  -- Escalera y tasa (Tope estricto BCRP: 6.48% TEM, piso VIP: 5.00% TEM)
  current_cycle_code text not null default 'CICLO_1_DUPLA',
  current_cycle_month smallint not null default 1 check (current_cycle_month between 1 and 4),
  current_credit_limit numeric(10,2) not null default 50.00
    check (current_credit_limit >= 50.00 and mod(current_credit_limit, 10) = 0),
  current_tem numeric(6,4) not null default 0.0648
    check (current_tem <= 0.0648 and current_tem >= 0.0500),

  -- Accesibilidad Adulto Mayor (+60) y Asistente Digital de Confianza
  senior_accessible_mode boolean not null default false,
  trusted_assistant_name text,
  trusted_assistant_phone varchar(15),
  trusted_assistant_relation text,

  -- Gamificación, Referidos y Mentoría VIP
  referral_code varchar(20) unique,
  referred_by_vip_id uuid references public.profiles(id),
  speed_score numeric(6,2) not null default 100.00,
  reward_points integer not null default 0 check (reward_points >= 0),

  -- Reglas S1-S4: Blindaje 90 días y Préstamo Puente (Buen Pagador de Dupla Disuelta)
  completed_punctual_cycles smallint not null default 0 check (completed_punctual_cycles >= 0),
  history_shield_expires_at date,
  bridge_loan_used_in_dissolution boolean not null default false,

  -- Idea 1 (Agente 5): Aceleradores de Puntos Equitativos (Tope 500 pts / semestre)
  semester_social_bonus_points integer not null default 0 check (semester_social_bonus_points between 0 and 500),
  has_punctual_group_record boolean not null default true,

  -- v1.3: Menores de edad (16-17 con Padre/Tutor Titular Legal) + Seguridad Antifraude
  is_minor_student boolean not null default false,
  legal_guardian_name text,
  legal_guardian_dni char(8),
  legal_guardian_relation text,
  account_frozen boolean not null default false,
  blocked_by_subrogation_soles numeric(10,2) not null default 0.00,

  -- Cumplimiento Legal Perú (Ley 32183 y Ley 29733)
  ley_32183_privacy_accepted_at timestamptz not null default now(),
  ley_29733_data_consent_at timestamptz not null default now(),
  is_verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 3. GRUPOS SOLIDARIOS Y MEMBRESÍAS (Migración Opcional y Disolución Voluntaria)
-- ----------------------------------------------------------------------------
create table if not exists public.solidarity_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category tdy_group_category not null default 'DUPLA_SOLIDARIA',
  cycle_code text not null default 'CICLO_1_DUPLA',
  cycle_month smallint not null default 1 check (cycle_month between 1 and 4),
  migration_preference text not null default 'PENDIENTE'
    check (migration_preference in ('PENDIENTE', 'SOLICITAR_ASCENSO', 'MANTENER_ESTRUCTURA')),
  status text not null default 'ACTIVO'
    check (status in ('ACTIVO', 'SUSPENDIDO_MORA', 'DISUELTO_VOLUNTARIO')),
  mentor_vip_id uuid references public.profiles(id),
  punctuality_streak_months integer not null default 0,
  avg_payment_speed_hours numeric(8,2) not null default 24.00,
  created_at timestamptz not null default now()
);

create table if not exists public.group_memberships (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.solidarity_groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  member_track text not null default 'ESTANDAR'
    check (member_track in ('ESTANDAR', 'SEXTETO_DUPLA_NUEVA', 'SEXTETO_CUARTETO_VETERANO', 'PTS_BAJO_TUTELA')),
  joined_at timestamptz not null default now(),
  voluntarily_exited_at timestamptz,
  unique (group_id, user_id)
);

-- ----------------------------------------------------------------------------
-- 4. ACUERDOS VOLUNTARIOS POC + LCCR (Con Audit Trail Inmutable)
-- ----------------------------------------------------------------------------
create table if not exists public.lccr_agreements (
  id uuid primary key default gen_random_uuid(),
  poc_user_id uuid not null references public.profiles(id),
  titular_garante_id uuid not null references public.profiles(id),
  option_type tdy_poc_reincorporation_option not null,
  guarantor_own_limit numeric(10,2) not null check (guarantor_own_limit >= 50.00),
  poc_base_limit numeric(10,2) not null default 50.00 check (poc_base_limit = 50.00),
  total_lccr_amount numeric(10,2) not null check (total_lccr_amount <= 1050.00 and mod(total_lccr_amount, 10) = 0),
  status text not null default 'PROPUESTO'
    check (status in ('PROPUESTO', 'ACTIVO', 'COMPLETADO_EXITOSO', 'INCUMPLIDO')),
  months_completed smallint not null default 0 check (months_completed between 0 and 4),
  vip_double_points_eligible boolean not null default false,
  guarantor_confirmed_poc_compliance boolean,

  -- Audit Trail legal (acuerdo voluntario sin coerción)
  agreement_version text not null default 'TDY-LCCR-v2.0',
  consent_hash text not null,
  accepted_by_poc_at timestamptz not null default now(),
  accepted_by_guarantor_at timestamptz,
  created_at timestamptz not null default now(),
  constraint lccr_distinct_parties check (poc_user_id <> titular_garante_id)
);

-- ----------------------------------------------------------------------------
-- 5. PRÉSTAMOS MENSUALES (Tope BCRP 6.48% TEM + Mora Legal <= 0.97% TEM + 1 día gracia)
-- ----------------------------------------------------------------------------
create table if not exists public.loans (
  id uuid primary key default gen_random_uuid(),
  borrower_id uuid not null references public.profiles(id), -- En LCCR siempre es el Titular Garante
  group_id uuid references public.solidarity_groups(id),
  lccr_agreement_id uuid references public.lccr_agreements(id),
  principal_amount numeric(10,2) not null
    check (principal_amount >= 50.00 and principal_amount <= 1050.00 and mod(principal_amount, 10) = 0),
  tem_rate numeric(6,4) not null default 0.0648 check (tem_rate <= 0.0648 and tem_rate >= 0.0500),
  moratory_tem_rate numeric(6,4) not null default 0.0097 check (moratory_tem_rate <= 0.0097),
  grace_days smallint not null default 1 check (grace_days >= 0),
  payment_frequency tdy_payment_frequency not null,
  disbursed_at timestamptz not null default now(),
  due_date date not null,
  paid_at timestamptz,
  is_prepaid boolean not null default false,
  is_bridge_loan boolean not null default false, -- S3: Préstamo Puente Individual (1 mes)
  video_proof_code varchar(10),
  video_drive_ref text,
  video_purged_at timestamptz, -- Ley 29733: purga automática tras 30/60/90 días de pago
  total_interest_charged numeric(10,2) not null default 0.00,
  status text not null default 'VIGENTE'
    check (status in ('VIGENTE', 'PAGADO', 'PREPAGADO', 'EN_GRACIA', 'VENCIDO')),
  summary_sheet_hash text not null, -- Evidencia Hoja Resumen Pre-Desembolso
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 6. PAGOS Y CONCILIACIÓN DIGITAL (Bloqueo Estricto de N.° de Operación Duplicado)
-- ----------------------------------------------------------------------------
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  loan_id uuid not null references public.loans(id) on delete cascade,
  payer_user_id uuid not null references public.profiles(id),
  recorded_by_user_id uuid not null references public.profiles(id), -- Soporta "Ayudar a mi compañero" / Asistente
  wallet_provider tdy_wallet_provider not null,
  operation_number varchar(40) not null,
  amount numeric(10,2) not null check (amount > 0),
  receipt_storage_path text, -- Imagen comprimida < 80 KB
  receipt_size_bytes integer check (receipt_size_bytes is null or receipt_size_bytes <= 81920),
  ocr_extracted_json jsonb, -- Pre-lectura Gemini API (capa gratuita)
  reconciliation_status text not null default 'PENDIENTE'
    check (reconciliation_status in ('PENDIENTE', 'CONCILIADO_CSV', 'CONCILIADO_MANUAL', 'OBSERVADO')),
  paid_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  -- Bloqueo absoluto de operaciones duplicadas por billetera digital
  constraint unique_wallet_operation unique (wallet_provider, operation_number)
);

-- ----------------------------------------------------------------------------
-- 7. VALIDACIÓN DOCUMENTAL (3 Verticales + Arraigo Iquitos — Ley 29733)
-- ----------------------------------------------------------------------------
create table if not exists public.document_verifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  doc_type text not null check (doc_type in (
    'DNI_VIGENTE',
    'RECIBO_SERVICIO_IQUITOS',
    'FOTO_EMPRENDIMIENTO',
    'CONSTANCIA_ESCOLAR_SIN_ROSTROS',
    'MATRICULA_UNIVERSITARIA',
    'PROMEDIO_PONDERADO_13',
    'CHEQUEO_SALUD_ADULTO_MAYOR'
  )),
  storage_path text not null,
  file_size_bytes integer not null check (file_size_bytes <= 81920),
  verified_status text not null default 'PENDIENTE'
    check (verified_status in ('PENDIENTE', 'APROBADO', 'RECHAZADO')),
  reviewer_notes text,
  reviewed_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 8. MENTORÍA VIP, SORTEOS (> 10 GRUPOS) Y VALES ALIADOS (ESTILO CRED)
-- ----------------------------------------------------------------------------
create table if not exists public.vip_mentorships (
  id uuid primary key default gen_random_uuid(),
  mentor_vip_id uuid not null references public.profiles(id),
  mentored_group_id uuid not null references public.solidarity_groups(id),
  status text not null default 'ACTIVA' check (status in ('ACTIVA', 'EXITOSA', 'INCUMPLIDA')),
  points_delta integer not null default 0,
  tem_surcharge_applied numeric(6,4) not null default 0.0000,
  created_at timestamptz not null default now()
);

create table if not exists public.raffle_events (
  id uuid primary key default gen_random_uuid(),
  category tdy_group_category not null,
  period_label text not null, -- ej. "2026-Q4"
  active_groups_count integer not null,
  is_eligible boolean generated always as (active_groups_count > 10) stored,
  first_place_group_id uuid references public.solidarity_groups(id),
  top_10_winner_group_id uuid references public.solidarity_groups(id),
  executed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.partner_vouchers (
  id uuid primary key default gen_random_uuid(),
  partner_name text not null,
  district text not null default 'Iquitos',
  title text not null,
  points_cost integer not null check (points_cost > 0),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.clean_asymmetric_rematches (
  id uuid primary key default gen_random_uuid(),
  veteran_user_id uuid not null references public.profiles(id),
  partner_user_id uuid not null references public.profiles(id),
  veteran_kept_cap numeric(10,2) not null,
  partner_kept_cap numeric(10,2) not null,
  partner_type text not null check (partner_type in ('DUPLA_DISUELTA', 'CLIENTE_NUEVO')),
  bonus_points_awarded integer not null default 0,
  cross_guarantee_protection_s4 boolean not null default true,
  audit_hash text not null,
  created_at timestamptz not null default now(),
  constraint rematch_distinct_parties check (veteran_user_id <> partner_user_id)
);

create table if not exists public.point_accelerators_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  accelerator_code text not null,
  points_awarded integer not null check (points_awarded > 0),
  evidence_storage_path text,
  semester_label text not null, -- ej. "2026-S2"
  created_at timestamptz not null default now(),
  unique (user_id, accelerator_code, semester_label)
);

-- Idea 2: Casos de Impacto Mensuales (Cuenta Separada ONG — Pago Directo a Proveedores)
create table if not exists public.impact_cases (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  month_label text not null,
  vertical tdy_vertical not null,
  title text not null,
  beneficiary_display_name text not null, -- Sin datos identificables de menores
  district text not null,
  story_dignified text not null,
  verified_by_field_team boolean not null default true,
  consent_signed_ley29733 boolean not null default true,
  goal_soles numeric(10,2) not null check (goal_soles > 0),
  raised_soles numeric(10,2) not null default 0 check (raised_soles >= 0),
  status text not null default 'ACTIVO' check (status in ('ACTIVO', 'CUMPLIDO_CERTIFICADO')),
  milestones_json jsonb not null default '[]'::jsonb,
  provider_payment_proof_ref text,
  provider_payment_note text,
  created_at timestamptz not null default now()
);

create table if not exists public.impact_contributions (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.impact_cases(id) on delete cascade,
  patron_name text not null,
  is_anonymous boolean not null default false,
  patron_phone varchar(15),
  wallet_provider tdy_wallet_provider not null,
  operation_number varchar(40) not null,
  amount numeric(10,2) not null check (amount >= 5.00),
  overflow_to_reserve_soles numeric(10,2) not null default 0.00,
  utm_source text,
  receipt_sent_to_patron boolean not null default false,
  created_at timestamptz not null default now(),
  constraint unique_impact_wallet_op unique (wallet_provider, operation_number)
);

create table if not exists public.group_loan_approvals (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.solidarity_groups(id) on delete cascade,
  requester_user_id uuid not null references public.profiles(id),
  requested_amount numeric(10,2) not null,
  dynamic_video_code varchar(10),
  approver_user_ids uuid[] not null default '{}',
  status text not null default 'PENDIENTE_APROBACION' check (status in ('PENDIENTE_APROBACION', 'APROBADO_DESEMBOLSADO', 'EXPIRADO')),
  expires_at timestamptz not null default (now() + interval '48 hours'),
  created_at timestamptz not null default now()
);

create table if not exists public.solidarity_rescues (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.solidarity_groups(id),
  defaulter_user_id uuid not null references public.profiles(id),
  rescuer_user_id uuid not null references public.profiles(id),
  modality text not null check (modality in ('RESCATE_AMISTOSO', 'PAGO_LIBERADOR_CON_REPORTE')),
  amount_covered numeric(10,2) not null check (amount_covered > 0),
  subrogation_reimbursed boolean not null default false, -- Art. 1260 Código Civil
  audit_hash text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.legal_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references public.profiles(id),
  event_type text not null,
  payload jsonb not null,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 9. ROW LEVEL SECURITY (RLS) — PRIVACIDAD Y SEGURIDAD SUPABASE
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.solidarity_groups enable row level security;
alter table public.group_memberships enable row level security;
alter table public.lccr_agreements enable row level security;
alter table public.loans enable row level security;
alter table public.payments enable row level security;
alter table public.document_verifications enable row level security;
alter table public.vip_mentorships enable row level security;
alter table public.raffle_events enable row level security;
alter table public.partner_vouchers enable row level security;
alter table public.clean_asymmetric_rematches enable row level security;
alter table public.point_accelerators_log enable row level security;
alter table public.impact_cases enable row level security;
alter table public.impact_contributions enable row level security;
alter table public.legal_audit_logs enable row level security;

create or replace function public.is_tdy_admin()
returns boolean language sql stable security definer as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'ADMIN'
  );
$$;

create policy "profiles_self_or_admin" on public.profiles
  for select using (id = auth.uid() or public.is_tdy_admin());

create policy "profiles_update_self" on public.profiles
  for update using (id = auth.uid() or public.is_tdy_admin());

create policy "loans_self_or_admin" on public.loans
  for select using (borrower_id = auth.uid() or public.is_tdy_admin());

create policy "payments_self_or_group_helper_or_admin" on public.payments
  for select using (
    payer_user_id = auth.uid()
    or recorded_by_user_id = auth.uid()
    or public.is_tdy_admin()
  );

create policy "payments_insert_authenticated" on public.payments
  for insert with check (recorded_by_user_id = auth.uid() or public.is_tdy_admin());

create policy "lccr_parties_or_admin" on public.lccr_agreements
  for all using (
    poc_user_id = auth.uid()
    or titular_garante_id = auth.uid()
    or public.is_tdy_admin()
  );

create policy "documents_self_or_admin" on public.document_verifications
  for all using (user_id = auth.uid() or public.is_tdy_admin());

create policy "vouchers_public_read" on public.partner_vouchers
  for select using (active = true);

create policy "raffles_public_read" on public.raffle_events
  for select using (true);

create policy "clean_rematches_parties_or_admin" on public.clean_asymmetric_rematches
  for all using (
    veteran_user_id = auth.uid()
    or partner_user_id = auth.uid()
    or public.is_tdy_admin()
  );

create policy "point_accelerators_self_or_admin" on public.point_accelerators_log
  for all using (user_id = auth.uid() or public.is_tdy_admin());

create policy "impact_cases_public_read" on public.impact_cases
  for select using (true);

create policy "impact_contributions_public_insert" on public.impact_contributions
  for insert with check (true);

create policy "impact_contributions_admin_select" on public.impact_contributions
  for select using (public.is_tdy_admin());
