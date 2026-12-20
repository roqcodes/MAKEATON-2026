-- Phase 1: Harden booking workflow RPCs
-- Fixes:
--   1. allocate_booking_resources:
--      - Exclude the current booking (booking_id <> p_booking_id) on overlap checks
--        so re-allocating/editing a booking does not conflict with itself.
--      - Block machines in 'maintenance' in addition to 'breakdown' / 'retired'.
--      - Check implement overlap (p_implement_id) so two tractors cannot reserve
--        the same implement at the same time.
--      - Check operator_availability so operators on leave cannot be assigned.
--      - Insert a booking_status_history entry on every allocation.
--   2. cancel_booking:
--      - Atomically cancels a booking, frees booking_resources, cancels any
--        non-completed linked work_order, and logs booking_status_history.

create or replace function public.allocate_booking_resources(
  p_booking_id uuid,
  p_machine_id uuid,
  p_implement_id uuid,
  p_operator_id uuid,
  p_starts_at timestamptz,
  p_ends_at timestamptz,
  p_travel_buffer_minutes integer default 30
)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_booking public.bookings%rowtype;
  v_machine public.assets%rowtype;
  v_range tstzrange;
  v_compatible boolean;
  v_conflict boolean;
  v_on_leave boolean;
  v_prev_status text;
begin
  if p_ends_at <= p_starts_at then
    raise exception 'INVALID_RANGE: End time must be after start time';
  end if;

  select * into v_booking from public.bookings where id = p_booking_id for update;
  if not found then
    raise exception 'BOOKING_NOT_FOUND';
  end if;

  if v_booking.status in ('completed', 'cancelled') then
    raise exception 'INVALID_STATUS: Cannot schedule a % booking', v_booking.status;
  end if;

  v_prev_status := v_booking.status::text;

  select * into v_machine from public.assets where id = p_machine_id;
  if not found or v_machine.status in ('maintenance', 'breakdown', 'retired') then
    raise exception 'MACHINE_UNAVAILABLE: Machine is currently %', coalesce(v_machine.status::text, 'missing');
  end if;

  if p_implement_id is not null then
    if v_machine.kind <> 'tractor' then
      raise exception 'COMPATIBILITY_ERROR: Only tractors can pair with implements';
    end if;

    select exists(
      select 1 from public.asset_compatibility
      where tractor_asset_id = p_machine_id
        and implement_asset_id = p_implement_id
    ) into v_compatible;

    if not v_compatible then
      raise exception 'COMPATIBILITY_ERROR: Incompatible machine and implement pair';
    end if;
  end if;

  v_range := tstzrange(
    p_starts_at - make_interval(mins => greatest(p_travel_buffer_minutes, 0)),
    p_ends_at,
    '[)'
  );

  -- Machine overlap (excluding this booking so re-allocation works)
  select exists(
    select 1 from public.booking_resources
    where asset_id = p_machine_id
      and booking_id <> p_booking_id
      and allocated_range && v_range
  ) into v_conflict;

  if v_conflict then
    insert into public.scheduling_conflicts (
      organization_id, booking_id, resource_type, resource_id, requested_range, reason
    ) values (
      v_booking.organization_id, p_booking_id, 'machine', p_machine_id, v_range,
      'Overlapping reservation including travel buffer'
    );
    raise exception 'SCHEDULE_CONFLICT: Machine already reserved in requested window';
  end if;

  -- Implement overlap (excluding this booking)
  if p_implement_id is not null then
    select exists(
      select 1 from public.booking_resources
      where asset_id = p_implement_id
        and booking_id <> p_booking_id
        and allocated_range && v_range
    ) into v_conflict;

    if v_conflict then
      insert into public.scheduling_conflicts (
        organization_id, booking_id, resource_type, resource_id, requested_range, reason
      ) values (
        v_booking.organization_id, p_booking_id, 'implement', p_implement_id, v_range,
        'Implement already reserved in requested window'
      );
      raise exception 'SCHEDULE_CONFLICT: Implement already reserved in requested window';
    end if;
  end if;

  -- Operator overlap + leave check
  if p_operator_id is not null then
    select exists(
      select 1 from public.operator_availability
      where operator_id = p_operator_id
        and unavailable_range && v_range
    ) into v_on_leave;

    if v_on_leave then
      insert into public.scheduling_conflicts (
        organization_id, booking_id, resource_type, resource_id, requested_range, reason
      ) values (
        v_booking.organization_id, p_booking_id, 'operator', p_operator_id, v_range,
        'Operator is marked unavailable/on leave during requested window'
      );
      raise exception 'SCHEDULE_CONFLICT: Operator is unavailable/on leave in requested window';
    end if;

    select exists(
      select 1 from public.booking_resources
      where operator_id = p_operator_id
        and booking_id <> p_booking_id
        and allocated_range && v_range
    ) into v_conflict;

    if v_conflict then
      insert into public.scheduling_conflicts (
        organization_id, booking_id, resource_type, resource_id, requested_range, reason
      ) values (
        v_booking.organization_id, p_booking_id, 'operator', p_operator_id, v_range,
        'Operator already assigned in requested window'
      );
      raise exception 'SCHEDULE_CONFLICT: Operator already assigned in requested window';
    end if;
  end if;

  delete from public.booking_resources where booking_id = p_booking_id;

  insert into public.booking_resources (organization_id, booking_id, asset_id, operator_id, role, allocated_range)
  values (v_booking.organization_id, p_booking_id, p_machine_id, p_operator_id, 'primary', v_range);

  if p_implement_id is not null then
    insert into public.booking_resources (organization_id, booking_id, asset_id, role, allocated_range)
    values (v_booking.organization_id, p_booking_id, p_implement_id, 'implement', v_range);
  end if;

  update public.bookings
  set status = 'scheduled',
      asset_id = p_machine_id,
      scheduled_start = p_starts_at,
      scheduled_end = p_ends_at,
      travel_buffer_minutes = greatest(p_travel_buffer_minutes, 0),
      updated_at = now()
  where id = p_booking_id;

  insert into public.booking_status_history (
    organization_id, booking_id, from_status, to_status, reason, actor_id
  ) values (
    v_booking.organization_id,
    p_booking_id,
    v_prev_status::public.booking_status,
    'scheduled',
    case when v_prev_status = 'scheduled' then 'Rescheduled resources' else 'Resources allocated' end,
    auth.uid()
  );

  return jsonb_build_object(
    'booking_id', p_booking_id,
    'status', 'scheduled',
    'starts_at', p_starts_at,
    'ends_at', p_ends_at
  );
