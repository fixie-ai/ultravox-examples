import { NextRequest, NextResponse } from 'next/server';
import { getFormFields } from '@/lib/form-fields';
import { checkCaller } from './check-caller';

// Starts a call with the agent from ULTRAVOX_AGENT_ID. The agent and the form fields come from
// the server, so that a visitor can't start other agents in your account or change the prompt.
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const refusal = await checkCaller(body?.password);
  if (refusal) {
    return NextResponse.json({ error: refusal.error }, { status: refusal.status });
  }

  const { ULTRAVOX_API_KEY, ULTRAVOX_AGENT_ID } = process.env;
  if (!ULTRAVOX_API_KEY || !ULTRAVOX_AGENT_ID) {
    console.error('Set ULTRAVOX_API_KEY and ULTRAVOX_AGENT_ID to allow calls.');
    return NextResponse.json({ error: 'This demo is not set up yet.' }, { status: 503 });
  }

  try {
    const response = await fetch(`https://api.ultravox.ai/api/agents/${ULTRAVOX_AGENT_ID}/calls`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-Key": ULTRAVOX_API_KEY,
      },
      redirect: 'error', // A redirect would send the API key to another address.
      body: JSON.stringify({
        // Limits what one call can cost.
        maxDuration: '600s',
        medium: {
          serverWebSocket: {
            input_sample_rate: 16000,
          },
        },
        templateContext: {
          form_fields: JSON.stringify(getFormFields(), null, 2),
        }
      }),
    });

    if (!response.ok) {
      throw new Error(`Ultravox API error: ${response.status}, ${await response.text()}`);
    }

    // The rest of the call, such as its system prompt, stays on the server.
    const { joinUrl } = await response.json();
    return NextResponse.json({ joinUrl });
  } catch (error) {
    console.error('Error creating call:', error);
    return NextResponse.json({ error: 'Could not start the call.' }, { status: 502 });
  }
}
