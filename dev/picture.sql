-- dev/picture.sql
-- Describes a database in lines of text: all data as fingerprints, the tables, the functions, and who may do what. dev/test-backup.sh compares two of them.
-- The rights matter most here. A restore that gives back every row, but opens the tables to everybody, would look fine without them.
set search_path = '';

with parts as (
  select oid, nspname as name, nspacl, nspowner from pg_catalog.pg_namespace where nspname in ('public', 'private')
), things as (
  select c.*, p.name || '.' || c.relname as name from pg_catalog.pg_class c join parts p on p.oid = c.relnamespace
), functions as (
  select f.*, p.name || '.' || f.proname || '(' || pg_catalog.pg_get_function_identity_arguments(f.oid) || ')' as name
  from pg_catalog.pg_proc f join parts p on p.oid = f.pronamespace
), rights as (
  select 'schema ' || name as name, pg_catalog.aclexplode(coalesce(nspacl, pg_catalog.acldefault('n', nspowner))) as r from parts
  union all select name, pg_catalog.aclexplode(coalesce(relacl, pg_catalog.acldefault('r', relowner))) from things where relkind in ('r', 'v')
  union all select t.name || '.' || a.attname, pg_catalog.aclexplode(a.attacl) from things t join pg_catalog.pg_attribute a on a.attrelid = t.oid
  union all select name, pg_catalog.aclexplode(coalesce(proacl, pg_catalog.acldefault('f', proowner))) from functions
  union all select 'new ' || d.defaclobjtype::text || ' in ' || coalesce(p.name, 'every schema'), pg_catalog.aclexplode(d.defaclacl)
    from pg_catalog.pg_default_acl d left join parts p on p.oid = d.defaclnamespace where d.defaclrole = 'postgres'::regrole and (d.defaclnamespace = 0 or p.oid is not null)
), lines (line) as (
  select 'data ' || t.name || ': ' || (pg_catalog.xpath('/row/found/text()', pg_catalog.query_to_xml(
      pg_catalog.format($q$select count(*) || ' rows ' || pg_catalog.md5(coalesce(pg_catalog.string_agg(x::text, '|' order by x::text), '')) as found from %I.%I x$q$, t.part, t.tablename), false, true, '')))[1]::text
    from (select schemaname as part, tablename, schemaname || '.' || tablename as name from pg_catalog.pg_tables
          where schemaname in ('public', 'private') or (schemaname, tablename) in (('auth', 'users'), ('auth', 'identities'))) t
  union all select 'right ' || name || ': ' || case when (r).grantee = 0 then 'everybody' else pg_catalog.pg_get_userbyid((r).grantee)::text end || ' ' || (r).privilege_type || case when (r).is_grantable then ' and give it on' else '' end from rights
  union all select 'table ' || name || ': owner ' || pg_catalog.pg_get_userbyid(relowner)::text || ', row rules ' || relrowsecurity || ' ' || relforcerowsecurity from things where relkind in ('r', 'v')
  union all select 'column ' || t.name || '.' || a.attname || ': ' || pg_catalog.format_type(a.atttypid, a.atttypmod) || ' ' || a.attnotnull || ' ' || coalesce(pg_catalog.pg_get_expr(d.adbin, d.adrelid), '')
    from things t join pg_catalog.pg_attribute a on a.attrelid = t.oid and a.attnum > 0 and not a.attisdropped left join pg_catalog.pg_attrdef d on d.adrelid = t.oid and d.adnum = a.attnum where t.relkind = 'r'
  union all select 'rule ' || schemaname || '.' || tablename || ' ' || policyname || ': ' || permissive || ' ' || cmd || ' ' || roles::text || ' using ' || coalesce(qual, '') || ' check ' || coalesce(with_check, '') from pg_catalog.pg_policies where schemaname in ('public', 'private')
  union all select 'limit ' || t.name || ' ' || k.conname || ': ' || pg_catalog.pg_get_constraintdef(k.oid) from things t join pg_catalog.pg_constraint k on k.conrelid = t.oid
  union all select 'index ' || pg_catalog.pg_get_indexdef(i.indexrelid) from things t join pg_catalog.pg_index i on i.indrelid = t.oid
  union all select 'trigger ' || pg_catalog.pg_get_triggerdef(g.oid) || ' ' || g.tgenabled::text from things t join pg_catalog.pg_trigger g on g.tgrelid = t.oid and not g.tgisinternal
  union all select 'function ' || name || ': ' || pg_catalog.pg_get_userbyid(proowner)::text || ' ' || pg_catalog.md5(pg_catalog.pg_get_functiondef(oid)) from functions
  union all select 'choice ' || p.name || '.' || y.typname || ': ' || pg_catalog.string_agg(e.enumlabel, ', ' order by e.enumsortorder) from pg_catalog.pg_type y join parts p on p.oid = y.typnamespace join pg_catalog.pg_enum e on e.enumtypid = y.oid group by p.name, y.typname
)
select line from lines order by line collate "C";
