import AfricasTalking from "africastalking";

type AfricasTalkingClient = ReturnType<typeof AfricasTalking>;
type SmsService = AfricasTalkingClient["SMS"];

let client: AfricasTalkingClient | null = null;
let cachedCredentials: string | null = null;

function getCredentials() {
  const apiKey = process.env.AT_API_KEY?.trim();
  const username = process.env.AT_USERNAME?.trim();

  if (!apiKey || !username) {
    throw new Error(
      "Missing Africa's Talking credentials. Set AT_API_KEY and AT_USERNAME in your environment."
    );
  }

  return { apiKey, username };
}

export function getAfricasTalkingClient(): AfricasTalkingClient {
  const { apiKey, username } = getCredentials();
  const credentialKey = `${username}:${apiKey}`;

  if (!client || cachedCredentials !== credentialKey) {
    client = AfricasTalking({ apiKey, username });
    cachedCredentials = credentialKey;
  }

  return client;
}

export function getSmsClient(): SmsService {
  return getAfricasTalkingClient().SMS;
}
