import { afterEach, describe, expect, test, vi } from 'vitest';

const originalAppleId = process.env.APPLE_ID;
const originalApplePassword = process.env.APPLE_APP_SPECIFIC_PASSWORD;
const originalAppleTeamId = process.env.APPLE_TEAM_ID;

function loadForgeConfig() {
  vi.resetModules();
  delete require.cache[require.resolve('../forge.config.js')];
  return require('../forge.config.js');
}

afterEach(() => {
  process.env.APPLE_ID = originalAppleId;
  process.env.APPLE_APP_SPECIFIC_PASSWORD = originalApplePassword;
  process.env.APPLE_TEAM_ID = originalAppleTeamId;
  vi.resetModules();
});

describe('forge config macOS signing', () => {
  test('keeps osxSign enabled for local macOS builds without Apple credentials', () => {
    delete process.env.APPLE_ID;
    delete process.env.APPLE_APP_SPECIFIC_PASSWORD;
    delete process.env.APPLE_TEAM_ID;

    const { packagerConfig } = loadForgeConfig();

    expect(packagerConfig.osxSign).toEqual({});
    expect(packagerConfig.osxNotarize).toBeUndefined();
  });

  test('enables notarization when Apple credentials are present', () => {
    process.env.APPLE_ID = 'apple@example.com';
    process.env.APPLE_APP_SPECIFIC_PASSWORD = 'app-password';
    process.env.APPLE_TEAM_ID = 'TEAMID1234';

    const { packagerConfig } = loadForgeConfig();

    expect(packagerConfig.osxSign).toEqual({});
    expect(packagerConfig.osxNotarize).toEqual({
      appleId: 'apple@example.com',
      appleIdPassword: 'app-password',
      teamId: 'TEAMID1234',
      tool: 'notarytool',
    });
  });
});
