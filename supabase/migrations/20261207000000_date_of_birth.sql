-- Onboarding asks for date of birth instead of age. The app works out the age
-- from it (so it stays current) and still saves `age` alongside it, so anything
-- reading `age` keeps working. Accounts from before this have only `age` until
-- they add a date of birth on the Profile page.
alter table public.user_health_profiles
  add column if not exists date_of_birth date;
