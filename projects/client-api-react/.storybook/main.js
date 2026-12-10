module.exports = {
  core: { disableTelemetry: true, disableWhatsNewNotifications: true },
  stories: ["../src/**/*.mdx", "../src/**/*.stories.@(js|jsx|ts|tsx)"],
  addons: ["@storybook/addon-docs"],
  staticDirs: ["../assets", "../src/stories/assets"],
  framework: {
    name: "@storybook/react-vite",
    options: {},
  },
  async viteFinal(config) {
    return {
      ...config,
      esbuild: {
        ...config.esbuild,
        loader: "jsx",
        include: /\.[jt]sx?$/,
        exclude: /node_modules/,
      },
    };
  },
};
