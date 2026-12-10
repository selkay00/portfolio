# Deploy on GitHub Pages

1. Create a GitHub repository and upload everything in this ZIP to its root (index.html must be at the top level, including the hidden `.nojekyll` file).
2. Settings → Pages → Deploy from a branch → `main` / root.
3. Your site opens at https://<user>.github.io/<repo>/ . It uses relative paths and hash links, so it works in a sub-folder.
4. Your Edit Mode data is stored per web address. On the new address it starts empty: restore it from a backup (see MISSING-ASSETS.md), then use Edit Mode → Save & publish → Publish to GitHub (repository `<user>/<repo>`, branch `main`, token with Contents: Read and write) to make photos and the CV visible to everyone.
