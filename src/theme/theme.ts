import { createTheme, mergeMantineTheme, DEFAULT_THEME } from '@mantine/core';

const themeOverride = createTheme({
    primaryColor: 'blue',
    primaryShade: 5, // Custom cyber blue based on globals.css
    defaultRadius: 0, // Sharp edges
    fontFamily: '"Space Grotesk", system-ui, sans-serif',
    headings: {
        fontFamily: '"Space Grotesk", system-ui, sans-serif',
        fontWeight: '700',
    },
    colors: {
        dark: [
            '#e0e0e0', // 0: Text
            '#a3a3a3', // 1: Dimmed text
            '#737373', // 2
            '#525252', // 3
            '#404040', // 4
            '#262626', // 5
            '#171717', // 6
            '#0a0a0a', // 7: Industrial panels
            '#050505', // 8: App Background
            '#000000', // 9
        ],
    },
    components: {
        Button: {
            defaultProps: {
                size: 'sm',
                radius: 0,
            },
            styles: {
                root: {
                    border: '1px solid var(--mantine-primary-color-5)',
                }
            }
        },
        TextInput: {
            defaultProps: {
                size: 'sm',
                radius: 0,
            },
        },
        Card: {
            defaultProps: {
                radius: 4,
            }
        }
    },
});

export const theme = mergeMantineTheme(DEFAULT_THEME, themeOverride);
