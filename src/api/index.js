import { createClient, ApiError } from './client.js';

const baseUrl = import.meta.env.VITE_API_BASE ?? 'http://localhost:7777';

// The low-level client owns tokens, the single shared refresh and the slow-server notice.
// RTK Query (see apiSlice.js) sits on top of it.
export const client = createClient({ baseUrl });
export const session = client.session;
export { ApiError };
