# Contributing

Thank you for considering a contribution!

## Development Setup

```bash
git clone https://github.com/hussainpithawala/emv-merchant-qr-lib-ts.git
cd emv-merchant-qr-lib-ts
npm install
npm test
```

## Code Style

- All source in `src/`, all tests in `test/`
- Run `npm run format` before committing (Prettier)
- Run `npm run lint` and fix all warnings
- `npm run typecheck` must pass with zero errors
- Zero runtime dependencies — keep the library pure TypeScript

## Testing

```bash
npm test              # full suite
npm run test:unit     # CRC + TLV only (fast)
npm run test:coverage # with coverage report
```

All new features and bug fixes must include tests.
The ADF inner TLV constraint (≤ 99 chars) must be respected in test data.

## Pull Requests

- One concern per PR
- Reference the EMV QRCPS v1.0 spec section in the description
- Update `CHANGELOG.md` under `[Unreleased]`
- Ensure CI passes before requesting review

## Releasing

Maintainers only:

```bash
make release VERSION=1.2.3
# Bumps package.json, commits, tags v1.2.3, and pushes.
# GitHub Actions then publishes to NPM automatically.
```

## License

By contributing, you agree your contributions will be licensed under the
project's [MIT License](LICENSE).
