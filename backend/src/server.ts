import app from './app';
import { env } from './env';
import { prisma } from './prisma';

const start = async () => {
  try {
    await prisma.$connect();
    app.listen(env.port, () => {
      // eslint-disable-next-line no-console
      console.log(`API running on port ${env.port}`);
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Failed to start server', err);
    process.exit(1);
  }
};

start();
