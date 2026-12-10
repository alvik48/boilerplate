 cd "$(dirname "$0")/.."

 echo "Stopping apps via PM2"
 pm2 stop ecosystem.config.cjs
