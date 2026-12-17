# Send Bloomify OTP through Google Apps Script

This provider sends OTP email from Render to a Google Apps Script Web App over HTTPS. Gmail SMTP is not used on this path.

## Create the Apps Script Web App

1. Open [script.google.com](https://script.google.com/) and create a new project.
2. Replace the editor contents with `backend/scripts/googleAppsScript.js` from this repository.
3. In **Project Settings → Script Properties**, add `SCRIPT_SHARED_SECRET` with a long random value. Keep it private.
4. Choose **Deploy → New deployment → Web app**.
5. Set **Execute as** to your Google account and **Who has access** to **Anyone**, then deploy and authorize the script to send mail.
6. Copy the deployed Web App URL ending in `/exec`. Do not use the editor URL or a `/dev` test URL.

The Web App must be reachable without an interactive Google sign-in because Render calls it as a server. The shared secret in each POST protects the send operation.

## Configure the backend

Set these variables in local `backend/.env` and in **Render → backend service → Environment**:

```env
EMAIL_PROVIDER=google_apps_script
GOOGLE_APPS_SCRIPT_URL=https://script.google.com/macros/s/DEPLOYMENT_ID/exec
GOOGLE_APPS_SCRIPT_SECRET=the-same-random-value-as-SCRIPT_SHARED_SECRET
```

Save the Render environment and deploy/restart the backend. SMTP variables may remain configured, but this provider does not use them. Apps Script sends from the Google account that owns the deployment; `EMAIL_FROM` and `SMTP_FROM` do not change the sender for this provider.

## Verify sending

Try one OTP from Bloomify and check **Apps Script → Executions** if delivery fails. Apps Script and Gmail have daily sending quotas, and Google may restrict accounts that send too much. Do not publish the shared secret or commit it to Git. When changing the Apps Script code, create a new deployment version so the `/exec` deployment uses the update.
