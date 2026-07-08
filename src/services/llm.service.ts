import Anthropic from '@anthropic-ai/sdk';

export interface SummaryResult {
  executiveSummary: string;
  keywords: string[];
  conclusions: string[];
  tokensUsed: number;
}

export class LLMService {
  private client: Anthropic;

  constructor(apiKey: string) {
    this.client = new Anthropic({ apiKey });
  }

  async generateSummary(transcribedText: string): Promise<SummaryResult> {
    const systemPrompt = `Eres un asistente experto en análisis de texto. 
Recibirás la transcripción de un audio y debes responder ÚNICAMENTE con un JSON válido,
sin texto adicional, sin markdown, con esta estructura exacta:
{
  "executiveSummary": "resumen ejecutivo de 3-5 oraciones",
  "keywords": ["palabra1", "palabra2", "..."],
  "conclusions": ["conclusión 1", "conclusión 2", "..."]
}`;

    const message = await this.client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 1024,
      system: systemPrompt,
      messages: [{ role: 'user', content: transcribedText }],
    });

    const textBlock = message.content.find((block) => block.type === 'text');
    if (!textBlock || textBlock.type !== 'text') {
      throw new Error('LLM_NO_TEXT_RESPONSE');
    }

    const cleaned = textBlock.text.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(cleaned);

    return {
      executiveSummary: parsed.executiveSummary,
      keywords: parsed.keywords,
      conclusions: parsed.conclusions,
      tokensUsed: message.usage.input_tokens + message.usage.output_tokens,
    };
  }
}