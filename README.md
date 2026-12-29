# Research portfolio: Dr Nimisingha Jacob Amakama

A plain HTML website. There is nothing to install or build.

## Publish on GitHub Pages

1. Sign in to GitHub and create a new **public** repository named `YOUR-USERNAME.github.io`, using your own GitHub username.
2. Choose **Add file**, then **Upload files**. Drag in everything inside this folder, including the `assets` folder, and commit.
3. Open **Settings**, then **Pages**. Under **Branch**, pick `main` and `/ (root)`, then save.
4. After a few minutes the site is live at `https://YOUR-USERNAME.github.io`.

`.nojekyll` is an optional hidden file. The site works without it.

## Update the site

- **Text:** edit `index.html`. On GitHub, open the file and click the pencil icon.
- **Publications:** `publications.html` updates itself. On each visit it asks OpenAlex for works linked to ORCID 0000-0001-9172-2866, refreshes citation counts and adds new works that have a DOI (2026 onwards). To add something by hand, copy one `<li>` block. To hide an automatic entry, add its DOI to `HIDE` in `assets/publications.js`.
- **Selected publications** on the home page are edited by hand in `index.html`.
- **Photo:** replace `assets/portrait.jpg`, keeping the same file name.
- **Colours:** edit the values at the top of `assets/style.css`.
- **Simulation:** `assets/simulation.js`. It is a simplified illustration, not the published NetLogo model.

The Barlow typeface is included under the SIL Open Font License (`assets/fonts/LICENSE.txt`).
