import type { NextConfig } from 'next';

const config: NextConfig = {
  // Caminte loads adapters dynamically; sqlite3 loads a native Node addon.
  serverExternalPackages: ['caminte', 'sqlite3'],
};

export default config;
