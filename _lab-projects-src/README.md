# SPEED Lab Projects section (Research tab)

The "Projects" section at the top of the Research tab is the SPEED Lab website's
own Projects page component (speedlab-git/Lab-Website, `src/screens/ProjectsScreen.js`),
bundled into `assets/lab-projects/`. To refresh it after the lab site changes:

1. Clone `speedlab-git/Lab-Website` next to this folder as `../lab-website`, then run `npm ci` there.
2. From this folder, run `node build.mjs`, then `node css.mjs`.
3. Copy `out/*` into `assets/lab-projects/`. Keep `site.css`, which holds this site's adjustments.
