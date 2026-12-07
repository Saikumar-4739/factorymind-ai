// Vercel already holds unprefixed variables that cannot be overwritten in place.
// Any FM_<NAME> variable overrides <NAME>, so FM_DB_TYPE wins over DB_TYPE, etc.
// Must be imported before anything that reads process.env.
const PREFIX = 'FM_';

for (const [key, value] of Object.entries(process.env)) {
  if (key.startsWith(PREFIX) && value !== undefined && value !== '') {
    process.env[key.slice(PREFIX.length)] = value;
  }
}

export {};
