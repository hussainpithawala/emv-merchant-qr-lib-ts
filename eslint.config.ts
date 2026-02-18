import tseslint from 'typescript-eslint';
import js from '@eslint/js';
import globals from 'globals';

export default tseslint.config(
    js.configs.recommended,
    ...tseslint.configs.recommended,
    {
        languageOptions: {
            globals: {
                ...globals.node,
                ...globals.jest, // Add this since you are using Jest
            },
        },
    },
    {
        // Ignore build artifacts
        ignores: ["dist/**", "node_modules/**"],
    }
);
