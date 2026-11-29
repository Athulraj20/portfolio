# Mist Blue portfolio

A static portfolio for Athulraj R. GitHub Pages serves the site directly from this folder. The portfolio uses plain HTML, CSS and JavaScript.

## Publish on GitHub Pages

1. Create or choose the GitHub repository for this portfolio. The contents of this folder go in the repository root, including `.nojekyll`.
2. In **Settings → Pages → Build and deployment**, select **Deploy from a branch** and choose **main** and **/ (root)**. If you use another branch, select that branch and use it in the admin editor.
3. Open the published URL displayed in **Settings → Pages**.

The public CV includes the contact email and professional profile links. Replace `assets/Athul_Raj_CV.pdf` to update it.

[GitHub Pages publishing documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Update the portfolio

1. Open the [portfolio admin editor](https://athulraj20.github.io/portfolio/admin.html) directly.
2. Use a GitHub [fine-grained token](https://github.com/settings/personal-access-tokens/new) scoped to the portfolio repository. Grant **Contents → Read and write**. GitHub checks the connected account’s repository permissions. The token stays in the current page’s memory.
3. Connect to the repository and publishing branch. Edit the profile, experience or projects. **Add project** starts an upcoming project. Upcoming projects are visible in their own homepage section after publishing. Change the status to **Published** to move the project into the chosen homepage section.
4. Select **Publish changes**. GitHub commits the update, then Pages rebuilds the site. Leave an existing project’s URL slug unchanged to preserve its shared link.

Use a repository asset path such as `assets/report.webp` for a report preview after uploading the image to that folder in GitHub. An HTTPS image URL also works. Use **Download content JSON** to back up your edits or upload a revised `content.json` through GitHub. If other edits reached GitHub while you worked, the editor uses the file version from your connection and GitHub rejects a conflicting write. Export your changes, reconnect, and reapply the relevant edits.

## Preview locally

Run `python -m http.server 8000` from this folder and open `http://localhost:8000/`. The local admin editor also supports editing and exporting content without a connection.
