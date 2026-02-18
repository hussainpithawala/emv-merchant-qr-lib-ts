/**
 * Field IDs as defined in EMV QRCPS Merchant-Presented Mode v1.0.
 */

// ---------------------------------------------------------------------------
// Top-level data object IDs
// ---------------------------------------------------------------------------

export const ID_PAYLOAD_FORMAT_INDICATOR = "00";

/** Primitive MAI range: "02"–"25". ID "01" is RFU. */
export const ID_MAI_MIN = "02";
export const ID_MAI_PRIMITIVE_MAX = "25";
export const ID_MAI_TEMPLATE_MAX = "51";

export const ID_MERCHANT_CATEGORY_CODE = "52";
export const ID_TRANSACTION_CURRENCY = "53";
export const ID_TRANSACTION_AMOUNT = "54";
export const ID_TIP_OR_CONVENIENCE_INDICATOR = "55";
export const ID_VALUE_CONVENIENCE_FEE_FIXED = "56";
export const ID_VALUE_CONVENIENCE_FEE_PERCENT = "57";
export const ID_COUNTRY_CODE = "58";
export const ID_MERCHANT_NAME = "59";
export const ID_MERCHANT_CITY = "60";
export const ID_POSTAL_CODE = "61";
export const ID_ADDITIONAL_DATA_FIELD_TEMPLATE = "62";
export const ID_CRC = "63";
export const ID_MERCHANT_INFO_LANGUAGE_TEMPLATE = "64";

/** Unreserved Template range: "80"–"99". */
export const ID_UNRESERVED_TEMPLATE_MIN = "80";
export const ID_UNRESERVED_TEMPLATE_MAX = "99";

// ---------------------------------------------------------------------------
// Tip or Convenience Indicator values
// ---------------------------------------------------------------------------

/** Consumer is prompted to enter a tip; choosing no tip must be allowed. */
export const TIP_INDICATOR_PROMPT_CONSUMER = "01";

/** A fixed convenience fee is added automatically by the consumer app. */
export const TIP_INDICATOR_FIXED_CONVENIENCE_FEE = "02";

/** A percentage-based convenience fee is added automatically. */
export const TIP_INDICATOR_PERCENTAGE_FEE = "03";

// ---------------------------------------------------------------------------
// Sub-field IDs — Additional Data Field Template (ID "62")
// ---------------------------------------------------------------------------

export const ADF_BILL_NUMBER = "01";
export const ADF_MOBILE_NUMBER = "02";
export const ADF_STORE_LABEL = "03";
export const ADF_LOYALTY_NUMBER = "04";
export const ADF_REFERENCE_LABEL = "05";
export const ADF_CUSTOMER_LABEL = "06";
export const ADF_TERMINAL_LABEL = "07";
export const ADF_PURPOSE_OF_TRANSACTION = "08";
export const ADF_ADDITIONAL_CONSUMER_DATA_REQUEST = "09";

// ---------------------------------------------------------------------------
// Sub-field IDs — Merchant Information Language Template (ID "64")
// ---------------------------------------------------------------------------

export const LANG_PREFERENCE = "00";
export const LANG_MERCHANT_NAME = "01";
export const LANG_MERCHANT_CITY = "02";

// ---------------------------------------------------------------------------
// Sub-field ID — MAI Templates and Unreserved Templates
// ---------------------------------------------------------------------------

/** Globally Unique Identifier sub-field, used in template MAIs and unreserved templates. */
export const MAI_GLOBALLY_UNIQUE_ID = "00";

// ---------------------------------------------------------------------------
// Sentinel
// ---------------------------------------------------------------------------

/**
 * Sentinel value used in Additional Data Fields to signal that the consumer
 * QR application should prompt the consumer for the corresponding input.
 */
export const PROMPT_VALUE = "***";
