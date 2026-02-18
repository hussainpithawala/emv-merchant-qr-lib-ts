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
  ID_MERCHANT_INFO_LANGUAGE_TEMPLATE,
  ID_CRC,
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
  TIP_INDICATOR_FIXED_CONVENIENCE_FEE,
  TIP_INDICATOR_PERCENTAGE_FEE,
} from "./constants";
import { EMVQRError } from "./errors";
import {
  MerchantAccountInfo,
  AdditionalDataField,
  LanguageTemplate,
  UnreservedTemplate,
  EncodeOptions,
} from "./types";
import { encodeTLV } from "./tlv";
import { crc16CCITT, crcToString } from "./crc";
import { Payload, validatePayload } from "./payload";

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Serialises a {@link Payload} into a raw EMV QR Code string, computing and
 * appending the CRC16-CCITT checksum automatically.
 *
 * Field ordering follows the EMV QRCPS v1.0 specification (IDs 00 → 51 →
 * 52–64 → 80–99) to produce a deterministic, spec-compliant string.
 *
 * @throws {@link EMVQRMissingRequiredError} for missing required fields.
 * @throws {@link EMVQRError} for values exceeding the 99-char TLV limit.
 */
export function encode(payload: Payload): string {
  return encodeWithOptions(payload, {});
}

/**
 * Serialises a {@link Payload} with explicit options.
 */
