import { describe, it, expect } from 'vitest';
import { TemplateRegistry } from '../src/template-registry';

describe('TemplateRegistry', () => {
  const registry = new TemplateRegistry();

  it('should register and render a template', () => {
    registry.register('test', 'Hello {{name}}!');
    const result = registry.render('test', { name: 'World' });
    expect(result.html).toContain('Hello World!');
    expect(result.subject).toBeDefined();
    expect(result.text).toBeDefined();
  });

  it('should throw for unknown template', () => {
    expect(() => registry.render('nonexistent', {})).toThrow(/not found/);
  });

  it('should list templates', () => {
    const list = registry.listTemplates();
    expect(list).toContain('test');
  });

  it('should escape HTML in user-provided variables', () => {
    registry.register('escape-test', '<p>{{content}}</p>');
    const result = registry.render('escape-test', { content: '<script>alert("xss")</script>' });
    expect(result.html).not.toContain('<script>');
    expect(result.html).toContain('&lt;script&gt;');
  });
});
