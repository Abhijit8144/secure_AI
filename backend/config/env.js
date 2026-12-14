const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const SUPPORTED_LANGUAGES = [
  'javascript',
  'typescript',
  'python',
  'java',
  'c',
  'cpp',
  'php',
  'csharp',
  'go',
  'rust',
  'ruby',
  'kotlin',
  'swift',
  'scala',
  'sql',
  'shell',
  'html',
  'css',
  'yaml',
  'json',
  'other'
];

const config = {
  port: parseInt(process.env.PORT, 10) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: (process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/securecode_ai')
    .trim()
    .replace(/^["']|["']$/g, ''),
  jwtSecret: process.env.JWT_SECRET || (process.env.NODE_ENV === 'production' ? '' : 'dev_only_insecure_secret_change_in_prod'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  aiProvider: (process.env.AI_PROVIDER || 'openai').toLowerCase(),
  aiApiKey: process.env.AI_API_KEY || '',
  aiModel: process.env.AI_MODEL || 'gpt-4o-mini',
  aiApiBaseUrl: process.env.AI_API_BASE_URL || 'https://api.openai.com/v1',
  maxFileSizeBytes: parseInt(process.env.MAX_FILE_SIZE_BYTES, 10) || 512 * 1024, // 512 KB
  supportedLanguages: SUPPORTED_LANGUAGES
};

if (config.nodeEnv === 'production' && !config.jwtSecret) {
  throw new Error('FATAL: JWT_SECRET must be set in production environment.');
}

module.exports = config;

