import {
  ID_PAYLOAD_FORMAT_INDICATOR,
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
  ADF_BILL_NUMBER,
  ADF_MOBILE_NUMBER,
  ADF_STORE_LABEL,
  ADF_LOYALTY_NUMBER,
  ADF_REFERENCE_LABEL,
  ADF_CUSTOMER_LABEL,
  ADF_TERMINAL_LABEL,
  ADF_PURPOSE_OF_TRANSACTION,
  ADF_ADDITIONAL_CONSUMER_DATA_REQUEST,
  LANG_PREFERENCE,
  LANG_MERCHANT_NAME,
  LANG_MERCHANT_CITY,
  MAI_GLOBALLY_UNIQUE_ID,
} from "./constants";
import {
  EMVQRInvalidLengthError,
  EMVQRInvalidTLVError,
  EMVQRCRCMismatchError,
  EMVQRParseError,
} from "./errors";
import {
  DecodeOptions,
  MerchantAccountInfo,
  AdditionalDataField,
  LanguageTemplate,
  UnreservedTemplate,
} from "./types";
import { parseTLV, TLVObject } from "./tlv";
import { crc16CCITT, crcToString } from "./crc";
import { Payload } from "./payload";

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Parses a raw EMV QR Code string and returns the structured {@link Payload}.
 *
 * The CRC16-CCITT checksum is validated by default.
 * Use {@link decodeWithOptions} to skip validation.
 *
 * @throws {@link EMVQRInvalidLengthError} if the string is too short.
 * @throws {@link EMVQRInvalidTLVError} if the TLV structure is malformed.
 * @throws {@link EMVQRCRCMismatchError} if the CRC does not match.
 * @throws {@link EMVQRParseError} if a specific field cannot be parsed.
 */
export function decode(raw: string): Payload {
  return decodeWithOptions(raw, {});
}

/**
 * Parses the raw string using the given {@link DecodeOptions}.
 */
export function decodeWithOptions(raw: string, opts: DecodeOptions): Payload {
  if (raw.length < 4) {
    throw new EMVQRInvalidLengthError();
  }

  if (!opts.skipCRCValidation) {
    validateCRC(raw);
  }

  const objects = parseTLV(raw);
  const payload = new Payload();

  for (const obj of objects) {
    applyObject(payload, obj);
  }

  return payload;
}

// ---------------------------------------------------------------------------
// CRC validation
// ---------------------------------------------------------------------------

/**
 * Validates the CRC16-CCITT checksum embedded in the raw QR string.
 *
 * Per the spec, the CRC covers the entire payload up to and including the
 * `"6304"` prefix, but NOT the 4-char CRC value itself.
 */
function validateCRC(raw: string): void {
  if (raw.length < 8) {
    throw new EMVQRInvalidTLVError(
      "emvqr: payload too short to contain CRC field",
    );
  }

  const crcFieldStart = raw.lastIndexOf("6304");
  if (crcFieldStart === -1) {
    throw new EMVQRInvalidTLVError(
      'emvqr: CRC field (ID "63") not found in payload',
    );
  }

  const dataPart = raw.slice(0, crcFieldStart + 4); // up to and including "6304"
  const crcValue = raw
    .slice(crcFieldStart + 4, crcFieldStart + 8)
    .toUpperCase();

  const computed = crc16CCITT(dataPart);
  const expected = crcToString(computed);

  if (crcValue !== expected) {
    throw new EMVQRCRCMismatchError(crcValue, expected);
  }
}

// ---------------------------------------------------------------------------
// Field dispatch
// ---------------------------------------------------------------------------

