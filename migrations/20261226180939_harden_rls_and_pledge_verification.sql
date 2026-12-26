-- TDY v3.0 Security Hardening (Agente 7 + Auditoría Externa):
-- 1) Elimina policy excesivamente abierta `tdy_cases_auth_update` (using true).
-- 2) Añade flujo de verificación humana obligatoria en `tdy_sponsor_pledges`:
--    todo aporte nuevo entra como 'PENDIENTE_VERIFICACION' (imposible falsificar 'VERIFICADO' desde cliente).

drop policy if exists "tdy_cases_auth_update" on public.tdy_graduation_cases;
revoke insert, update on public.tdy_graduation_cases from authenticated;

alter table public.tdy_sponsor_pledges
  add column verification_status text not null default 'PENDIENTE_VERIFICACION'
    check (verification_status in ('PENDIENTE_VERIFICACION', 'VERIFICADO', 'RECHAZADO')),
  add column verified_at timestamptz,
  add column operation_reference text;

-- Los 3 aportes seed iniciales quedan marcados como VERIFICADO para la demostración inicial
update public.tdy_sponsor_pledges
set verification_status = 'VERIFICADO', verified_at = now()
where sponsor_name in ('Botica Loreto Salud', 'Andrea V. (Lima)', 'Luis M. (Egresado)');

-- Endurece policy de inserción: clientes/anon solo pueden insertar con estado PENDIENTE_VERIFICACION
drop policy if exists "tdy_pledges_public_insert" on public.tdy_sponsor_pledges;

create policy "tdy_pledges_public_insert_pending" on public.tdy_sponsor_pledges
  for insert to anon, authenticated
  with check (
    monthly_amount_soles >= 20
    and monthly_amount_soles <= 5000
    and months_committed between 1 and 4
    and verification_status = 'PENDIENTE_VERIFICACION'
    and verified_at is null
  );
