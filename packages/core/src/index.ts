export {
  EmailProvider,
  SendEmailInput,
  SendEmailResult,
  ProviderHealth,
  TemplateRenderResult,
  TemplateContext,
  SendRequest,
} from './providers';
export { TemplateRegistry } from './template-registry';
export { MailEngine, createMailEngine, loadConfig, redactConfig, type Env } from './engine';
