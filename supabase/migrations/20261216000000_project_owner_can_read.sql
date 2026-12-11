-- Creating a project inserts the row and reads it back (insert ... returning id). The read-back is checked against
-- projects_member_read, but the owner only becomes a member through the add_owner_as_member AFTER INSERT trigger,
-- which that check cannot see yet, so every insert failed with "new row violates row-level security policy".
-- The owner can always read their own project.
alter policy projects_member_read on public.projects using (
  owner_id = (select auth.uid())
  or private.is_project_member(id)
  or private.lecturer_can_see_project(id)
  or private.is_admin()
);
