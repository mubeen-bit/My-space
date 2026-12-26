# Supabase setup

1. In the Supabase dashboard, open **SQL Editor**, paste all of `schema.sql` and run it.
2. Do the same with `seed.sql` (the 10 books). Optional: `seed-placeholders.sql` adds the bracketed placeholder entries. They are published, so visitors see them. Remove them later with:

   ```sql
   delete from public.posts where title like '[%';
   ```

3. Under **Authentication > Users**, choose **Add user > Create new user**, enter your email and a strong password, and tick **Auto Confirm User**.
4. Make that user an admin in the SQL Editor, with your own email in place of the example. It must return one row; no row means the email does not match or the user is already an admin.

   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'you@example.com'
   on conflict do nothing
   returning user_id;
   ```

5. In the **Authentication** settings (**Sign In / Providers**), turn off **Allow new users to sign up**.
6. Under **Project Settings > API Keys**, copy the **publishable** key (never the secret key) into `.env.local`, then restart the dev server:

   ```
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR-PUBLISHABLE-KEY
   ```

7. Optional: to post by chatting with Claude Code, Claude or ChatGPT, run `agent.sql` too, with your project URL in the line marked `EDIT THIS`, and follow [docs/agent.md](../docs/agent.md).

All these SQL files are safe to run again. The seeds skip slugs that already exist, so your edits are kept, but entries you deleted come back.
