# SocialGO — GitHub Pages starter + Admin content tool

This project is a responsive front-end prototype for a video-sharing and social community platform. It uses plain HTML, CSS, and JavaScript and can be published on GitHub Pages without a build step.

## Files

- `index.html` — SocialGO website
- `styles.css` — website styling
- `app.js` — demo interactions and published video loading
- `admin.html` — content manager page (`/admin.html`)
- `admin.js` — admin page actions and JSON export/import
- `content.json` — public video library read by the home page
- `assets/favicon.svg` — SocialGO favicon

## Publish on GitHub Pages

1. Upload **all files and folders inside this project** to the repository root. Keep the files together as shown above.
2. Commit the files to the `main` branch.
3. Open **Settings → Pages**.
4. Under Build and deployment, choose **Deploy from a branch**, select `main` and `/ (root)`, then Save.
5. Open the website URL shown by GitHub.
6. The content manager URL is `https://YOUR-USERNAME.github.io/YOUR-REPOSITORY/admin.html`.

## Add videos using the admin page

1. Open `/admin.html` on your published website.
2. Fill in the video title, creator, category, source type, video link, and optional thumbnail/description.
3. Click **Add to library**.
4. Click **Download content.json**.
5. Open your GitHub repository and choose **Add file → Upload files**.
6. Upload the newly downloaded `content.json` into the same repository root, replacing the old one, then click **Commit changes**.
7. After GitHub Pages updates, refresh the website. Videos from `content.json` will appear in the video grids and can be played using the configured source.

Supported sources:
- YouTube watch links (embedding must be allowed).
- Google Drive file links (set General access to “Anyone with the link” and Viewer; the website uses Drive's preview player).
- Public direct HTTPS video URLs ending in `.mp4`, `.webm`, `.ogg`, or `.mov`.

## Important limitations

- GitHub Pages is static hosting. The admin page creates a downloadable `content.json`; it cannot write files to GitHub or publish changes automatically. You must upload and commit the JSON file yourself.
- This admin page is not protected by a real administrator login. Do not place secrets or private controls in client-side files. Anyone can open the page and generate their own JSON file, but cannot change your GitHub repository without repository access.
- The video list in `content.json` is public. Do not place private or restricted links in it.
- Frontend uploads, likes, follows, and chat in this starter are browser-local demos. They are not shared between users.
- Real accounts, shared uploads, real-time messaging, secure admin roles, moderation, and scalable video streaming require a backend and storage service. Do not describe this starter as a production social network yet.
