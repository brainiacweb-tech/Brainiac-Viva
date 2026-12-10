-- Scores are written only by the server (service role) so students can't forge what lecturers see.
drop policy if exists verdicts_own on public.verdicts;
create policy verdicts_own_read on public.verdicts for select to authenticated using (private.owns_session(session_id));
revoke insert, update, delete on public.verdicts from authenticated;

revoke insert, update on public.turns from authenticated;
grant insert (session_id, idx, speaker, reaction, question, target_area, follow_up, addressed_to) on public.turns to authenticated;
grant update (answer, answer_seconds, skipped) on public.turns to authenticated;