function applyObject(p: Payload, obj: TLVObject): void {
  const { id, value } = obj;

  if (id === ID_PAYLOAD_FORMAT_INDICATOR) {
    p.payloadFormatIndicator = value;
    return;
  }

  if (isMerchantAccountInfo(id)) {
    p.merchantAccountInfos.push(decodeMerchantAccountInfo(id, value));
    return;
  }

  switch (id) {
    case ID_MERCHANT_CATEGORY_CODE:
      p.merchantCategoryCode = value;
      break;
    case ID_TRANSACTION_CURRENCY:
      p.transactionCurrency = value;
      break;
    case ID_TRANSACTION_AMOUNT:
      p.transactionAmount = value;
      break;
    case ID_TIP_OR_CONVENIENCE_INDICATOR:
      p.tipOrConvenienceIndicator = value;
      break;
    case ID_VALUE_CONVENIENCE_FEE_FIXED:
      p.valueConvenienceFeeFixed = value;
      break;
    case ID_VALUE_CONVENIENCE_FEE_PERCENT:
      p.valueConvenienceFeePercent = value;
      break;
    case ID_COUNTRY_CODE:
      p.countryCode = value;
      break;
    case ID_MERCHANT_NAME:
      p.merchantName = value;
      break;
    case ID_MERCHANT_CITY:
      p.merchantCity = value;
      break;
    case ID_POSTAL_CODE:
      p.postalCode = value;
      break;
    case ID_ADDITIONAL_DATA_FIELD_TEMPLATE:
      try {
        p.additionalData = decodeAdditionalDataField(value);
      } catch (err) {
        throw new EMVQRParseError(id, err as Error);
      }
      break;
    case ID_CRC:
      p.crc = value.toUpperCase();
      break;
    case ID_MERCHANT_INFO_LANGUAGE_TEMPLATE:
      try {
        p.languageTemplate = decodeLanguageTemplate(value);
      } catch (err) {
        throw new EMVQRParseError(id, err as Error);
      }
      break;
    default:
      if (isUnreservedTemplate(id)) {
        try {
          p.unreservedTemplates.push(decodeUnreservedTemplate(id, value));
        } catch (err) {
          throw new EMVQRParseError(id, err as Error);
        }
      } else {
        p.rfuFields.push({ id, value });
      }
  }
}

// ---------------------------------------------------------------------------
// Range predicates
// ---------------------------------------------------------------------------

function isMerchantAccountInfo(id: string): boolean {
  const n = parseInt(id, 10);
  return !isNaN(n) && n >= 2 && n <= 51;
}

function isUnreservedTemplate(id: string): boolean {
  const n = parseInt(id, 10);
  return !isNaN(n) && n >= 80 && n <= 99;
}

// ---------------------------------------------------------------------------
// Sub-decoders
// ---------------------------------------------------------------------------

function decodeMerchantAccountInfo(
  id: string,
  value: string,
): MerchantAccountInfo {
  const n = parseInt(id, 10);
  if (n >= 26 && n <= 51) {
    // Template: parse sub-fields
    try {
      const subs = parseTLV(value);
      return new MerchantAccountInfo(
        id,
        "",
        subs.map((s) => ({ id: s.id, value: s.value })),
      );
    } catch (err) {
      throw new EMVQRParseError(id, err as Error);
    }
  }
  return new MerchantAccountInfo(id, value);
}

function decodeAdditionalDataField(value: string): AdditionalDataField {
  const subs = parseTLV(value);
  const adf: AdditionalDataField = {};

  for (const s of subs) {
    switch (s.id) {
      case ADF_BILL_NUMBER:
        adf.billNumber = s.value;
        break;
      case ADF_MOBILE_NUMBER:
        adf.mobileNumber = s.value;
        break;
      case ADF_STORE_LABEL:
        adf.storeLabel = s.value;
        break;
      case ADF_LOYALTY_NUMBER:
        adf.loyaltyNumber = s.value;
        break;
      case ADF_REFERENCE_LABEL:
        adf.referenceLabel = s.value;
        break;
      case ADF_CUSTOMER_LABEL:
        adf.customerLabel = s.value;
        break;
      case ADF_TERMINAL_LABEL:
        adf.terminalLabel = s.value;
        break;
      case ADF_PURPOSE_OF_TRANSACTION:
        adf.purposeOfTransaction = s.value;
        break;
      case ADF_ADDITIONAL_CONSUMER_DATA_REQUEST:
        adf.additionalConsumerDataRequest = s.value;
        break;
      default:
        adf.rfuFields = adf.rfuFields ?? [];
        adf.rfuFields.push({ id: s.id, value: s.value });
    }
  }

  return adf;
}

function decodeLanguageTemplate(value: string): LanguageTemplate {
  const subs = parseTLV(value);
  const lt: LanguageTemplate = { languagePreference: "" };

  for (const s of subs) {
    switch (s.id) {
      case LANG_PREFERENCE:
        lt.languagePreference = s.value;
        break;
      case LANG_MERCHANT_NAME:
        lt.merchantName = s.value;
        break;
      case LANG_MERCHANT_CITY:
        lt.merchantCity = s.value;
        break;
      default:
        lt.rfuFields = lt.rfuFields ?? [];
        lt.rfuFields.push({ id: s.id, value: s.value });
    }
  }

  return lt;
}

function decodeUnreservedTemplate(
  id: string,
  value: string,
): UnreservedTemplate {
  const subs = parseTLV(value);
  const ut: UnreservedTemplate = { id, globallyUniqueID: "" };

  for (const s of subs) {
    if (s.id === MAI_GLOBALLY_UNIQUE_ID) {
      ut.globallyUniqueID = s.value;
    } else {
      ut.subFields = ut.subFields ?? [];
      ut.subFields.push({ id: s.id, value: s.value });
    }
  }

  return ut;
}
