-- Lift the Nov 3 Tech/Marketing pause (20261103000000). Member, assignee,
-- priority and strike edits work again, and strike and hours-summary emails
-- reach Tech and Marketing members. The guard trigger stays in place as a
-- no-op, so pausing again is this one function returning true.
create or replace function public.department_workflows_paused()
returns boolean language sql stable as $$ select false $$;
