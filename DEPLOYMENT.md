# No-cost demo deployment

The demo uses a Cloudflare Worker for the frontend, a Render Free Python web service for the FastAPI backend, and a Neon Free Postgres database. The Render Blueprint at `render.yaml` creates only a `plan: free` API service; it does not create a paid database, persistent disk, or other Render service.

## Free plan limits

- Render Free web services sleep after 15 minutes without traffic and can take about a minute to wake. A free service has an ephemeral filesystem, so uploaded documents are stored in Postgres rather than on the service disk. [Render Free service limits](https://render.com/docs/free)
- Neon Free currently includes 1 GB database storage and 100 compute-hours per project per month. Keep the Neon project on Free; when its included usage is exhausted, requests can stop working until the quota resets. [Neon Free plan limits](https://github.com/neondatabase/website/blob/main/content/faqs/free-plan-limits-and-quotas.md)
- This is a demo stack, not a production or clinical records service. Use fictional data only.

## Setup

1. Create a Neon project on its **Free** plan. Copy its pooled Postgres connection string and keep it private.
2. Deploy the frontend Worker using the commands below. Save the exact `workers.dev` URL shown after deployment; it is needed for reset links and CORS.
3. In Brevo, verify the sender address and create a free API key. Free currently allows 300 email sends per day. Render Free blocks SMTP ports, so password-reset delivery uses Brevo's HTTPS API. [Brevo Free limits](https://help.brevo.com/hc/en-us/articles/208580669-FAQs-What-are-the-limits-of-the-Free-plan) [Render SMTP restriction](https://render.com/changelog/free-web-services-will-no-longer-allow-outbound-traffic-to-smtp-ports)
4. In Cloudflare Workers AI, create an API token limited to Workers AI access and copy the Account ID. In Render, create a Blueprint from this repository using `render.yaml`. Select **Free** if asked. Enter the Neon connection string, Brevo key, Cloudflare account ID/token, and the Worker URL for `FRONTEND_URL` and `CORS_ORIGINS`. The Blueprint generates backend signing secrets.

```powershell
cd frontend
npm exec --yes --package=node@22.23.0 -- cf build
npm exec --yes --package=node@22.23.0 -- cf deploy --provision=false
```

The Cloudflare Worker Free plan has a 100,000-request daily limit and 10 ms CPU limit per request. Do not upgrade the account to a paid Workers plan. [Cloudflare Worker limits](https://developers.cloudflare.com/workers/platform/limits/)

## AI and email

Password-reset emails require a verified Brevo sender and a Brevo API key stored directly in Render's secret settings. Never put provider keys in the repository or chat. The existing OpenAI integration is optional and may incur charges; do not configure an OpenAI key for a $0 demo. To enable AI without using OpenAI, set `AI_PROVIDER=cloudflare` in Render and add `CLOUDFLARE_ACCOUNT_ID` and a scoped Workers AI API token there. Workers AI has a 10,000-Neuron daily free allocation; usage beyond that is available only on Cloudflare's paid Workers plan, so leave the account on Free. [Workers AI free allocation](https://developers.cloudflare.com/workers-ai/platform/pricing/) The configured Gemma model is included in Cloudflare's free Workers AI model list. [Model details](https://developers.cloudflare.com/workers-ai/models/gemma-4-26b-a4b-it/) [Free model availability](https://developers.cloudflare.com/changelog/post/2026-07-28-models-require-workers-paid/)

## Local Docker setup

For local development or self-hosting, use the sample environment files and run:

```text
docker compose -f docker-compose.prod.yml build
docker compose -f docker-compose.prod.yml up -d
```

## Production readiness

Free demo services do not include the persistence, backups, service guarantees, privacy review, or operational controls needed for real health information. Before production use, select suitable paid infrastructure, configure managed secrets and backups, review privacy and security obligations, test recovery, and run the frontend/backend verification suites.
