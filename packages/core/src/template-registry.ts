import Handlebars from 'handlebars';
import fs from 'fs';
import path from 'path';
import { TemplateContext, TemplateRenderResult } from './providers';

export type { TemplateContext, TemplateRenderResult };

/**
 * Handlebars-based template engine.
 * All user-provided variables are HTML-escaped by default using {{variable}}.
 * Trusted template-owned HTML can use {{{variable}}} but should be avoided for user input.
 * OTPs, passwords, and reset tokens are never logged.
 */

const TEMPLATES_DIR = path.join(__dirname, '..', '..', '..', '..', 'templates');

// Register a safe "escape" helper - Handlebars already escapes {{ }} by default
// This is explicit for clarity
Handlebars.registerHelper('escape', (value: unknown) => {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
});

export class TemplateRegistry {
  private templates: Map<string, HandlebarsTemplateDelegate> = new Map();
  private templateSources: Map<string, string> = new Map();

  constructor(templatesDir: string = TEMPLATES_DIR) {
    this.loadTemplates(templatesDir);
  }

  private loadTemplates(dir: string): void {
    if (!fs.existsSync(dir)) {
      return;
    }

    const files = fs.readdirSync(dir);
    for (const file of files) {
      const fullPath = path.join(dir, file);
      const stat = fs.statSync(fullPath);

      if (stat.isDirectory()) {
        // Look for .html and .txt files in subdirectories
        const subFiles = fs.readdirSync(fullPath);
        for (const subFile of subFiles) {
          const subPath = path.join(fullPath, subFile);
          if (subFile.endsWith('.hbs') || subFile.endsWith('.html')) {
            const name = path.basename(subFile, path.extname(subFile));
            const source = fs.readFileSync(subPath, 'utf8');
            this.register(name, source);
          }
        }
      } else if (file.endsWith('.hbs') || file.endsWith('.html')) {
        const name = path.basename(file, path.extname(file));
        const source = fs.readFileSync(fullPath, 'utf8');
        this.register(name, source);
      }
    }
  }

  register(name: string, source: string): void {
    const template = Handlebars.compile(source);
    this.templates.set(name, template);
    this.templateSources.set(name, source);
  }

  listTemplates(): string[] {
    return Array.from(this.templates.keys()).sort();
  }

  hasTemplate(name: string): boolean {
    return this.templates.has(name);
  }

  render(name: string, context: TemplateContext): TemplateRenderResult {
    const template = this.templates.get(name);
    if (!template) {
      throw new Error(`Template '${name}' not found`);
    }

    // Default context values with safe fallbacks
    const defaultContext: TemplateContext = {
      company_name: context.company_name || 'Your Company',
      support_email: context.support_email || 'support@example.com',
      app_url: context.app_url || '#',
      app_name: context.app_name || 'Mail Engine',
      logo_url: context.logo_url || '',
      brand_color: context.brand_color || '#4f46e5',
      year: new Date().getFullYear(),
      ...context,
    };

    const html = template(defaultContext);

    // Extract subject from context or use default
    const subject: string = String(context.subject ?? defaultContext.app_name);

    // Generate plain text by stripping HTML tags (simple approximation)
    const text = this.htmlToText(html);

    return { subject, html, text };
  }

  private htmlToText(html: string): string {
    return html
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#039;/g, "'")
      .replace(/\s+/g, ' ')
      .trim();
  }
}
