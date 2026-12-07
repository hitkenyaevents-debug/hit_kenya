-- Run once in Supabase SQL Editor as a trusted database administrator.
-- Isolated internal workflow records; does not alter prior listing or auth tables.
begin;
create schema if not exists hk_workforce;
revoke all on schema hk_workforce from public, anon, authenticated;
create table hk_workforce.departments (
 id text primary key, name text not null, field_count integer not null check(field_count between 1 and 20), states text[] not null check(cardinality(states)>0)
);
insert into hk_workforce.departments(id,name,field_count,states) values
('users','Users & accounts',3,ARRAY['Pending verification','Active','Suspended']::text[]),
('roles','Staff & permissions',3,ARRAY['Requested','Reviewed','Revoked']::text[]),
('events','Events',3,ARRAY['Draft','Pending review','Approved','Published','Rejected','Paused']::text[]),
('tickets','Ticketing & check-ins',3,ARRAY['Pending','Issued','Checked in','Cancelled','Refunded']::text[]),
('marketplace','Marketplace',3,ARRAY['Draft','Pending review','Approved','Published','Rejected','Paused']::text[]),
('vendors','Vendors & suppliers',3,ARRAY['Draft','Pending review','Approved','Published','Rejected','Paused']::text[]),
('venues','Event venues',3,ARRAY['Draft','Pending review','Approved','Published','Rejected','Paused']::text[]),
('properties','Properties & Airbnb',3,ARRAY['Draft','Pending review','Approved','Published','Rejected','Paused']::text[]),
('cars','Car hire',3,ARRAY['Draft','Pending review','Approved','Published','Rejected','Paused']::text[]),
('tours','Tours & travel',3,ARRAY['Draft','Pending review','Approved','Published','Rejected','Paused']::text[]),
('bookings','Bookings & reservations',3,ARRAY['Requested','Awaiting confirmation','Confirmed','Completed','Cancelled']::text[]),
('creators','Creators & influencers',3,ARRAY['Draft','Pending review','Approved','Published','Rejected','Paused']::text[]),
('campaigns','UGC campaigns & auditions',3,ARRAY['Draft','Pending review','Approved','Published','Rejected','Paused']::text[]),
('artists','Artists & bookings',3,ARRAY['New','In progress','Awaiting response','Completed','Closed']::text[]),
('brands','Brands & partnerships',3,ARRAY['New','In progress','Awaiting response','Completed','Closed']::text[]),
('media','Media & production',3,ARRAY['New','In progress','Awaiting response','Completed','Closed']::text[]),
('news','News, blogs & magazine',3,ARRAY['Draft','Pending review','Approved','Published','Rejected','Paused']::text[]),
('gallery','Gallery & media library',3,ARRAY['Pending review','Approved','Rejected','Archived']::text[]),
('music','Music, charts & podcasts',3,ARRAY['Draft','Pending review','Approved','Published','Rejected','Paused']::text[]),
('merch','Merch & shop',3,ARRAY['Draft','Pending review','Approved','Published','Rejected','Paused']::text[]),
('foundation','Foundation & community',3,ARRAY['New','In progress','Awaiting response','Completed','Closed']::text[]),
('services','Services & work with us',3,ARRAY['New','In progress','Awaiting response','Completed','Closed']::text[]),
('finance','Payments & finance',3,ARRAY['Awaiting verification','Verified (internal)','Disputed','Reconciled (internal)']::text[]),
('subscriptions','Pricing & subscriptions',3,ARRAY['Requested','Awaiting payment','Active (internal)','Expired','Cancelled']::text[]),
('support','Support & enquiries',3,ARRAY['New','In progress','Awaiting response','Completed','Closed']::text[]),
('verification','Verification & moderation',3,ARRAY['Pending review','Changes requested','Approved (internal)','Rejected']::text[]),
('analytics','Analytics & reports',3,ARRAY['Requested','In progress','Ready']::text[]),
('content','Website content',3,ARRAY['Draft','Pending review','Approved','Published','Rejected','Paused']::text[]),
('privacy','Privacy & consent',3,ARRAY['New','In progress','Awaiting response','Completed','Closed']::text[]),
('settings','Settings & localisation',3,ARRAY['Requested','Reviewed','Approved (internal)','Rejected']::text[]);
create table hk_workforce.owners (
 user_id uuid primary key references auth.users(id) on delete cascade,
 created_at timestamptz not null default now()
);
create table hk_workforce.memberships (
 user_id uuid not null references auth.users(id) on delete cascade,
 department text not null references hk_workforce.departments(id) check(department <> 'roles'),
 role text not null check(role in ('viewer','staff','manager')),
 assigned_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(), primary key(user_id,department)
);
create table hk_workforce.records (
 id uuid primary key default gen_random_uuid(), department text not null references hk_workforce.departments(id),
 "values" jsonb not null, status text not null, notes text not null default '', revision integer not null default 1,
 created_by uuid references auth.users(id) on delete set null, updated_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index on hk_workforce.records(department,updated_at desc);
create table hk_workforce.audit (
 id bigint generated always as identity primary key, actor uuid references auth.users(id) on delete set null,
 department text, action text not null, target text not null, at timestamptz not null default now()
);
-- No direct access through the Data API. RLS defaults to deny even if a grant is accidentally introduced.
alter table hk_workforce.departments enable row level security;
alter table hk_workforce.owners enable row level security;
alter table hk_workforce.memberships enable row level security;
alter table hk_workforce.records enable row level security;
alter table hk_workforce.audit enable row level security;
revoke all on all tables in schema hk_workforce from public, anon, authenticated;
revoke all on all sequences in schema hk_workforce from public, anon, authenticated;

create function hk_workforce.is_owner() returns boolean language sql stable security definer set search_path='' as $$
 select coalesce(auth.jwt()->>'aal','')='aal2' and exists(select 1 from hk_workforce.owners where user_id=auth.uid());
$$;
create function hk_workforce.permission(p_dept text) returns text language sql stable security definer set search_path='' as $$
 select case when coalesce(auth.jwt()->>'aal','')<>'aal2' or auth.uid() is null then null
 when hk_workforce.is_owner() then 'owner'
 when p_dept='roles' then null
 else (select m.role from hk_workforce.memberships m where m.user_id=auth.uid() and m.department=p_dept) end;
$$;
create function public.hk_workforce_access() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb; own boolean;
begin
 if auth.uid() is null or coalesce(auth.jwt()->>'aal','')<>'aal2' then raise exception 'Two-step authentication required' using errcode='42501'; end if;
 own:=hk_workforce.is_owner();
 select coalesce(jsonb_object_agg(department,role),'{}'::jsonb) into result from hk_workforce.memberships where user_id=auth.uid();
 if not own and result='{}'::jsonb then raise exception 'No workforce assignment' using errcode='42501'; end if;
 return jsonb_build_object('owner',own,'user_id',auth.uid(),'memberships',result);
end;$$;
create function public.hk_workforce_snapshot() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare a jsonb; r jsonb; s jsonb:='[]'; l jsonb:='[]';
begin
 a:=public.hk_workforce_access();
 select coalesce(jsonb_agg(jsonb_build_object('id',x.id,'department',x.department,'values',x."values",'status',x.status,'notes',x.notes,'revision',x.revision,'updated_at',x.updated_at) order by x.updated_at desc),'[]'::jsonb) into r
 from hk_workforce.records x where hk_workforce.permission(x.department) is not null;
 if hk_workforce.is_owner() then
  select coalesce(jsonb_agg(jsonb_build_object('user_id',m.user_id,'department',m.department,'role',m.role) order by m.user_id,m.department),'[]'::jsonb) into s from hk_workforce.memberships m;
  select coalesce(jsonb_agg(jsonb_build_object('actor',q.actor,'department',q.department,'action',q.action,'at',q.at) order by q.id desc),'[]'::jsonb) into l from (select * from hk_workforce.audit order by id desc limit 200) q;
 end if;
 return jsonb_build_object('access',a,'records',r,'staff',s,'audit',l);
end;$$;
create function public.hk_workforce_save(p_dept text,p_id uuid,p_values jsonb,p_status text,p_notes text,p_revision integer) returns uuid language plpgsql security definer set search_path='' as $$
declare perm text; cfg hk_workforce.departments%rowtype; old hk_workforce.records%rowtype; out_id uuid; v text;
begin
 perm:=hk_workforce.permission(p_dept);
 if perm is null or perm='viewer' then raise exception 'Department edit denied' using errcode='42501'; end if;
 select * into cfg from hk_workforce.departments where id=p_dept;
 if not found then raise exception 'Invalid department' using errcode='22023'; end if;
 if jsonb_typeof(p_values) is distinct from 'array' then raise exception 'Invalid fields' using errcode='22023'; end if;
 if jsonb_array_length(p_values)<>cfg.field_count or exists(select 1 from jsonb_array_elements(p_values) as x(value) where jsonb_typeof(x.value)<>'string' or char_length(x.value #>> '{}')>160) or coalesce(trim(p_values->>0),'')='' then raise exception 'Invalid fields' using errcode='22023'; end if;
 if p_status is null or not(p_status=any(cfg.states)) or p_notes is null or char_length(p_notes)>1000 then raise exception 'Invalid status or notes' using errcode='22023'; end if;
 if p_id is null then
  if perm='staff' and p_status<>cfg.states[1] then raise exception 'Manager approval required' using errcode='42501'; end if;
  insert into hk_workforce.records(department,"values",status,notes,created_by,updated_by) values(p_dept,p_values,p_status,p_notes,auth.uid(),auth.uid()) returning id into out_id;
  v:='Record created';
 else
  select * into old from hk_workforce.records where id=p_id and department=p_dept for update;
  if not found then raise exception 'Record unavailable' using errcode='42501'; end if;
  if old.revision is distinct from p_revision then raise exception 'Record changed; refresh first' using errcode='40001'; end if;
  if perm='staff' and p_status<>old.status then raise exception 'Manager approval required' using errcode='42501'; end if;
  update hk_workforce.records set "values"=p_values,status=p_status,notes=p_notes,revision=revision+1,updated_by=auth.uid(),updated_at=now() where id=p_id;
  out_id:=p_id; v:='Record updated';
 end if;
 insert into hk_workforce.audit(actor,department,action,target) values(auth.uid(),p_dept,v,out_id::text);
 return out_id;
end;$$;
create function public.hk_workforce_delete(p_id uuid,p_revision integer) returns boolean language plpgsql security definer set search_path='' as $$
declare old hk_workforce.records%rowtype;
begin
 if not hk_workforce.is_owner() then raise exception 'Owner access required' using errcode='42501'; end if;
 select * into old from hk_workforce.records where id=p_id for update;
 if not found or old.revision is distinct from p_revision then raise exception 'Record unavailable or changed' using errcode='40001'; end if;
 delete from hk_workforce.records where id=p_id;
 insert into hk_workforce.audit(actor,department,action,target) values(auth.uid(),old.department,'Record deleted',p_id::text);
 return true;
end;$$;
create function public.hk_workforce_assign(p_user uuid,p_dept text,p_role text) returns boolean language plpgsql security definer set search_path='' as $$
begin
 if not hk_workforce.is_owner() then raise exception 'Owner access required' using errcode='42501'; end if;
 if p_dept='roles' or not exists(select 1 from hk_workforce.departments where id=p_dept) then raise exception 'Invalid department' using errcode='22023'; end if;
 if p_role is null then
  delete from hk_workforce.memberships where user_id=p_user and department=p_dept;
  insert into hk_workforce.audit(actor,department,action,target) values(auth.uid(),p_dept,'Access revoked',p_user::text);
 else
  if p_role not in ('viewer','staff','manager') or not exists(select 1 from auth.users where id=p_user and email_confirmed_at is not null) or exists(select 1 from hk_workforce.owners where user_id=p_user) then raise exception 'Use a verified employee account and valid role' using errcode='22023'; end if;
  insert into hk_workforce.memberships(user_id,department,role,assigned_by) values(p_user,p_dept,p_role,auth.uid()) on conflict(user_id,department) do update set role=excluded.role,assigned_by=excluded.assigned_by,created_at=now();
  insert into hk_workforce.audit(actor,department,action,target) values(auth.uid(),p_dept,'Access granted: '||p_role,p_user::text);
 end if;
 return true;
end;$$;
revoke all on all functions in schema hk_workforce from public, anon, authenticated;
revoke all on function public.hk_workforce_access(),public.hk_workforce_snapshot(),public.hk_workforce_save(text,uuid,jsonb,text,text,integer),public.hk_workforce_delete(uuid,integer),public.hk_workforce_assign(uuid,text,text) from public, anon, authenticated;
grant execute on function public.hk_workforce_access(),public.hk_workforce_snapshot(),public.hk_workforce_save(text,uuid,jsonb,text,text,integer),public.hk_workforce_delete(uuid,integer),public.hk_workforce_assign(uuid,text,text) to authenticated;
commit;
-- OWNER BOOTSTRAP (after creating and verifying the owner's account in Supabase Auth):
-- insert into hk_workforce.owners(user_id) values ('OWNER_AUTH_UUID'::uuid);
-- Use the real verified owner UUID in SQL Editor only. Do not grant owners via a public form.
