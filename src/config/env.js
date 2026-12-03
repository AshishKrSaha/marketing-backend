import 'dotenv/config';

const DEV_SECRET = 'dev-only-change-me';

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/loom-logic',
  jwtSecret: process.env.JWT_SECRET || DEV_SECRET,
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  youtubeApiKey: process.env.YOUTUBE_API_KEY || '',
  meetingsProvider: process.env.MEETINGS_PROVIDER || 'webrtc',
  turnUrl: process.env.TURN_URL || '',
  turnUsername: process.env.TURN_USERNAME || '',
  turnCredential: process.env.TURN_CREDENTIAL || '',
};

export const isProd = env.nodeEnv === 'production';

if (isProd && env.jwtSecret === DEV_SECRET) {
  throw new Error('JWT_SECRET must be set in production.');
}
