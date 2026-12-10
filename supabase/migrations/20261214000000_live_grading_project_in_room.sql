-- A lecturer may only grade a project that is linked to their own room.
alter policy lg_lecturer on public.live_gradings
  using (lecturer_id = (select auth.uid()))
  with check (
    lecturer_id = (select auth.uid())
    and private.is_room_lecturer(room_id)
    and exists (select 1 from public.room_members rm where rm.room_id = live_gradings.room_id and rm.project_id = live_gradings.project_id)
  );
