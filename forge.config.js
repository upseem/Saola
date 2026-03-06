const { FusesPlugin } = require('@electron-forge/plugin-fuses');
const fs = require('node:fs/promises');
const path = require('node:path');
const { FuseV1Options, FuseVersion } = require('@electron/fuses');
const packageJson = require('./package.json');
const { stageVendorBinaries } = require('./scripts/vendor-binaries.cjs');

const packagerConfig = {
  asar: true,
  extraResource: [path.resolve(__dirname, 'vendor/bin')],
  afterCopyExtraResources: [
    (buildPath, _electronVersion, platform, arch, callback) => {
      const run = async () => {
        if (!['darwin', 'win32'].includes(platform)) {
          const resourcesDir =
            platform === 'darwin'
              ? path.join(buildPath, `${packageJson.productName}.app`, 'Contents', 'Resources')
              : path.join(buildPath, 'resources');

          await fs.rm(path.join(resourcesDir, 'bin'), { force: true, recursive: true });
          return;
        }

        await stageVendorBinaries({
          arch,
          buildPath,
          platform,
          productName: packageJson.productName,
          projectDir: __dirname,
        });
      };

      run().then(() => callback()).catch(callback);
    },
  ],
};

if (
  process.env.APPLE_ID &&
  process.env.APPLE_APP_SPECIFIC_PASSWORD &&
  process.env.APPLE_TEAM_ID
) {
  packagerConfig.osxNotarize = {
    appleId: process.env.APPLE_ID,
    appleIdPassword: process.env.APPLE_APP_SPECIFIC_PASSWORD,
    teamId: process.env.APPLE_TEAM_ID,
    tool: 'notarytool',
  };
}

if (process.env.WINDOWS_CERT_FILE && process.env.WINDOWS_CERT_PASSWORD) {
  packagerConfig.windowsSign = {
    certificateFile: process.env.WINDOWS_CERT_FILE,
    certificatePassword: process.env.WINDOWS_CERT_PASSWORD,
  };
}

module.exports = {
  packagerConfig,
  rebuildConfig: {},
  makers: [
    {
      name: '@electron-forge/maker-squirrel',
      config: {
        setupExe: 'SaolaSetup.exe',
      },
    },
    {
      name: '@electron-forge/maker-zip',
      platforms: ['darwin'],
    },
    {
      name: '@electron-forge/maker-deb',
      config: {},
    },
    {
      name: '@electron-forge/maker-rpm',
      config: {},
    },
  ],
  plugins: [
    {
      name: '@electron-forge/plugin-vite',
      config: {
        build: [
          {
            entry: 'src/main/index.js',
            config: 'vite.main.config.mjs',
          },
          {
            entry: 'src/preload/index.js',
            config: 'vite.preload.config.mjs',
          },
        ],
        renderer: [
          {
            name: 'main_window',
            config: 'vite.renderer.config.mjs',
          },
        ],
      },
    },
    {
      name: '@electron-forge/plugin-auto-unpack-natives',
      config: {},
    },
    // Fuses are used to enable/disable various Electron functionality
    // at package time, before code signing the application
    new FusesPlugin({
      version: FuseVersion.V1,
      [FuseV1Options.RunAsNode]: false,
      [FuseV1Options.EnableCookieEncryption]: true,
      [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false,
      [FuseV1Options.EnableNodeCliInspectArguments]: false,
      [FuseV1Options.EnableEmbeddedAsarIntegrityValidation]: true,
      [FuseV1Options.OnlyLoadAppFromAsar]: true,
    }),
  ],
};
