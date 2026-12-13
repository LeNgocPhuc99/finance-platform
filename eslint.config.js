const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  // Edge Functions run on Deno, not in the app.
  { ignores: ['dist/*', '.expo/*', 'supabase/functions/*'] },
]);
