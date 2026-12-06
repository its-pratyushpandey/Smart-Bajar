import http from 'http';
import app from './src/app.js';
import env from './src/config/env.js';
import { connectDB } from './src/config/db.js';
import { initRealtime } from './src/realtime.js';

const start = async () => {
  try {
    await connectDB();
    const server = http.createServer(app);
    initRealtime(server);

    server.listen(env.port, () => {
      const aiProviders = env.ai.providers.map((provider) =>
        provider === 'gemini' ? `Gemini (${env.ai.model})` : `Groq (${env.ai.groqModel})`
      );
      // eslint-disable-next-line no-console
      console.log(`\n  Smart Mall API running on http://localhost:${env.port}${env.apiPrefix}`);
      // eslint-disable-next-line no-console
      console.log(
        `  Environment: ${env.nodeEnv} | AI: ${
          aiProviders.length ? `${aiProviders.join(' → ')} → rule-based fallback` : 'rule-based fallback'
        }\n`
      );
    });

    const shutdown = async (signal) => {
      // eslint-disable-next-line no-console
      console.log(`\n[server] ${signal} received, shutting down...`);
      server.close(() => process.exit(0));
    };
    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[server] Failed to start:', err.message);
    process.exit(1);
  }
};

process.on('unhandledRejection', (err) => {
  // eslint-disable-next-line no-console
  console.error('[server] Unhandled rejection:', err);
});

start();
