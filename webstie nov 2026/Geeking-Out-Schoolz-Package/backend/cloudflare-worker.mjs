// Standalone deployment: the same Worker serves both website/ and /api/concierge.
// No Sites identity, credentials, libraries, or login are required at runtime.
import worker from './worker.mjs';

export default {
  fetch(request, env, ctx) {
    return worker.fetch(request, env, ctx);
  },
};
