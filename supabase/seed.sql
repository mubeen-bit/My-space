-- The 10 books. Run after schema.sql. Safe to run again: existing slugs are kept as they are.
-- Only the year is known: month and day just keep the order.
insert into public.posts (slug, title, tags, label, summary, tech, event_date, status) values
  ('show-your-work', 'Show Your Work!', array['book'], 'Austin Kleon', '', '{}', '2026-01-01', 'published'),
  ('shoe-dog', 'Shoe Dog', array['book'], 'Phil Knight', '', '{}', '2025-01-02', 'published'),
  ('the-10x-rule', 'The 10X Rule', array['book'], 'Grant Cardone', '', '{}', '2025-01-01', 'published'),
  ('steal-like-an-artist', 'Steal Like an Artist', array['book'], 'Austin Kleon', '', '{}', '2024-01-02', 'published'),
  ('tuesdays-with-morrie', 'Tuesdays with Morrie', array['book'], 'Mitch Albom', '', '{}', '2024-01-01', 'published'),
  ('the-psychology-of-money', 'The Psychology of Money', array['book'], 'Morgan Housel', '', '{}', '2023-01-03', 'published'),
  ('the-defining-decade', 'The Defining Decade', array['book'], 'Meg Jay', '', '{}', '2023-01-02', 'published'),
  ('the-subtle-art-of-not-giving-a-f-ck', 'The Subtle Art of Not Giving a F*ck', array['book'], 'Mark Manson', '', '{}', '2023-01-01', 'published'),
  ('how-to-win-friends-and-influence-people', 'How to Win Friends and Influence People', array['book'], 'Dale Carnegie', '', '{}', '2022-01-02', 'published'),
  ('the-alchemist', 'The Alchemist', array['book'], 'Paulo Coelho', 'My first book, a gift from my teacher.', '{}', '2022-01-01', 'published')
on conflict (slug) do nothing;