export function encodeWithOptions(
  payload: Payload,
  opts: EncodeOptions,
): string {
  validatePayload(payload);

  const parts: string[] = [];

  // ID "00" — Payload Format Indicator (always first)
  const pfi =
    opts.payloadFormatIndicator || payload.payloadFormatIndicator || "01";
  parts.push(encodeTLV(ID_PAYLOAD_FORMAT_INDICATOR, pfi));

  // IDs "02"–"51" — Merchant Account Informations
  for (const mai of payload.merchantAccountInfos) {
    parts.push(encodeMerchantAccountInfo(mai));
  }

  // ID "52" — Merchant Category Code
  parts.push(
    encodeTLV(ID_MERCHANT_CATEGORY_CODE, payload.merchantCategoryCode),
  );

  // ID "53" — Transaction Currency
  parts.push(encodeTLV(ID_TRANSACTION_CURRENCY, payload.transactionCurrency));

  // ID "54" — Transaction Amount (optional)
  if (payload.transactionAmount) {
    parts.push(encodeTLV(ID_TRANSACTION_AMOUNT, payload.transactionAmount));
  }

  // ID "55"–"57" — Tip or Convenience Indicator + fee values (optional)
  if (payload.tipOrConvenienceIndicator) {
    parts.push(
      encodeTLV(
        ID_TIP_OR_CONVENIENCE_INDICATOR,
        payload.tipOrConvenienceIndicator,
      ),
    );
    if (
      payload.tipOrConvenienceIndicator ===
        TIP_INDICATOR_FIXED_CONVENIENCE_FEE &&
      payload.valueConvenienceFeeFixed
    ) {
      parts.push(
        encodeTLV(
          ID_VALUE_CONVENIENCE_FEE_FIXED,
          payload.valueConvenienceFeeFixed,
        ),
      );
    }
    if (
      payload.tipOrConvenienceIndicator === TIP_INDICATOR_PERCENTAGE_FEE &&
      payload.valueConvenienceFeePercent
    ) {
      parts.push(
        encodeTLV(
          ID_VALUE_CONVENIENCE_FEE_PERCENT,
          payload.valueConvenienceFeePercent,
        ),
      );
    }
  }

  // ID "58" — Country Code
  parts.push(encodeTLV(ID_COUNTRY_CODE, payload.countryCode));

  // ID "59" — Merchant Name
  parts.push(encodeTLV(ID_MERCHANT_NAME, payload.merchantName));

  // ID "60" — Merchant City
  parts.push(encodeTLV(ID_MERCHANT_CITY, payload.merchantCity));

  // ID "61" — Postal Code (optional)
  if (payload.postalCode) {
    parts.push(encodeTLV(ID_POSTAL_CODE, payload.postalCode));
  }

  // ID "62" — Additional Data Field Template (optional)
  if (payload.additionalData) {
    parts.push(encodeAdditionalDataField(payload.additionalData));
  }

  // ID "64" — Merchant Information Language Template (optional)
  if (payload.languageTemplate) {
    parts.push(encodeLanguageTemplate(payload.languageTemplate));
  }

  // IDs "80"–"99" — Unreserved Templates (optional)
  for (const ut of payload.unreservedTemplates) {
    parts.push(encodeUnreservedTemplate(ut));
  }

  // RFU top-level fields
  for (const rfu of payload.rfuFields) {
    parts.push(encodeTLV(rfu.id, rfu.value));
  }

  // ID "63" — CRC (always last)
  // CRC covers everything up to and including the "6304" prefix.
  const body = parts.join("");
  const crcInput = body + `${ID_CRC}04`;
  const crcValue = crc16CCITT(crcInput);
  parts.push(`${ID_CRC}04${crcToString(crcValue)}`);

  return parts.join("");
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

function encodeMerchantAccountInfo(mai: MerchantAccountInfo): string {
  if (mai.isTemplate()) {
    const inner = mai.subFields
      .map((sf) => encodeTLV(sf.id, sf.value))
      .join("");
    return encodeTLV(mai.id, inner);
  }
  return encodeTLV(mai.id, mai.value);
}

function encodeAdditionalDataField(adf: AdditionalDataField): string {
  const pairs: Array<[string, string | undefined]> = [
    [ADF_BILL_NUMBER, adf.billNumber],
    [ADF_MOBILE_NUMBER, adf.mobileNumber],
    [ADF_STORE_LABEL, adf.storeLabel],
    [ADF_LOYALTY_NUMBER, adf.loyaltyNumber],
    [ADF_REFERENCE_LABEL, adf.referenceLabel],
    [ADF_CUSTOMER_LABEL, adf.customerLabel],
    [ADF_TERMINAL_LABEL, adf.terminalLabel],
    [ADF_PURPOSE_OF_TRANSACTION, adf.purposeOfTransaction],
    [ADF_ADDITIONAL_CONSUMER_DATA_REQUEST, adf.additionalConsumerDataRequest],
  ];

  let inner = pairs
    .filter(([, val]) => !!val)
    .map(([id, val]) => encodeTLV(id, val!))
    .join("");

  // RFU sub-fields
  for (const rfu of adf.rfuFields ?? []) {
    inner += encodeTLV(rfu.id, rfu.value);
  }

  try {
    return encodeTLV(ID_ADDITIONAL_DATA_FIELD_TEMPLATE, inner);
  } catch (err) {
    throw new EMVQRError(
      `emvqr: encoding additional data field: ${(err as Error).message}`,
    );
  }
}

function encodeLanguageTemplate(lt: LanguageTemplate): string {
  let inner = "";
  if (lt.languagePreference)
    inner += encodeTLV(LANG_PREFERENCE, lt.languagePreference);
  if (lt.merchantName) inner += encodeTLV(LANG_MERCHANT_NAME, lt.merchantName);
  if (lt.merchantCity) inner += encodeTLV(LANG_MERCHANT_CITY, lt.merchantCity);
  for (const rfu of lt.rfuFields ?? []) {
    inner += encodeTLV(rfu.id, rfu.value);
  }
  return encodeTLV(ID_MERCHANT_INFO_LANGUAGE_TEMPLATE, inner);
}

function encodeUnreservedTemplate(ut: UnreservedTemplate): string {
  const n = parseInt(ut.id, 10);
  if (isNaN(n) || n < 80 || n > 99) {
    throw new EMVQRError(
      `emvqr: unreserved template ID "${ut.id}" must be 80–99`,
    );
  }
  let inner = "";
  if (ut.globallyUniqueID)
    inner += encodeTLV(MAI_GLOBALLY_UNIQUE_ID, ut.globallyUniqueID);
  for (const sf of ut.subFields ?? []) {
    inner += encodeTLV(sf.id, sf.value);
  }
  return encodeTLV(ut.id, inner);
}
