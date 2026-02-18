/**
 * @packageDocumentation
 *
 * # emv-merchant-qr-lib-ts
 *
 * TypeScript encoder/decoder for **EMV® QR Code payloads** (Merchant-Presented
 * Mode v1.0). Compatible with **Bharat QR** / NPCI payment infrastructure.
 *
 * ## Quick Start
 *
 * ```ts
 * import { newPayload, encode, decode, PROMPT_VALUE } from '@hussainpithawala/emv-merchant-qr';
 *
 * // Build a Bharat QR payload
 * const p = newPayload();
 * p.addTemplateMerchantAccount('26', 'A000000524', { id: '01', value: 'merchant@upi' });
 * p.merchantCategoryCode = '5411';
 * p.transactionCurrency  = '356';   // INR
 * p.countryCode          = 'IN';
 * p.merchantName         = 'Sharma Kirana Store';
 * p.merchantCity         = 'Mumbai';
 *
 * const raw = encode(p);              // → "000201..."
 * const decoded = decode(raw);        // throws EMVQRCRCMismatchError if corrupted
 * ```
 */

// Core encode / decode functions
export { encode, encodeWithOptions } from "./encode";
export { decode, decodeWithOptions } from "./decode";

// Payload class and factory
export { Payload, newPayload } from "./payload";

// Types
export type {
  DataObject,
  AdditionalDataField,
  LanguageTemplate,
  UnreservedTemplate,
  DecodeOptions,
  EncodeOptions,
} from "./types";

export { MerchantAccountInfo } from "./types";

// Errors
export {
  EMVQRError,
  EMVQRInvalidLengthError,
  EMVQRInvalidTLVError,
  EMVQRCRCMismatchError,
  EMVQRMissingRequiredError,
  EMVQRParseError,
} from "./errors";

// Constants — field IDs
export {
  ID_PAYLOAD_FORMAT_INDICATOR,
  ID_MAI_MIN,
  ID_MAI_PRIMITIVE_MAX,
  ID_MAI_TEMPLATE_MAX,
  ID_MERCHANT_CATEGORY_CODE,
  ID_TRANSACTION_CURRENCY,
  ID_TRANSACTION_AMOUNT,
  ID_TIP_OR_CONVENIENCE_INDICATOR,
  ID_VALUE_CONVENIENCE_FEE_FIXED,
  ID_VALUE_CONVENIENCE_FEE_PERCENT,
  ID_COUNTRY_CODE,
  ID_MERCHANT_NAME,
  ID_MERCHANT_CITY,
  ID_POSTAL_CODE,
  ID_ADDITIONAL_DATA_FIELD_TEMPLATE,
  ID_CRC,
  ID_MERCHANT_INFO_LANGUAGE_TEMPLATE,
  ID_UNRESERVED_TEMPLATE_MIN,
  ID_UNRESERVED_TEMPLATE_MAX,
} from "./constants";

// Constants — tip / convenience indicators
export {
  TIP_INDICATOR_PROMPT_CONSUMER,
  TIP_INDICATOR_FIXED_CONVENIENCE_FEE,
  TIP_INDICATOR_PERCENTAGE_FEE,
} from "./constants";

// Constants — Additional Data Field sub-field IDs
export {
  ADF_BILL_NUMBER,
  ADF_MOBILE_NUMBER,
  ADF_STORE_LABEL,
  ADF_LOYALTY_NUMBER,
  ADF_REFERENCE_LABEL,
  ADF_CUSTOMER_LABEL,
  ADF_TERMINAL_LABEL,
  ADF_PURPOSE_OF_TRANSACTION,
  ADF_ADDITIONAL_CONSUMER_DATA_REQUEST,
} from "./constants";

// Constants — Language Template sub-field IDs
export {
  LANG_PREFERENCE,
  LANG_MERCHANT_NAME,
  LANG_MERCHANT_CITY,
} from "./constants";

// Constants — MAI / Unreserved Template
export { MAI_GLOBALLY_UNIQUE_ID } from "./constants";

// Sentinel
export { PROMPT_VALUE } from "./constants";

// CRC utilities (useful for testing / validation tools)
export { crc16CCITT, crcToString } from "./crc";
