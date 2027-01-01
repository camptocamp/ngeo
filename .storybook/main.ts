import type {StorybookConfig} from '@storybook/web-components-webpack5';
const MiniCssExtractPlugin = require('mini-css-extract-plugin');

const config: StorybookConfig = {
  stories: ['../src/**/*.stories.@(ts|tsx)'],

  addons: [
    '@storybook/addon-webpack5-compiler-swc',
    '@storybook/addon-links',
    '@storybook/addon-essentials',
    '@chromatic-com/storybook',
    '@storybook/preset-scss',
  ],

  framework: {
    name: '@storybook/web-components-webpack5',
    options: {},
  },

  docs: {
    autodocs: true,
  },

  webpackFinal: (config) => {
    const projectConfig = require('../webpack.config.js')(null, {mode: config.mode});

    // The type checking is done by `npm run typecheck`, Storybook does not need it:
    // with it on, ts-loader emits the library declaration files outside of the
    // Storybook output directory and reads its root files back with `loadModule`,
    // which webpack rejects on a stopped build queue since 5.114. The Storybook
    // server then never answers and the Cypress tests time out.
    const rules = projectConfig.module.rules.map((rule) => {
      if (!Array.isArray(rule.use)) {
        return rule;
      }
      return {
        ...rule,
        use: rule.use.map((loader) =>
          loader.loader === 'ts-loader'
            ? {...loader, options: {...loader.options, transpileOnly: true}}
            : loader,
        ),
      };
    });

    // Merge some webpack config from the project into the storybook config.
    const mergedConfig = {
      ...config,
      module: {...config.module, rules},
      plugins: [...config.plugins, new MiniCssExtractPlugin()],
      resolve: {
        ...config.resolve,
        alias: {
          ...config.resolve.alias,
          ...projectConfig.resolve.alias,
        },
        fallback: {
          ...config.resolve.fallback,
          os: false,
          tty: false,
        },
      },
    };

    return mergedConfig;
  },
};
export default config;
