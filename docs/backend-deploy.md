# Deploying the API

The Laravel API in `backend/` runs on Google Cloud Run with a Neon PostgreSQL database.
Both fit their free tiers for this app; Cloud Run needs a billing account with a card,
and the service is limited to one instance so a traffic spike cannot run up a bill.
See ADR-007 in `decisions.md` for why.

Once the steps below are done, every push to `main` that changes `backend/` runs
`.github/workflows/backend.yml`: it checks the code, builds the image, runs migrations,
deploys, and calls `/api/health` on the new revision.

## 1. Neon database

1. Create a project at [Neon](https://console.neon.tech): PostgreSQL 18, region
   **AWS Europe Central 1 (Frankfurt)**, close to the Cloud Run region below.
2. Copy the connection string of the default branch from **Connect**. Turn
   **Connection pooling** off: with a single instance the API needs few connections,
   and a direct connection avoids pooler limits on prepared statements.
   It looks like `postgresql://user:password@ep-….eu-central-1.aws.neon.tech/neondb?sslmode=require`.

## 2. Google Cloud project

Install the [Google Cloud CLI](https://cloud.google.com/sdk/docs/install)
(`brew install --cask gcloud-cli` on macOS) and sign in with `gcloud auth login`.
Then run the commands from the repository root, with your own project ID:

```sh
PROJECT_ID=todo-api-12345      # globally unique, lowercase
REGION=europe-west1            # Belgium: lowest Cloud Run prices and free tier
REPO=Maximzp83/myTodoApp

gcloud projects create "$PROJECT_ID"
gcloud config set project "$PROJECT_ID"
gcloud billing accounts list
gcloud billing projects link "$PROJECT_ID" --billing-account=XXXXXX-XXXXXX-XXXXXX

gcloud services enable run.googleapis.com artifactregistry.googleapis.com \
  secretmanager.googleapis.com iamcredentials.googleapis.com
```

In **Billing → Budgets & alerts**, create a budget of 1 USD for this project with alerts
at 50% and 100%. A budget only sends email; the one-instance limit is what caps usage.

## 3. Image registry

The free tier stores 0.5 GB; each image is about 110 MB compressed, so keep the three
latest (the deploy job builds without provenance attestations, so one deploy is one version):

```sh
gcloud artifacts repositories create todo --repository-format=docker --location="$REGION"

cat > /tmp/cleanup-policy.json <<'EOF'
[
  { "name": "keep-newest", "action": { "type": "Keep" }, "mostRecentVersions": { "keepCount": 3 } },
  { "name": "delete-rest", "action": { "type": "Delete" }, "condition": { "tagState": "any" } }
]
EOF
gcloud artifacts repositories set-cleanup-policies todo --location="$REGION" \
  --policy=/tmp/cleanup-policy.json --no-dry-run
```

## 4. Secrets

Both secrets are kept in one region, which stays within the free tier. Neither value is
printed: the key goes straight from Laravel into Secret Manager, and the connection
string is pasted at a hidden prompt. Run this in your own terminal, not in a shared or
recorded session:

```sh
docker compose -f backend/compose.yaml exec -T app php artisan key:generate --show \
  | tr -d '\n' \
  | gcloud secrets create api-app-key --replication-policy=user-managed \
      --locations="$REGION" --data-file=-

read -rs DB_URL   # paste the Neon connection string, then press Enter
printf '%s' "$DB_URL" \
  | gcloud secrets create api-db-url --replication-policy=user-managed \
      --locations="$REGION" --data-file=-
unset DB_URL
```

## 5. Service accounts

`api-runtime` is the identity of the running API; `github-deploy` is used by GitHub Actions.

```sh
gcloud iam service-accounts create api-runtime
gcloud iam service-accounts create github-deploy
RUNTIME_SA="api-runtime@$PROJECT_ID.iam.gserviceaccount.com"
DEPLOY_SA="github-deploy@$PROJECT_ID.iam.gserviceaccount.com"

for SECRET in api-app-key api-db-url; do
  gcloud secrets add-iam-policy-binding "$SECRET" \
    --member="serviceAccount:$RUNTIME_SA" --role=roles/secretmanager.secretAccessor
done
# The deploy job reads the connection string to run migrations.
gcloud secrets add-iam-policy-binding api-db-url \
  --member="serviceAccount:$DEPLOY_SA" --role=roles/secretmanager.secretAccessor

gcloud projects add-iam-policy-binding "$PROJECT_ID" \
  --member="serviceAccount:$DEPLOY_SA" --role=roles/run.admin
gcloud artifacts repositories add-iam-policy-binding todo --location="$REGION" \
  --member="serviceAccount:$DEPLOY_SA" --role=roles/artifactregistry.writer
gcloud iam service-accounts add-iam-policy-binding "$RUNTIME_SA" \
  --member="serviceAccount:$DEPLOY_SA" --role=roles/iam.serviceAccountUser
```

## 6. Sign-in from GitHub Actions without keys

Workload Identity Federation lets only this repository act as `github-deploy`:

```sh
gcloud iam workload-identity-pools create github --location=global --display-name=GitHub
gcloud iam workload-identity-pools providers create-oidc todo-repo \
  --location=global --workload-identity-pool=github \
  --issuer-uri=https://token.actions.githubusercontent.com \
  --attribute-mapping="google.subject=assertion.sub,attribute.repository=assertion.repository" \
  --attribute-condition="assertion.repository=='$REPO'"

PROJECT_NUMBER="$(gcloud projects describe "$PROJECT_ID" --format='value(projectNumber)')"
POOL="projects/$PROJECT_NUMBER/locations/global/workloadIdentityPools/github"
gcloud iam service-accounts add-iam-policy-binding "$DEPLOY_SA" \
  --role=roles/iam.workloadIdentityUser \
  --member="principalSet://iam.googleapis.com/$POOL/attribute.repository/$REPO"
```

## 7. GitHub variables

The deploy job runs only when `GCP_PROJECT_ID` is set:

```sh
gh variable set GCP_REGION --body "$REGION"
gh variable set GCP_WORKLOAD_IDENTITY_PROVIDER --body "$POOL/providers/todo-repo"
gh variable set GCP_DEPLOY_SERVICE_ACCOUNT --body "$DEPLOY_SA"
gh variable set GCP_RUNTIME_SERVICE_ACCOUNT --body "$RUNTIME_SA"
gh variable set GCP_PROJECT_ID --body "$PROJECT_ID"
```

The deploy job sets `APP_URL` to the app's address, `https://notivo.pp.ua`: links in
emails lead there, and Firebase Hosting forwards them to the API (see `hosting.md`).

Then run **Actions → Backend → Run workflow** on `main`, or push a change to `backend/`.
The last step prints the health answer of the deployed API:
`{"status":"ok","database":"ok"}`. The first request after an idle period takes a few
seconds longer while Cloud Run starts the container and Neon wakes the database.

## 8. Mail

The API sends confirmation emails from a Gmail account of its own, through Gmail's
SMTP server with an app password (ADR-011). The deploy job reads the address from the
repository variable `MAIL_ADDRESS`, which keeps it out of this public repository, and
the app password from the secret `api-mail-password`. It fails while either is
missing.

1. Create a Gmail account for the app. Do not use a personal one: everyone who
   registers sees the address.
2. In that account, turn on 2-Step Verification (Google Account → Security), then
   create an app password at https://myaccount.google.com/apppasswords.
3. Create the secret and let the API read it:

   ```sh
   gcloud secrets create api-mail-password --replication-policy=user-managed \
     --locations="$REGION"
   gcloud secrets add-iam-policy-binding api-mail-password \
     --member="serviceAccount:$RUNTIME_SA" --role=roles/secretmanager.secretAccessor
   ```

4. In your own terminal, store the app password without showing it, and set the
   address:

   ```sh
   read -rs MAIL_PASSWORD   # paste the app password, then press Enter
   printf '%s' "${MAIL_PASSWORD// /}" \
     | gcloud secrets versions add api-mail-password --data-file=-
   unset MAIL_PASSWORD
   gh variable set MAIL_ADDRESS --body "the-app@gmail.com"
   ```

A new password or address takes effect with the next deploy. Gmail sends up to about
500 emails a day from one account.
