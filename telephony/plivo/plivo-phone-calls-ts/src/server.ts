import express, { NextFunction, Request, Response } from 'express';
import plivo from 'plivo';
import { config } from 'dotenv';
import { createAgentCall } from './ultravox.js';

config();

const app = express();
app.use(express.urlencoded({ extended: true }));

// This server is public, so refuse requests that Plivo didn't sign with PLIVO_AUTH_TOKEN.
function requirePlivoSignature(req: Request, res: Response, next: NextFunction) {
  const signature = req.get('X-Plivo-Signature-V3');
  const nonce = req.get('X-Plivo-Signature-V3-Nonce');
  const authToken = process.env.PLIVO_AUTH_TOKEN;
  // Plivo signs the public URL. Behind ngrok or a proxy, this server sees a different one.
  const url = `${(process.env.WEBHOOK_BASE_URL ?? '').replace(/\/$/, '')}${req.originalUrl}`;

  if (!signature || !nonce || !authToken
    || !plivo.validateV3Signature(req.method, url, nonce, authToken, signature, req.body)) {
    console.error(`Refused a request to ${req.path} without a valid Plivo signature`);
    res.status(403).send('Forbidden');
    return;
  }
  next();
}

// Connect inbound and outbound calls to Ultravox
app.post(['/inbound', '/connect'], requirePlivoSignature, async (req, res) => {
  // Without its own hangup URL, a call may report its end here. That must not start a new one.
  if (req.body?.Event === 'Hangup') {
    res.sendStatus(200);
    return;
  }

  try {
    const ultravoxResponse = await createAgentCall();

    const xmlString = `<Response>
  <Stream bidirectional="true" keepCallAlive="true">${ultravoxResponse.joinUrl}</Stream>
</Response>`;

    res.type('text/xml').send(xmlString);
  } catch (error) {
    console.error('Error connecting call:', error);
    const response = plivo.Response();
    response.addSpeak('Sorry, there was an error connecting your call. Please try again.');
    res.type('text/xml').send(response.toXML());
  }
});

// Start server
const port = parseInt(process.env.PORT || '3000');
app.listen(port, () => {
  console.log(`Server running on port ${port}`);
  console.log(`Webhook URLs:`);
  console.log(`  • Inbound: ${process.env.WEBHOOK_BASE_URL}/inbound`);
  console.log(`  • Connect: ${process.env.WEBHOOK_BASE_URL}/connect`);
});