end;
$$;

create or replace function public.cancel_booking(
  p_booking_id uuid,
  p_reason text default 'Cancelled'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_booking public.bookings%rowtype;
  v_is_org_member boolean;
  v_is_owner_customer boolean;
  v_prev_status text;
begin
  select * into v_booking from public.bookings where id = p_booking_id for update;
  if not found then
    raise exception 'BOOKING_NOT_FOUND';
  end if;

  select exists(
    select 1 from public.organization_members
    where organization_id = v_booking.organization_id
      and user_id = auth.uid()
      and is_active
  ) into v_is_org_member;

  select exists(
    select 1 from public.customers
    where id = v_booking.customer_id
      and auth_user_id = auth.uid()
  ) into v_is_owner_customer;

  if not (v_is_org_member or v_is_owner_customer) then
    raise exception 'UNAUTHORIZED: Not allowed to cancel this booking';
  end if;

  if v_booking.status = 'completed' then
    raise exception 'INVALID_STATUS: Cannot cancel a completed booking';
  end if;

  if v_booking.status = 'cancelled' then
    return jsonb_build_object('booking_id', p_booking_id, 'status', 'cancelled');
  end if;

  v_prev_status := v_booking.status::text;

  delete from public.booking_resources where booking_id = p_booking_id;

  update public.work_orders
  set status = 'cancelled',
      updated_at = now()
  where booking_id = p_booking_id
    and status not in ('completed', 'cancelled');

  update public.bookings
  set status = 'cancelled',
      scheduled_start = null,
      scheduled_end = null,
      queue_position = null,
      updated_at = now()
  where id = p_booking_id;

  insert into public.booking_status_history (
    organization_id, booking_id, from_status, to_status, reason, actor_id
  ) values (
    v_booking.organization_id,
    p_booking_id,
    v_prev_status::public.booking_status,
    'cancelled',
    coalesce(nullif(trim(p_reason), ''), 'Cancelled'),
    auth.uid()
  );

  return jsonb_build_object('booking_id', p_booking_id, 'status', 'cancelled');
end;
$$;

revoke all on function public.cancel_booking(uuid, text) from public;
grant execute on function public.cancel_booking(uuid, text) to authenticated;
