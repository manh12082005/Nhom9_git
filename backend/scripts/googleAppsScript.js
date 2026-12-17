/**
 * Copy this file into a Google Apps Script project.
 * Set Script Property SCRIPT_SHARED_SECRET to the same random value used by
 * GOOGLE_APPS_SCRIPT_SECRET on the backend.
 */
function doPost(e) {
  try {
    const payload = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    const expectedSecret = PropertiesService
      .getScriptProperties()
      .getProperty("SCRIPT_SHARED_SECRET");

    if (!expectedSecret || payload.secret !== expectedSecret) {
      return jsonResponse({ ok: false, error: "unauthorized" });
    }

    const to = String(payload.to || "").trim();
    const subject = String(payload.subject || "").trim();
    const text = String(payload.text || "");
    const html = String(payload.html || "");
    if (!to || !subject || (!text && !html) || subject.length > 200) {
      return jsonResponse({ ok: false, error: "invalid_request" });
    }

    MailApp.sendEmail({
      to: to,
      subject: subject,
      body: text || "Bloomify verification code",
      htmlBody: html || undefined,
      name: "Bloomify"
    });

    return jsonResponse({ ok: true });
  } catch (error) {
    console.error("OTP email send failed", error && error.message);
    return jsonResponse({ ok: false, error: "send_failed" });
  }
}

function jsonResponse(value) {
  return ContentService
    .createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}
