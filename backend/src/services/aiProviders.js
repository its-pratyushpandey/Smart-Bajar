import { AI_PROVIDER_ORDER } from '../config/constants.js';

export const orderAIProviders = (providers) =>
  AI_PROVIDER_ORDER.map((source) => providers[source]).filter(Boolean);

export const runWithProviderFallback = async (providers) => {
  const started = Date.now();
  const failures = [];

  for (const { source, call } of providers) {
    try {
      const text = await call();
      if (typeof text !== 'string' || !text.trim()) {
        throw new Error('Provider returned an empty response');
      }
      return { ok: true, text, source, latencyMs: Date.now() - started };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown provider error';
      failures.push(`${source}: ${message}`);
    }
  }

  return {
    ok: false,
    source: 'fallback',
    latencyMs: Date.now() - started,
    reason: failures.length ? failures.join('; ') : 'No AI providers are configured',
  };
};

export const requestGroq = async ({
  apiKey,
  model,
  system,
  prompt,
  image = null,
  timeout = 25000,
  fetchImpl = fetch,
}) => {
  const content = image?.data
    ? [
        { type: 'text', text: prompt },
        {
          type: 'image_url',
          image_url: {
            url: `data:${image.mimeType || 'image/jpeg'};base64,${image.data}`,
          },
        },
      ]
    : prompt;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetchImpl('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'system', content: system }, { role: 'user', content }],
      }),
      signal: controller.signal,
    });
    const data = await response.json();

    if (!response.ok) {
      const message = data?.error?.message || `Groq request failed (${response.status})`;
      throw new Error(String(message).slice(0, 500));
    }

    const text = data?.choices?.[0]?.message?.content;
    if (typeof text !== 'string' || !text.trim()) {
      throw new Error('Groq returned an empty response');
    }
    return text;
  } catch (error) {
    if (controller.signal.aborted) {
      throw new Error(`Groq request timed out after ${timeout}ms`);
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
};
