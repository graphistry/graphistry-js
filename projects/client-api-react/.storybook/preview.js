import theme from './theme';

export const parameters = {
  actions: { argTypesRegex: null },
  controls: {
    matchers: {
      color: /(background|color)$/i,
      date: /Date$/,
    },
  },
  docs: {
    theme: theme,
    codePanel: true,
  }
}