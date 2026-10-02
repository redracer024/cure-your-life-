import type { Request, Response, Express } from 'express';
import { enforceMessageSafetyContext, validateMessageLabAnalysis, validateMessageLabRequest } from '../relationships/messageLabContract';
import { buildMessageLabPrompt, MESSAGE_LAB_SYSTEM_INSTRUCTION } from '../relationships/messageLabPrompt';

export interface MessageLabPremiumStatus { isPremium: boolean; userId: string | null }
export interface MessageLabProviderRequest { model: string; contents: string; config: { systemInstruction: string; responseMimeType: 'application/json' } }
export interface MessageLabRouteDependencies {
  getPremiumStatus: (request: Request) => Promise<MessageLabPremiumStatus>;
  consumeRateLimit: (request: Request, userId: string | null) => { allowed: boolean; retryAfterSec: number };
  generateContent?: (request: MessageLabProviderRequest) => Promise<{ text?: string | null }>;
}

export function createMessageLabRouteHandler(dependencies: MessageLabRouteDependencies) {
  return async (request: Request, response: Response) => {
    response.setHeader('Cache-Control', 'no-store');
    if (!request.is('application/json') && !request.is('application/*+json')) return response.status(415).json({ error: 'Content-Type must be application/json.' });
    const checked = validateMessageLabRequest(request.body);
    if (checked.ok === false) return response.status(400).json({ error: checked.error });
    try {
      const premium = await dependencies.getPremiumStatus(request);
      if (!premium.isPremium) return response.status(402).json({ error: 'Message Lab AI analysis requires Premium.', requiresPremium: true });
      const limit = dependencies.consumeRateLimit(request, premium.userId);
      if (!limit.allowed) {
        response.setHeader('Retry-After', String(limit.retryAfterSec));
        return response.status(429).json({ error: 'Too many message analyses. Please try again later.' });
      }
      if (!dependencies.generateContent) return response.status(503).json({ error: 'AI analysis is temporarily unavailable.' });
      const generated = await dependencies.generateContent({
        model: 'gemini-3.5-flash',
        contents: buildMessageLabPrompt(checked.value),
        config: { systemInstruction: MESSAGE_LAB_SYSTEM_INSTRUCTION, responseMimeType: 'application/json' },
      });
      if (!generated.text) return response.status(502).json({ error: 'The analysis returned no content.' });
      let parsed: unknown;
      try { parsed = JSON.parse(generated.text); } catch { return response.status(502).json({ error: 'The analysis could not be validated and was discarded.' }); }
      const validated = validateMessageLabAnalysis(parsed, checked.value.direction);
      if (validated.ok === false) return response.status(502).json({ error: 'The analysis could not be validated and was discarded.' });
      return response.json(enforceMessageSafetyContext(validated.value, checked.value.message));
    } catch (error) {
      console.error('Message Lab analysis failed:', error);
      return response.status(500).json({ error: 'Message analysis is temporarily unavailable.' });
    }
  };
}

export function registerMessageLabRoute(app: Pick<Express, 'post'>, dependencies: MessageLabRouteDependencies): void {
  app.post('/api/message-lab', createMessageLabRouteHandler(dependencies));
}
