-- Correct ASTI's official institutional full name.
-- Keep migration 005 unchanged as historical migration content.
update public.institution_profile
set full_name = 'African Socio-Economic Transformative Initiative',
    updated_at = now()
where id = 'asti';

do $$
begin
  if not exists (
    select 1 from public.institution_profile
    where id = 'asti'
      and full_name = 'African Socio-Economic Transformative Initiative'
  ) then
    raise exception 'ASTI institution profile was not updated to the approved full name';
  end if;
end
$$;
