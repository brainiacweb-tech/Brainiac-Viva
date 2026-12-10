-- Students may change only their consent flags directly; joining (and the linked project) goes through join_room().
revoke insert, update on public.room_members from authenticated;
grant update (share_scores, share_transcripts) on public.room_members to authenticated;
