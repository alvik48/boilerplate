 cd "$(dirname "$0")/.."

 echo "Starting apps via PM2"
 pm2 start ecosystem.config.cjs
