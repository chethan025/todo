-- Lighter task lists (less egress): lists load a short preview of the
-- description and its checklist counts instead of the whole description,
-- which is fetched only when a task is opened.

-- Checklist progress in Markdown, like checklistProgress() in
-- src/lib/markdown.js: {done, total} over the outermost "- [ ]" items,
-- skipping code blocks. null if there are none.
create or replace function public.checklist_counts(t text) returns int[]
language plpgsql immutable as $$
declare
  line text;
  fence boolean := false;
  m text[];
  indents int[] := '{}';
  dones boolean[] := '{}';
  top int;
  d int := 0;
  n int := 0;
begin
  if t is null then return null; end if;
  foreach line in array string_to_array(t, E'\n') loop
    if line ~ '^\s*(```|~~~)' then fence := not fence; continue; end if;
    if fence then continue; end if;
    m := regexp_match(line, '^(\s*)(?:>\s*)*(?:[-*+]|\d+[.)])\s+\[( |x|X)\](?=\s|$)');
    if m is not null then
      indents := indents || length(replace(m[1], E'\t', '    '));
      dones := dones || (m[2] <> ' ');
    end if;
  end loop;
  if cardinality(indents) = 0 then return null; end if;
  select min(x) into top from unnest(indents) x;
  for i in 1 .. cardinality(indents) loop
    if indents[i] = top then
      n := n + 1;
      if dones[i] then d := d + 1; end if;
    end if;
  end loop;
  return array[d, n];
end;
$$;

alter table public.scheduled_tasks
  add column if not exists note_preview text generated always as (left(note, 280)) stored,
  add column if not exists checklist_done int generated always as ((public.checklist_counts(note))[1]) stored,
  add column if not exists checklist_total int generated always as ((public.checklist_counts(note))[2]) stored;
