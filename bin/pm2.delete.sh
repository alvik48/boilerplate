 cd "$(dirname "$0")/.."

 echo "Deleting apps via PM2"
 pm2 delete ecosystem.config.cjs
