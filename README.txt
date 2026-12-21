SOCIALGO — REAL BACKEND STARTER
================================

This replaces the fake demo feed with real user accounts and real public posts.
Features included:
- Email/password sign up and login
- Public creator profiles and profile editing
- Upload and publish videos to cloud storage
- Public video feed and Following feed
- Likes, comments and follow/unfollow
- Search by title, description, category or creator
- Delete your own videos
- Responsive desktop and mobile layout
- No fake creators, sample messages or demo videos

IMPORTANT
---------
GitHub Pages hosts the website files only. Supabase is the separate backend for
accounts, database and video storage. You must connect your own Supabase project
before real signups, uploads, likes, comments and follows can work.

SETUP — DO THESE STEPS IN ORDER
-------------------------------
1) Create a free Supabase project
   - Open https://supabase.com/ and create an account / sign in.
   - Create a new project. Save the database password somewhere private.
   - Wait until the project has finished provisioning.

2) Create the SocialGO database and storage bucket
   - Open your Supabase project.
   - Open SQL Editor → New query.
   - Open the file supabase_setup.sql from this package.
   - Copy all its contents into the SQL Editor and click Run.
   - It creates the tables, security policies and the public "videos" bucket.

3) Connect this website to your Supabase project
   - In Supabase open Project Settings → API.
   - Copy the Project URL.
   - Copy the Publishable key (or legacy anon/public key).
   - Open config.js in this package.
   - Replace PASTE_YOUR_SUPABASE_PROJECT_URL_HERE with your Project URL.
   - Replace PASTE_YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY_HERE with your public key.
   - Save config.js.
   - NEVER paste a service_role key or secret key into this website.

4) Set the website address for email confirmation
   - In Supabase open Authentication → URL Configuration.
   - Set Site URL to:
     https://adheeahmed0-cyber.github.io/SocialGO/
   - Add this same address to the Redirect URLs list.
   - Save the settings.
   - New members may need to confirm their email before logging in. Check the
     confirmation email after creating an account.

5) Upload the files to your existing GitHub repository
   - Open your repository: https://github.com/adheeahmed0-cyber/SocialGO
   - Open the repository's main/root file list.
   - Upload these files from this package to the ROOT of the repository:
       index.html
       styles.css
       app.js
       config.js       (the one you edited in step 3)
       supabase_setup.sql
       README.txt
   - If GitHub asks whether to replace the existing index.html, choose replace.
   - Commit the changes to the main branch.
   - Keep GitHub Pages set to main branch and /(root).
   - Leave Custom domain EMPTY. You do not need to buy a domain.

6) Test the site
   - Open https://adheeahmed0-cyber.github.io/SocialGO/
   - Click Log in → Create an account.
   - Confirm your email if Supabase asks you to.
   - Log in, click Create, choose a video, add a title, and publish.
   - Open the site in another browser/private window to check that the post is public.

FREE-PLAN LIMITS / PRIVACY
-------------------------
- The code limits each uploaded video to 50 MB. Supabase Free currently has a
  maximum file-size setting of 50 MB and 1 GB of file storage.
- Free-plan projects can pause after one week of inactivity. Video views also
  use bandwidth, so this is a starter setup, not unlimited video hosting.
- Published videos and public profiles are visible to anyone who visits the site.
  Do not upload private, personal or copyrighted videos without permission.
- The public Supabase publishable/anon key is intended for browser use; the SQL
  Row Level Security rules protect the data. Never expose a secret/service key.

WHAT IS NOT INCLUDED YET
------------------------
Private direct messages, live streaming, playlists, video transcoding, content
moderation tools and an admin dashboard are not included in this starter build.
They need additional backend work and safeguards.
