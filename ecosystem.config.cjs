/**
 * PM2 Ecosystem Configuration
 *
 * Production deployment configuration for the app monorepo.
 *
 * Every process name gets the root package.json `name` as a prefix, and every
 * process joins a PM2 namespace of the same name, so `pm2 restart <name>` acts
 * on the whole project. Write the entries below without the prefix.
 *
 * Usage:
 *   pm2 start ecosystem.config.cjs                         # Start all apps
 *   pm2 start ecosystem.config.cjs --only {project}_{app}  # Start only API
 *   pm2 restart ecosystem.config.cjs                       # Restart all apps
 *   pm2 stop ecosystem.config.cjs                          # Stop all apps
 *   pm2 delete ecosystem.config.cjs                        # Remove all apps from PM2
 *   pm2 logs                                               # View all logs
 *   pm2 monit                                              # Monitor apps
 */

// PM2 loads this file through `require`, and a `.cjs` file cannot use `import`.
// eslint-disable-next-line @typescript-eslint/no-require-imports -- see above
const { name: PROJECT } = require('./package.json');

// const LOGS_DIR = `${__dirname}/logs`;
// Create also the common structures to prevent the code duplication

const apps = [
  {
    name: 'frontend_docs',
    // `docs:package` publishes each release under dist/deploy/releases and
    // points dist/deploy/current at it. start.mjs resolves that link once, so a
    // later publication never swaps files under the running process; the
    // restart in bin/update.sh moves it to the new release.
    cwd: './apps/frontend.docs',
    script: 'scripts/start.mjs',
    instances: 1,
    exec_mode: 'fork',
    env: { NODE_ENV: 'production', PORT: 3002, HOSTNAME: '127.0.0.1' },
    max_memory_restart: '500M',
    kill_timeout: 5000,
    restart_delay: 1000,
    time: true,
    watch: false,
  },
  // Examples:
  /*{
    name: 'backend_core',
    cwd: './apps/backend.core',
    script: 'dist/src/main.js',
    instances: 1,
    exec_mode: 'fork',
    env: {
      NODE_ENV: 'production',
      API_PORT: 3000,
      API_HOST: '127.0.0.1',
    },
    max_memory_restart: '500M',
    kill_timeout: 5000,
    restart_delay: 1000,
    error_file: `${LOGS_DIR}/backend.core.error.log`,
    out_file: `${LOGS_DIR}/backend.core.out.log`,
    merge_logs: true,
    time: true,
    watch: false,
  },
  {
    name: 'frontend_dashboard',
    cwd: './apps/frontend.dashboard',
    script: 'node_modules/next/dist/bin/next',
    args: 'start -p 3100 -H 127.0.0.1',
    instances: 1,
    exec_mode: 'fork',
    env: {
      NODE_ENV: 'production',
      PORT: 3100,
      HOSTNAME: '127.0.0.1',
    },
    max_memory_restart: '500M',
    kill_timeout: 5000,
    restart_delay: 1000,
    error_file: `${LOGS_DIR}/frontend.dashboard.error.log`,
    out_file: `${LOGS_DIR}/frontend.dashboard.out.log`,
    merge_logs: true,
    time: true,
    watch: false,
  }*/
];

module.exports = {
  apps: apps.map((app) => ({ ...app, name: `${PROJECT}_${app.name}`, namespace: PROJECT })),
};
