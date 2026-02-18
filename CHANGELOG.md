# Changelog

All notable changes will be documented here.
Format: [Keep a Changelog](https://keepachangelog.com/en/1.0.0/)
Versioning: [Semantic Versioning](https://semver.org/)

## [1.0.1] - 2024-11-01
Updated release through GitHub Actions.

## [1.0.0] - 2024-11-01

### Added
- Initial release
- `decode` / `decodeWithOptions` — parse raw QR Code strings into `Payload` objects.
- `encode` / `encodeWithOptions` — serialise `Payload` objects to QR Code strings.
- CRC16-CCITT validation on decode; automatic computation on encode.
- Full support for all mandatory and optional top-level data objects (IDs `00`–`64`).
- Primitive MAI (IDs `02`–`25`) and template MAI (IDs `26`–`51`).
- Tip / convenience indicator with fixed fee, percentage fee, and consumer-prompted tip.
- Additional Data Field Template (ID `62`) with all nine sub-fields.
- Merchant Information Language Template (ID `64`) for localised name/city display.
- Unreserved Templates (IDs `80`–`99`) for NPCI proprietary data.
- `Payload` class with helper methods: `totalAmount`, `loyaltyNumberRequired`,
  `mobileNumberRequired`, `preferredMerchantName`, `preferredMerchantCity`,
  `hasMultipleNetworks`, `setFixedConvenienceFee`, `setPercentageConvenienceFee`,
  `setPromptForTip`, `setAdditionalData`, `setLanguageTemplate`.
- `MerchantAccountInfo` class with `globallyUniqueID()`, `subField()`, `isTemplate()`.
- Auto-ID allocation for `addPrimitiveMerchantAccount` and `addTemplateMerchantAccount`.
- Typed error hierarchy: `EMVQRError`, `EMVQRCRCMismatchError`, `EMVQRInvalidTLVError`,
  `EMVQRInvalidLengthError`, `EMVQRMissingRequiredError`, `EMVQRParseError`.
- `DecodeOptions.skipCRCValidation` for testing with partial payloads.
- Zero runtime dependencies.
- Dual CJS + ESM build via tsup.
- Full TypeScript declarations (`.d.ts`) and source maps.
- Bharat QR / NPCI Indian payment context test suite.
- GitHub Actions CI across Node 18, 20, 22.
- Automated NPM publish on semver tag via GitHub Actions.

[Unreleased]: https://github.com/hussainpithawala/emv-merchant-qr-lib-ts/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/hussainpithawala/emv-merchant-qr-lib-ts/releases/tag/v1.0.0
