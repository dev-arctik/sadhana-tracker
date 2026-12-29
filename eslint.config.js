// eslint.config.js
// Code style rules, run with "npm run lint". Uses Expo's own rule set.
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([expoConfig, { ignores: ['dist/*', 'android/*', '.expo/*'] }]);
