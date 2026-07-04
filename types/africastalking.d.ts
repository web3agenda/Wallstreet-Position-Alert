declare module "africastalking" {
  interface AfricasTalkingOptions {
    apiKey: string;
    username: string;
  }

  interface SmsSendOptions {
    to: string | string[];
    message: string;
    from?: string;
    senderId?: string;
    enqueue?: boolean;
  }

  interface SmsService {
    send(options: SmsSendOptions | SmsSendOptions[]): Promise<unknown>;
  }

  interface AfricasTalkingClient {
    SMS: SmsService;
  }

  function AfricasTalking(options: AfricasTalkingOptions): AfricasTalkingClient;

  export = AfricasTalking;
}
