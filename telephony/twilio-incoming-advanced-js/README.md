# Ultravox Twilio Incoming Call Advanced

This Node.js application demonstrates how to handle incoming Twilio calls and connect them to an Ultravox AI agent. When someone calls your Twilio number, they'll be connected to an AI agent that will interact with them. This example extends the `twilio-inbound-quickstart-js` example in the following ways:
1. Adds tools for various use cases:
* Knowledge Lookup (RAG, using an Ultravox corpus)
* Checking Calendar Availability (using Cal.com)
* Processing Call Transcript (using Make.com)
* Transferring the Call (using Twilio)

Note: This example uses the built-in [`queryCorpus` tool](https://docs.ultravox.ai/tools/built-in-tools#querycorpus) for RAG. To use your own RAG/vector DB system instead, add a tool for it in `ultravox-config.js`, the same way as `checkAvailability`.

## Video Walk-Through

There is a [video](https://youtu.be/sa9uF5Rr9Os) that walks through this code. It shows an earlier version, with a custom tool for the knowledge lookup.

## Prerequisites

- Node.js (v18.17, or v20 or higher)
- An Ultravox API key
- A Twilio account with:
  - Account SID
  - Auth Token
  - A phone number
- A Cal.com account with:
  - API key
  - Existing event type
- A Make.com account with an incoming webhook setup
- (Optional) An [Ultravox corpus](https://docs.ultravox.ai/api-reference/corpora/overview) with information about your products
- A way to expose your local server to the internet (e.g., ngrok)

## Setup

1. Clone this repository
2. Install dependencies:
```bash
pnpm install
```

3. Configure using your API secrets and other URLs
   Create a file named `.env` and add the following variables:

```bash
CALCOM_API_KEY='your_cal_api_key_here'
CALCOM_EVENT_TYPE_ID='the_cal_event_type_id'
ULTRAVOX_API_KEY='your_ultravox_api_key_here'
MAKE_INCOMING_WH='your_make_incoming_webhook_url_here'
ULTRAVOX_CORPUS_ID=''
TWILIO_ACCOUNT_SID='your_twilio_account_sid__here'
TWILIO_AUTH_TOKEN='your_twilio_auth_token_here'
DESTINATION_PHONE_NUMBER='your_destination_phone_number_here'
TOOLS_SECRET=''
ULTRAVOX_WEBHOOK_SECRET=''
```
   - `TOOLS_SECRET`: at least 16 characters, for example from `openssl rand -hex 16`. Ultravox sends it with every call to the calendar and transfer tools, and the server refuses those calls without it. The built-in `queryCorpus` tool doesn't use it.
   - `ULTRAVOX_CORPUS_ID` (optional): the ID of your Ultravox corpus. It must belong to the same account as `ULTRAVOX_API_KEY`. Without it, the agent has no knowledge lookup.
   - `ULTRAVOX_WEBHOOK_SECRET`: the secret of the Ultravox webhook from step 9.

4. (Optional) Modify the AI system prompt:
```javascript
const SYSTEM_PROMPT = 'Your name is Steve...';
```

5. Start your server:
```bash
pnpm start
```

6. Expose your local server:
   Use ngrok or similar to create a public URL:
```bash
ngrok http 3000
```

7. Set your ngrok URL:
   Open `ultravox-config.js` and update this:
```javascript
const toolsBaseUrl = "https://247e-88-16-973-488.ngrok-free.app"; // TODO ngrok URL here
```

8. Configure your Twilio webhook:
   - Go to your Twilio phone number settings
   - Set the webhook URL for incoming calls to:
     `https://your-ngrok-url/twilio/incoming`
   - Make sure the HTTP method is set to POST

9. (Optional) To send call transcripts to Make.com, [create an Ultravox webhook](https://docs.ultravox.ai/webhooks/overview):
   - URL: `https://your-ngrok-url/make/webhook`
   - Event: `call.ended`
   - Copy its secret to `ULTRAVOX_WEBHOOK_SECRET` in `.env` and restart the server

## Testing

1. Call your Twilio phone number
2. You should be connected to the AI agent
3. Check your server console for logs

## Console Output

When receiving a call, you should see:
```
Server running on port 3000
Incoming call received
```

## Troubleshooting

If calls aren't connecting:
1. Verify your Ultravox API key is correct
2. Check that your ngrok URL is properly set in Twilio
3. Ensure your server is running and accessible
4. Check the server logs for any errors
5. Verify Twilio is sending webhooks (check Twilio console logs)
6. If Twilio shows a 403 response, check that `TWILIO_AUTH_TOKEN` belongs to the account that owns the phone number and that the webhook URL starts with `https://`

## Project Structure

- `index.js` - Main server file that sets up the routes
- `auth.js` - Checks that tool calls and webhooks come from Ultravox
- `routes/` - Handlers for Twilio, Cal.com and Make.com
- `ultravox-config.js` - System prompt, tools and other call settings
- `package.json` - Project dependencies and scripts
- `README.md` - This documentation file