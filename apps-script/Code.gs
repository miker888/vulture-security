/**
 * Vulture Security website inquiries -> info@vulturesecurity.ca
 *
 * The contact form and the risk assessment form on vulturesecurity.ca post
 * here. Each inquiry is emailed to info@vulturesecurity.ca. Hitting Reply on
 * the email goes straight to the visitor.
 *
 * Setup (once):
 *   1. script.google.com > New project. Name it "Vulture Website Inquiries".
 *   2. Replace everything in Code.gs with this file. Save.
 *   3. Pick sendTestEmail in the function menu > Run > Review permissions >
 *      choose your account > Allow. A test email arrives at info@.
 *   4. Deploy > New deployment > type Web app.
 *      Execute as: Me. Who has access: Anyone. Deploy.
 *   5. Copy the Web app URL (ends in /exec) and add it to the website.
 *
 * Changing this code later: Deploy > Manage deployments > edit (pencil) >
 * Version: New version > Deploy. The /exec URL stays the same.
 */

const RECIPIENT = 'info@vulturesecurity.ca';
const SENDER_NAME = 'Vulture Security Website';
const SITE = 'vulture-security';
const MAX_EMAILS_PER_HOUR = 30; // flood guard; inquiries are still saved in Supabase
const EMAIL_RE = /^[^@\s<>",;]+@[^@\s<>",;]+\.[^@\s<>",;]+$/;

function doPost(e) {
  try {
    const data = JSON.parse((e && e.postData && e.postData.contents) || '{}');

    if (data.site !== SITE) return json_({ ok: false, error: 'unknown site' });
    if (data.website) return json_({ ok: true }); // honeypot: bots fill this, people never see it

    const name = text_(data.name, 200);
    const email = text_(data.email, 320);
    const phone = text_(data.phone, 40);
    const interest = text_(data.interest, 120) || 'General enquiry';
    const message = text_(data.message, 5000);
    const page = text_(data.page, 500);

    if (!name || !EMAIL_RE.test(email)) {
      return json_({ ok: false, error: 'name and a valid email are required' });
    }
    if (!underHourlyLimit_()) return json_({ ok: false, error: 'too many inquiries this hour' });
    if (MailApp.getRemainingDailyQuota() < 1) return json_({ ok: false, error: 'daily email quota used' });

    const isAssessment = interest === 'Free risk assessment';
    const shortName = name.replace(/\s+/g, ' ').slice(0, 80);
    const subject = (isAssessment ? 'Risk assessment request: ' : 'Website message: ') + shortName;
    const received = Utilities.formatDate(new Date(), 'America/Edmonton', "MMM d, yyyy 'at' h:mm a");

    const body = [
      isAssessment
        ? 'New free risk assessment request from vulturesecurity.ca.'
        : 'New message from the vulturesecurity.ca contact form.',
      '',
      'Name:   ' + name,
      'Email:  ' + email,
      'Phone:  ' + (phone || 'not given'),
      '',
      message || '(no message)',
      '',
      '----',
      'Received: ' + received + ' Calgary time',
      'Page: ' + (page || 'unknown'),
      'Hit Reply to answer ' + shortName + ' directly.',
    ].join('\n');

    MailApp.sendEmail({
      to: RECIPIENT,
      replyTo: email,
      name: SENDER_NAME,
      subject: subject,
      body: body, // plain text only, so nothing a visitor types can render as HTML
    });

    return json_({ ok: true });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'server error' });
  }
}

// Opening the /exec URL in a browser shows this, which confirms the deployment works.
function doGet() {
  return ContentService.createTextOutput('Vulture Security inquiry endpoint is running.');
}

// Run once from the editor to grant permission and send a test to info@.
function sendTestEmail() {
  const result = doPost({
    postData: {
      contents: JSON.stringify({
        site: SITE,
        name: 'Test Inquiry',
        email: RECIPIENT,
        phone: '',
        interest: 'General enquiry',
        message: 'Test from the Apps Script editor. Safe to ignore.',
        page: 'Apps Script editor',
      }),
    },
  });
  Logger.log(result.getContent());
}

function underHourlyLimit_() {
  const lock = LockService.getScriptLock();
  lock.waitLock(5000);
  try {
    const cache = CacheService.getScriptCache();
    const key = 'sent-' + Utilities.formatDate(new Date(), 'UTC', 'yyyyMMddHH');
    const count = Number(cache.get(key) || 0);
    if (count >= MAX_EMAILS_PER_HOUR) return false;
    cache.put(key, String(count + 1), 3600);
    return true;
  } finally {
    lock.releaseLock();
  }
}

function text_(value, max) {
  return (typeof value === 'string' ? value : '').trim().slice(0, max);
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
