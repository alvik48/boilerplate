 cd "$(dirname "$0")/.."

 echo "Restarting apps via PM2"
 pm2 restart ecosystem.config.cjs
