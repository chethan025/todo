-- Hidden projects are left out of the sidebar, dashboard and project pickers.
-- They are listed in a "Hidden" sidebar group (long-press "New project").
alter table projects add column if not exists hidden boolean not null default false;
