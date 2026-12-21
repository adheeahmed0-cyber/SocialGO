-- SocialGO starter backend. Run this entire file in Supabase → SQL Editor → New query.
-- This creates public profiles, videos, likes, comments, follows, and a public video bucket.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  display_name text not null default 'SocialGO member',
  bio text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.videos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 100),
  description text not null default '' check (char_length(description) <= 1000),
  category text not null default 'General',
  storage_path text not null,
  video_url text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.likes (
  video_id uuid not null references public.videos(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (video_id, user_id)
);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  video_id uuid not null references public.videos(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  content text not null check (char_length(content) between 1 and 500),
  created_at timestamptz not null default now()
);

create table if not exists public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  following_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  constraint no_self_follow check (follower_id <> following_id)
);

create index if not exists videos_user_created_idx on public.videos(user_id, created_at desc);
create index if not exists videos_created_idx on public.videos(created_at desc);
create index if not exists comments_video_created_idx on public.comments(video_id, created_at);
create index if not exists follows_following_idx on public.follows(following_id);

-- Create a profile automatically when a new auth account is created.
create or replace function public.handle_new_socialgo_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  base_name text;
  chosen_name text;
begin
  base_name := coalesce(nullif(new.raw_user_meta_data->>'display_name',''), split_part(coalesce(new.email,'member'),'@',1));
  chosen_name := left(regexp_replace(lower(base_name), '[^a-z0-9_]+', '', 'g'), 20) || '_' || substr(new.id::text,1,5);
  insert into public.profiles (id, username, display_name)
  values (new.id, chosen_name, left(base_name,40))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_socialgo on auth.users;
create trigger on_auth_user_created_socialgo
after insert on auth.users
for each row execute procedure public.handle_new_socialgo_user();

alter table public.profiles enable row level security;
alter table public.videos enable row level security;
alter table public.likes enable row level security;
alter table public.comments enable row level security;
alter table public.follows enable row level security;

drop policy if exists "Public profiles are viewable" on public.profiles;
create policy "Public profiles are viewable" on public.profiles for select using (true);
drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "Videos are publicly viewable" on public.videos;
create policy "Videos are publicly viewable" on public.videos for select using (true);
drop policy if exists "Signed-in users can publish videos as themselves" on public.videos;
create policy "Signed-in users can publish videos as themselves" on public.videos for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Creators can edit their own video rows" on public.videos;
create policy "Creators can edit their own video rows" on public.videos for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Creators can delete their own videos" on public.videos;
create policy "Creators can delete their own videos" on public.videos for delete to authenticated using (auth.uid() = user_id);

drop policy if exists "Likes are publicly viewable" on public.likes;
create policy "Likes are publicly viewable" on public.likes for select using (true);
drop policy if exists "Users can like as themselves" on public.likes;
create policy "Users can like as themselves" on public.likes for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Users can remove their own likes" on public.likes;
create policy "Users can remove their own likes" on public.likes for delete to authenticated using (auth.uid() = user_id);

drop policy if exists "Comments are publicly viewable" on public.comments;
create policy "Comments are publicly viewable" on public.comments for select using (true);
drop policy if exists "Users can comment as themselves" on public.comments;
create policy "Users can comment as themselves" on public.comments for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Users can delete their own comments" on public.comments;
create policy "Users can delete their own comments" on public.comments for delete to authenticated using (auth.uid() = user_id);

drop policy if exists "Follows are publicly viewable" on public.follows;
create policy "Follows are publicly viewable" on public.follows for select using (true);
drop policy if exists "Users can follow as themselves" on public.follows;
create policy "Users can follow as themselves" on public.follows for insert to authenticated with check (auth.uid() = follower_id and follower_id <> following_id);
drop policy if exists "Users can unfollow as themselves" on public.follows;
create policy "Users can unfollow as themselves" on public.follows for delete to authenticated using (auth.uid() = follower_id);

-- A public bucket lets visitors watch published videos. Only the file owner can upload/delete
-- inside their own UUID folder. Public video URLs are intentionally viewable by everyone.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('videos', 'videos', true, 52428800, array['video/mp4','video/webm','video/quicktime','video/x-matroska','video/ogg'])
on conflict (id) do update set public = true, file_size_limit = 52428800,
  allowed_mime_types = array['video/mp4','video/webm','video/quicktime','video/x-matroska','video/ogg'];

drop policy if exists "Public can watch SocialGO videos" on storage.objects;
create policy "Public can watch SocialGO videos" on storage.objects for select using (bucket_id = 'videos');
drop policy if exists "Members upload to their own folder" on storage.objects;
create policy "Members upload to their own folder" on storage.objects for insert to authenticated with check (bucket_id = 'videos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "Members delete from their own folder" on storage.objects;
create policy "Members delete from their own folder" on storage.objects for delete to authenticated using (bucket_id = 'videos' and (storage.foldername(name))[1] = auth.uid()::text);
