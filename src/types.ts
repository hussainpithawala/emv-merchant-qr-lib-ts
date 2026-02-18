import { MAI_GLOBALLY_UNIQUE_ID } from "./constants";

// ---------------------------------------------------------------------------
// Primitive types
// ---------------------------------------------------------------------------

/**
 * A generic TLV data object used for sub-fields and unrecognised fields.
 */
export interface DataObject {
  id: string;
  value: string;
}

// ---------------------------------------------------------------------------
// Merchant Account Information
// ---------------------------------------------------------------------------

/**
 * Represents a Merchant Account Information entry.
 *
 * - **Primitive** (IDs "02"–"25"): `value` holds the raw account string;
 *   `subFields` is empty.
 * - **Template** (IDs "26"–"51"): `subFields` holds nested TLV data objects;
 *   `value` is empty.
 */
export class MerchantAccountInfo {
  /** Two-digit field identifier, e.g. `"02"` or `"26"`. */
  id: string;

  /** Raw value for primitive entries; empty string for template entries. */
  value: string;

  /** Nested sub-data-objects for template entries; empty array for primitive entries. */
  subFields: DataObject[];

  constructor(id: string, value = "", subFields: DataObject[] = []) {
    this.id = id;
    this.value = value;
    this.subFields = subFields;
  }

  /**
   * Returns the Globally Unique ID sub-field value (sub-field `"00"`) for
   * template MAI objects, or an empty string if absent.
   */
  globallyUniqueID(): string {
    return this.subField(MAI_GLOBALLY_UNIQUE_ID);
  }

  /**
   * Returns the value of a sub-field by its two-digit ID,
   * or an empty string if the sub-field is not present.
   */
  subField(subId: string): string {
    const found = this.subFields.find((f) => f.id === subId);
    return found ? found.value : "";
  }

  /**
   * Reports whether this MAI uses template encoding (IDs `"26"`–`"51"`).
   */
  isTemplate(): boolean {
    const n = parseInt(this.id, 10);
    return !isNaN(n) && n >= 26 && n <= 51;
  }
}

// ---------------------------------------------------------------------------
// Additional Data Field (ID "62")
// ---------------------------------------------------------------------------

/**
 * Holds the parsed contents of the Additional Data Field Template (ID `"62"`).
 * All fields are optional; omitted fields are not encoded.
 */
export interface AdditionalDataField {
  /** ID "01" — bill/invoice number or identifier. */
  billNumber?: string;

  /**
   * ID "02" — mobile number associated with the transaction.
   * Use {@link PROMPT_VALUE} (`"***"`) to prompt the consumer for input.
   */
  mobileNumber?: string;

  /** ID "03" — merchant store label. */
  storeLabel?: string;

  /**
   * ID "04" — loyalty programme number.
   * Use {@link PROMPT_VALUE} (`"***"`) to prompt the consumer.
   */
  loyaltyNumber?: string;

  /** ID "05" — reference or order label. */
  referenceLabel?: string;

  /** ID "06" — customer identifier. */
  customerLabel?: string;

  /** ID "07" — POS terminal identifier. */
  terminalLabel?: string;

  /** ID "08" — purpose of the transaction. */
  purposeOfTransaction?: string;

  /**
   * ID "09" — additional consumer data request.
   * Values: `"A"` (address), `"M"` (mobile), `"E"` (email).
   * May be combined, e.g. `"AME"`.
   */
  additionalConsumerDataRequest?: string;

  /** Holds any unrecognised sub-fields for forward compatibility. */
  rfuFields?: DataObject[];
}

// ---------------------------------------------------------------------------
// Merchant Information Language Template (ID "64")
// ---------------------------------------------------------------------------

/**
 * Holds the parsed contents of the Merchant Information Language Template
 * (ID `"64"`). The English name/city in the top-level Payload fields remain
 * the normative values; this template provides alternate-language display names.
 */
export interface LanguageTemplate {
  /** BCP-47 language tag, e.g. `"hi"`, `"es"`, `"zh"`. */
  languagePreference: string;

  /** Merchant name in the alternate language. */
  merchantName?: string;

  /** Merchant city in the alternate language. */
  merchantCity?: string;

  /** Holds any unrecognised sub-fields. */
  rfuFields?: DataObject[];
}

// ---------------------------------------------------------------------------
// Unreserved Template (IDs "80"–"99")
// ---------------------------------------------------------------------------

/**
 * Holds the parsed contents of an Unreserved Template (IDs `"80"`–`"99"`),
 * used for proprietary or domestic payment scheme data.
 */
export interface UnreservedTemplate {
  /** Two-digit template ID, `"80"`–`"99"`. */
  id: string;

  /** Globally Unique ID sub-field (sub-field `"00"`). */
  globallyUniqueID: string;

  /** Additional proprietary sub-fields. */
  subFields?: DataObject[];
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface DecodeOptions {
  /**
   * When `true`, CRC validation is skipped.
   * Useful for testing with partial or hand-crafted payloads.
   */
  skipCRCValidation?: boolean;
}

export interface EncodeOptions {
  /**
   * Overrides the Payload Format Indicator (`"00"`).
   * Defaults to `"01"`.
   */
  payloadFormatIndicator?: string;
}
