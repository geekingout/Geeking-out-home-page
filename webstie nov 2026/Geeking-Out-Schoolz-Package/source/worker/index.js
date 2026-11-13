import { handleConcierge } from '../server/concierge.js';

export default {
  fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/concierge')) return handleConcierge(request, env);
    return env.ASSETS.fetch(request);
  },
};
