/**
 * Adds an email to the MailerLite subscriber group.
 *
 * The subscribe forms POST { email } to /api/subscribe. The MailerLite key
 * lives only here, as a Netlify environment variable, so it never reaches
 * the browser.
 *
 * Env vars: MAILERLITE_API_KEY (required), MAILERLITE_GROUP_ID (optional,
 * defaults to the Blog Subscribers group).
 */
const MAILERLITE_API_KEY = process.env.MAILERLITE_API_KEY;
const MAILERLITE_GROUP_ID = process.env.MAILERLITE_GROUP_ID || '181258728256833207';

const jsonHeaders = { 'Content-Type': 'application/json' };

function reply(statusCode, payload) {
  return { statusCode, headers: jsonHeaders, body: JSON.stringify(payload) };
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return reply(405, { error: 'Method not allowed' });
  }
  if (!MAILERLITE_API_KEY) {
    return reply(500, { error: 'Subscribe is not configured' });
  }

  let email;
  try {
    email = String(JSON.parse(event.body || '{}').email || '').trim();
  } catch (e) {
    return reply(400, { error: 'Invalid request' });
  }
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return reply(400, { error: 'Please enter a valid email.' });
  }

  try {
    const res = await fetch('https://connect.mailerlite.com/api/subscribers', {
      method: 'POST',
      headers: {
        ...jsonHeaders,
        'Accept': 'application/json',
        'Authorization': `Bearer ${MAILERLITE_API_KEY}`
      },
      body: JSON.stringify({ email, groups: [MAILERLITE_GROUP_ID] })
    });
    if (res.ok) return reply(200, { ok: true });
    return reply(res.status === 422 ? 400 : 502, { error: 'Subscribe failed' });
  } catch (e) {
    return reply(502, { error: 'Subscribe failed' });
  }
};
