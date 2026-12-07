/**
 * Proxy de dev vers le back déployé sur Render (npm run start:render).
 * L'en-tête Origin est retiré : sans lui, Spring ne traite pas l'appel comme une requête CORS,
 * sinon il répond « Invalid CORS request » car localhost:59993 n'est pas dans CORS_ALLOWED_ORIGINS sur Render.
 */
export default {
  '/api': {
    target: 'https://gestion-des-transports-backend.onrender.com',
    secure: true,
    changeOrigin: true,
    pathRewrite: { '^/api': '' },
    configure: (proxy) => {
      proxy.on('proxyReq', (proxyReq) => proxyReq.removeHeader('origin'));
    },
  },
};
