# Hosting the app

The app is served by Firebase Hosting at `https://notivo.pp.ua`, from the same Google
Cloud project as the API (see `backend-deploy.md`). Hosting sends every `/api/**`
request to the Cloud Run service `api`, so the app and the API share one address:
the browser needs no CORS, and the API's cookies are first-party. Hosting forwards
only a cookie named `__session` to Cloud Run, so the API's session cookie must use
that name. See ADR-008 in `decisions.md` for why.

`firebase.json` holds the configuration. Every path that is not a file, such as
`/notes`, gets `index.html`, which the browser revalidates on every visit; the hashed
files in `/assets/` are cached for a year. So a deploy reaches users on their next page
load.

Every push to `main` that changes the app runs `.github/workflows/deploy.yml`. Its
`hosting` job verifies and builds the app, deploys it with the Firebase CLI as
`github-deploy`, and checks the page and `/api/health` on the project's `web.app`
address. `.github/workflows/pages.yml` republishes the old address (section 6) when
its page changes.

## 1. Domain

`notivo.pp.ua` is a free `.pp.ua` domain for private persons, registered at
[NIC.UA](https://nic.ua). The registry ties it to the owner's phone number and
delegates it only after the code from an SMS (or the Telegram bot `@ppuabot`) is
entered within five days. The owner's details are public in whois.

## 2. Firebase in the Google Cloud project

1. Open the [Firebase console](https://console.firebase.google.com), choose
   **Create a Firebase project → Add Firebase to a Google Cloud project**, and select
   the API's project. Google Analytics is not needed.
2. Open **Hosting → Get started** to create the default site,
   `<project-id>.web.app`. Skip the CLI steps the wizard shows; `firebase.json` is
   already in the repository.
3. In **Hosting → ⋮ → Release storage settings**, keep the last 10 releases, which
   stays far below the 10 GB of free storage.

## 3. Deploy permissions

Run from the repository root with the variables from `backend-deploy.md`:

```sh
DEPLOY_SA="github-deploy@$PROJECT_ID.iam.gserviceaccount.com"

for ROLE in roles/firebasehosting.admin roles/serviceusage.apiKeysViewer \
  roles/serviceusage.serviceUsageConsumer; do
  gcloud projects add-iam-policy-binding "$PROJECT_ID" \
    --member="serviceAccount:$DEPLOY_SA" --role="$ROLE"
done
```

The job reuses the GitHub variables of the API deploy; nothing new is needed.

## 4. Custom domain

1. In **Hosting → Add custom domain**, enter `notivo.pp.ua`. Firebase shows a TXT
   record that proves ownership, the A record of Hosting, and a TXT record for
   `_acme-challenge` that lets it issue the certificate before the A record is live.
2. Add `www.notivo.pp.ua` the same way and choose to redirect it to `notivo.pp.ua`.
   Its record is a CNAME to `<project-id>.web.app`.
3. In NIC.UA, switch the domain's name servers from parking to the NIC.UA DNS. Delete
   the records NIC.UA creates there (A for `@`, `www`, and `mail`, CNAME `ftp`, MX),
   which point to its parking server, then add the records from Firebase.
4. Firebase issues the certificate within 24 hours, usually within a few.

## 5. Supabase Auth

Until the Laravel API replaces Supabase, sign-up confirmation links must be allowed to
return to the new address. In **Authentication → URL Configuration**, set Site URL to
`https://notivo.pp.ua/` and add it to the redirect URLs.

## 6. The old GitHub Pages address

The app used to live at `https://maximzp83.github.io/myTodoApp/`. GitHub Pages now
serves only `pages-redirect/index.html`, also as `404.html`, which forwards every
visit to `notivo.pp.ua` and keeps the hash, so `#/notes` still arrives; the app turns it
into `/notes`.

The browser keeps local data per address. Tasks saved only in a browser on the old
address, from before accounts existed, would stay behind; none were left when the
address was retired.
