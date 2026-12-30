# Host your own dashboard

[Home](../README.md) · [Training guide](GUIDE.md) · [Netlify configuration](../netlify.toml)

Hosting is optional. The generated page contains your handles and training
history. Keep it local if you want that information to stay private.
The public build needs no AI key.

## Publish from a fork

1. In your fork, edit `CF_HANDLE`, `LC_HANDLE` and `TARGET_RATING` in
   [netlify.toml](../netlify.toml). The GitHub workflow reads this file directly.
2. Set `ASCENT_LIVE_DATA_URL` to your Pages feed, usually
   `https://<owner>.github.io/<repo>/data.json`. Use your own URL so you
   receive updates for the correct profile.
3. In GitHub, choose **Settings → Pages → Source → GitHub Actions**. Enable
   workflows in the fork, then run [live-sync](../.github/workflows/sync.yml)
   from the Actions tab. Check that your published `data.json` shows your handles.
4. In Netlify, import the fork from GitHub and deploy with the repository
   settings. Check the **Live** indicator and profile on your site.

## How updates reach the dashboard

| Source | What changes | Schedule |
|---|---|---|
| [GitHub Actions](../.github/workflows/sync.yml) | Reuses the database cache, syncs results and publishes the dashboard on Pages when the fingerprint changes | Every five minutes, best effort. Code pushes and manual runs also publish. |
| [Dashboard](../ascent/web/app.js) | Checks Pages for newer data and offers a refresh when you have work in progress | Every five minutes |
| [Live function](../netlify/functions/live.mjs) | Updates recent solved marks before a full rebuild | Every two minutes while visible |
| [Netlify build](../netlify/build.sh) | Publishes new app code | On relevant pushes. [Docs-only changes are skipped](../netlify/ignore.sh) when a previous commit is available. |

Scheduled jobs can run late or skip a slot. Check your hosting plan for
build, bandwidth and function limits. Routine Pages updates require no new
Netlify deployment.

An optional [scheduled function](../netlify/functions/autobuild.mjs) can trigger
a full Netlify build when activity changes. For this, create a build hook under
**Build & deploy → Build hooks** and store its private URL in the Netlify
environment as `NETLIFY_BUILD_HOOK`. The default minimum interval is 72 hours.
Leave the hook unset to avoid these additional builds.

## Chat options

The [local guide and on-device AI](GUIDE.md#free-local-chat-options) work without
provider credentials.

### Optional self-hosted AI chat on Netlify

The downloaded HTML and GitHub Pages support **Copy for AI**. This copies
your question, training context and recent messages so you can review them
and paste into a chat of your choice.

The external provider integration is off by default and may incur charges.
To opt in, set the **build** variable `ASCENT_HOSTED_CHAT=1` and configure these **Netlify Functions**
environment variables in the Netlify UI and redeploy. Keep secrets out of
Git, the build environment, generated data and the dashboard.

| Variable | Value |
|---|---|
| `ASCENT_AI_KEY` | Your provider's API key |
| `ASCENT_AI_MODELS` | Comma-separated model IDs available to your account, in preferred order |
| `ASCENT_COACH_TOKEN` | A separate random private access code, at least 24 characters. Generate one with `openssl rand -hex 32` |
| `ASCENT_AI_BASE_URL` | Optional HTTPS API base, default `https://api.openai.com/v1`. Must support `/chat/completions`, system messages and `max_completion_tokens` |

Select **Hosted AI**, choose a model and enter only your coach access code.
The site keeps this code in memory. Anyone with that code can spend your
provider quota, so set usage limits and rotate the code if shared. The model
list is public. Change the list to use newer supported models.

Sending a message shares your question, up to eight recent messages, preferences,
training plan, quiz summary, check-ins, recent results and selected problem metadata with
the configured provider. AI replies are advisory, can be inaccurate, and
cannot edit your plan or results. The coach has no independent browsing access.
Use the Live control for updated results. For live rated contests, follow the
platform rules on external assistance.
