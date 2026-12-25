-- Optional: the bracketed placeholder entries. Run after schema.sql. Safe to run again.
-- The 1970 dates only keep the order.
insert into public.posts (slug, title, tags, label, summary, tech, event_date, status) values
  ('place-4', '[PLACE 4]', array['adventure'], '[MONTH YEAR]', '[One line about the trip]', '{}', '1970-01-04', 'published'),
  ('place-3', '[PLACE 3]', array['adventure'], '[MONTH YEAR]', '[One line about the trip]', '{}', '1970-01-03', 'published'),
  ('place-2', '[PLACE 2]', array['adventure'], '[MONTH YEAR]', '[One line about the trip]', '{}', '1970-01-02', 'published'),
  ('place-1', '[PLACE 1]', array['adventure'], '[MONTH YEAR]', '[One line about the trip]', '{}', '1970-01-01', 'published'),
  ('post-tagged-learning-2', '[POST TAGGED LEARNING 2]', array['learning'], 'BLOG POST · [DATE]', 'Added from the blog', '{}', '1970-01-10', 'published'),
  ('post-tagged-learning-1', '[POST TAGGED LEARNING 1]', array['learning'], 'BLOG POST · [DATE]', 'Added from the blog', '{}', '1970-01-09', 'published'),
  ('topic-you-taught-yourself', '[TOPIC YOU TAUGHT YOURSELF]', array['learning'], 'SELF-TAUGHT · [YEAR]', '[Where you learned it]', '{}', '1970-01-08', 'published'),
  ('msc-course-university', '[MSC COURSE, UNIVERSITY]', array['learning'], 'MSC · [YEARS]', '[What you went deep on]', '{}', '1970-01-07', 'published'),
  ('role-company', '[ROLE, COMPANY]', array['learning'], 'INTERNSHIP · [YEAR]', '[What real work taught you]', '{}', '1970-01-06', 'published'),
  ('degree-college', '[DEGREE, COLLEGE]', array['learning'], 'COLLEGE · [YEARS]', '[The biggest thing you learned]', '{}', '1970-01-05', 'published'),
  ('course-or-skill-1', '[COURSE OR SKILL 1]', array['learning'], '[WHERE, YEAR]', '', '{}', '1970-01-04', 'published'),
  ('course-or-skill-2', '[COURSE OR SKILL 2]', array['learning'], '[WHERE, YEAR]', '', '{}', '1970-01-03', 'published'),
  ('course-or-skill-3', '[COURSE OR SKILL 3]', array['learning'], '[WHERE, YEAR]', '', '{}', '1970-01-02', 'published'),
  ('course-or-skill-4', '[COURSE OR SKILL 4]', array['learning'], '[WHERE, YEAR]', '', '{}', '1970-01-01', 'published'),
  ('work-project-1', '[WORK PROJECT 1]', array['work'], '[COMPANY] · [YEAR]', '[The result, in one line.]', array['[TECH]', '[TECH]', '[TECH]'], '1970-01-03', 'published'),
  ('work-project-2', '[WORK PROJECT 2]', array['work'], '[COMPANY] · [YEAR]', '[The result, in one line.]', array['[TECH]', '[TECH]', '[TECH]'], '1970-01-02', 'published'),
  ('work-project-3', '[WORK PROJECT 3]', array['work'], '[COMPANY] · [YEAR]', '[The result, in one line.]', array['[TECH]', '[TECH]', '[TECH]'], '1970-01-01', 'published'),
  ('personal-project-1', '[PERSONAL PROJECT 1]', array['personal'], '[YEAR]', '[The result, in one line.]', array['[TECH]', '[TECH]', '[TECH]'], '1970-01-03', 'published'),
  ('personal-project-2', '[PERSONAL PROJECT 2]', array['personal'], '[YEAR]', '[The result, in one line.]', array['[TECH]', '[TECH]', '[TECH]'], '1970-01-02', 'published'),
  ('personal-project-3', '[PERSONAL PROJECT 3]', array['personal'], '[YEAR]', '[The result, in one line.]', array['[TECH]', '[TECH]', '[TECH]'], '1970-01-01', 'published'),
  ('achievement-1', '[ACHIEVEMENT 1]', array['achievement'], '[YEAR]', '', '{}', '1970-01-04', 'published'),
  ('achievement-2', '[ACHIEVEMENT 2]', array['achievement'], '[YEAR]', '', '{}', '1970-01-03', 'published'),
  ('achievement-3', '[ACHIEVEMENT 3]', array['achievement'], '[YEAR]', '', '{}', '1970-01-02', 'published'),
  ('achievement-4', '[ACHIEVEMENT 4]', array['achievement'], '[YEAR]', '', '{}', '1970-01-01', 'published')
on conflict (slug) do nothing;
