import plivo from 'plivo';
import { config } from 'dotenv';
config();

async function makeOutboundCall(destination: string): Promise<void> {
  const plivoClient = new plivo.Client(process.env.PLIVO_AUTH_ID!, process.env.PLIVO_AUTH_TOKEN!);

  try {
    const response = await plivoClient.calls.create(
      process.env.PLIVO_PHONE_NUMBER!,
      destination,
      `${process.env.WEBHOOK_BASE_URL}/connect`,
      { answerMethod: 'POST' }
    );
    console.log(`Call initiated to ${destination} (UUID: ${response.requestUuid})`);
  } catch (error) {
    console.error('Error making call:', error);
    process.exit(1);
  }
}

makeOutboundCall(process.argv[2] || process.env.DESTINATION_PHONE_NUMBER!);
