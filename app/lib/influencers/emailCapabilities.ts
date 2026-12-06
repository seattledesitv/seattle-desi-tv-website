export function influencerEmailCapabilities(config:{apiKey?:string;replyDomain?:string;webhookSecret?:string}) {
 return {emailConfigured:Boolean(config.apiKey),replyCaptureConfigured:Boolean(config.apiKey&&config.replyDomain&&config.webhookSecret)};
}
