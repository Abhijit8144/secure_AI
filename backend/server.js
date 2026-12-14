const app = require('./app');
const config = require('./config/env');
const connectDB = require('./config/db');
const User = require('./models/User');
const logger = require('./utils/logger');

const seedAdminIfConfigured = async () => {
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminEmail || !adminPassword) return;

  const existing = await User.findOne({ email: adminEmail.toLowerCase() });
  if (!existing) {
    await User.create({
      name: 'System Administrator',
      email: adminEmail.toLowerCase(),
      password: adminPassword,
      role: 'admin',
      organization: 'SecureCode AI'
    });
    logger.info(`Seeded initial admin user: ${adminEmail}`);
  }
};

const startServer = async () => {
  try {
    await connectDB();
    await seedAdminIfConfigured();

    app.listen(config.port, () => {
      logger.info(`SecureCode AI Backend listening on port ${config.port} (${config.nodeEnv})`);
    });
  } catch (error) {
    logger.error('Failed to start server', { message: error.message });
    process.exit(1);
  }
};

startServer();

