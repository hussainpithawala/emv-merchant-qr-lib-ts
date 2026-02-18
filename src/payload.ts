import {
  TIP_INDICATOR_PROMPT_CONSUMER,
  TIP_INDICATOR_FIXED_CONVENIENCE_FEE,
  TIP_INDICATOR_PERCENTAGE_FEE,
  MAI_GLOBALLY_UNIQUE_ID,
  PROMPT_VALUE,
} from "./constants";
import { EMVQRError, EMVQRMissingRequiredError } from "./errors";
import {
  MerchantAccountInfo,
  AdditionalDataField,
  LanguageTemplate,
  UnreservedTemplate,
  DataObject,
} from "./types";

// ---------------------------------------------------------------------------
// Payload class
// ---------------------------------------------------------------------------

/**
 * Top-level decoded EMV QR Code payload.
 *
 * Construct via {@link newPayload} (sets `payloadFormatIndicator = "01"`) or
 * directly. Use {@link encode} / {@link decode} to serialise and deserialise.
 */
export class Payload {
  /** Always `"01"` for the current specification version. */
  payloadFormatIndicator = "01";

  /** All Merchant Account Information entries (IDs `"02"`–`"51"`). */
  merchantAccountInfos: MerchantAccountInfo[] = [];

  merchantCategoryCode = "";

  /** ISO 4217 numeric currency code, e.g. `"840"` (USD) or `"356"` (INR). */
  transactionCurrency = "";

  /** Omit (`''`) when the consumer enters the amount in their QR app. */
  transactionAmount = "";

  /** `""` | `"01"` | `"02"` | `"03"` — see `TIP_INDICATOR_*` constants. */
  tipOrConvenienceIndicator = "";
  valueConvenienceFeeFixed = "";
  valueConvenienceFeePercent = "";

  countryCode = "";
  merchantName = "";
  merchantCity = "";
  postalCode = "";

  additionalData: AdditionalDataField | null = null;
  languageTemplate: LanguageTemplate | null = null;
  unreservedTemplates: UnreservedTemplate[] = [];

  /** Four-character CRC16-CCITT hex value (upper-case). Populated on decode. */
  crc = "";

  /** Any unrecognised top-level fields (forward compatibility). */
  rfuFields: DataObject[] = [];

  // -------------------------------------------------------------------------
  // MAI helpers
  // -------------------------------------------------------------------------

  /**
   * Adds a primitive Merchant Account Information entry (IDs `"02"`–`"25"`).
   *
   * Pass an empty string for `id` to use the next available ID automatically.
   *
   * @throws {@link EMVQRError} if the ID is outside the valid primitive range.
   */
  addPrimitiveMerchantAccount(id: string, value: string): void {
    const resolvedId = id === "" ? this._nextPrimitiveMAIId() : id;
    const n = parseInt(resolvedId, 10);
    if (isNaN(n) || n < 2 || n > 25) {
      throw new EMVQRError(
        `emvqr: primitive MAI ID must be 02–25, got "${resolvedId}"`,
      );
    }
    this.merchantAccountInfos.push(new MerchantAccountInfo(resolvedId, value));
  }

  /**
   * Adds a template Merchant Account Information entry (IDs `"26"`–`"51"`)
   * with the given Globally Unique ID and optional additional sub-fields.
   *
   * Pass an empty string for `id` to use the next available template ID.
   *
   * @throws {@link EMVQRError} if the ID is outside the valid template range.
   */
  addTemplateMerchantAccount(
    id: string,
    globallyUniqueID: string,
    ...extra: DataObject[]
  ): void {
    const resolvedId = id === "" ? this._nextTemplateMAIId() : id;
    const n = parseInt(resolvedId, 10);
    if (isNaN(n) || n < 26 || n > 51) {
      throw new EMVQRError(
        `emvqr: template MAI ID must be 26–51, got "${resolvedId}"`,
      );
    }
    const subFields: DataObject[] = [
      { id: MAI_GLOBALLY_UNIQUE_ID, value: globallyUniqueID },
      ...extra,
    ];
    this.merchantAccountInfos.push(
      new MerchantAccountInfo(resolvedId, "", subFields),
    );
  }

  private _nextPrimitiveMAIId(): string {
    const used = new Set(
      this.merchantAccountInfos.map((m) => parseInt(m.id, 10)),
    );
    for (let i = 2; i <= 25; i++) {
      if (!used.has(i)) return String(i).padStart(2, "0");
    }
    throw new EMVQRError("emvqr: no available primitive MAI IDs (02–25)");
  }

  private _nextTemplateMAIId(): string {
    const used = new Set(
      this.merchantAccountInfos.map((m) => parseInt(m.id, 10)),
    );
    for (let i = 26; i <= 51; i++) {
      if (!used.has(i)) return String(i).padStart(2, "0");
    }
    throw new EMVQRError("emvqr: no available template MAI IDs (26–51)");
  }

  // -------------------------------------------------------------------------
  // Convenience fee / tip helpers
  // -------------------------------------------------------------------------

  /**
   * Configures a fixed convenience fee.
   * The consumer app adds `amount` automatically — no consumer input needed.
   */
  setFixedConvenienceFee(amount: string): void {
    this.tipOrConvenienceIndicator = TIP_INDICATOR_FIXED_CONVENIENCE_FEE;
    this.valueConvenienceFeeFixed = amount;
    this.valueConvenienceFeePercent = "";
  }

  /**
   * Configures a percentage-based convenience fee.
   * `percent` is a string like `"3.00"` meaning 3%.
   */
  setPercentageConvenienceFee(percent: string): void {
    this.tipOrConvenienceIndicator = TIP_INDICATOR_PERCENTAGE_FEE;
    this.valueConvenienceFeePercent = percent;
    this.valueConvenienceFeeFixed = "";
  }

  /**
   * Configures the payload to prompt the consumer to enter a tip.
   * The consumer app **must** allow the consumer to choose no tip.
   */
  setPromptForTip(): void {
    this.tipOrConvenienceIndicator = TIP_INDICATOR_PROMPT_CONSUMER;
    this.valueConvenienceFeeFixed = "";
    this.valueConvenienceFeePercent = "";
  }

  // -------------------------------------------------------------------------
  // Additional Data Field helper
  // -------------------------------------------------------------------------

  /**
   * Convenience method for setting Additional Data Field values via a callback.
   *
   * @example
   * ```ts
   * payload.setAdditionalData((adf) => {
   *   adf.loyaltyNumber = PROMPT_VALUE;
   *   adf.storeLabel = 'Main Branch';
   * });
   * ```
   */
  setAdditionalData(fn: (adf: AdditionalDataField) => void): void {
    if (!this.additionalData) {
      this.additionalData = {};
    }
    fn(this.additionalData);
  }

  // -------------------------------------------------------------------------
  // Language Template helper
  // -------------------------------------------------------------------------

  /**
   * Sets the Merchant Information Language Template.
   *
   * @param lang - BCP-47 language tag, e.g. `"hi"`, `"es"`.
   * @param name - Merchant name in the alternate language.
   * @param city - Merchant city in the alternate language. Pass `""` to omit.
   */
  setLanguageTemplate(lang: string, name: string, city: string): void {
    this.languageTemplate = { languagePreference: lang };
    if (name) this.languageTemplate.merchantName = name;
    if (city) this.languageTemplate.merchantCity = city;
  }

  // -------------------------------------------------------------------------
  // Computed helpers
  // -------------------------------------------------------------------------

  /**
   * Returns the total transaction amount including any fixed or
   * percentage-based convenience fee.
   *
   * @throws {@link EMVQRError} if `transactionAmount` is absent or unparseable.
   */
  totalAmount(): number {
    if (!this.transactionAmount) {
      throw new EMVQRError("emvqr: transactionAmount not present in payload");
    }
    const base = parseFloat(this.transactionAmount);
    if (isNaN(base)) {
      throw new EMVQRError(
        `emvqr: invalid transactionAmount "${this.transactionAmount}"`,
      );
    }

    if (
      this.tipOrConvenienceIndicator === TIP_INDICATOR_FIXED_CONVENIENCE_FEE
    ) {
      if (!this.valueConvenienceFeeFixed) return base;
      const fee = parseFloat(this.valueConvenienceFeeFixed);
      if (isNaN(fee)) {
        throw new EMVQRError(
          `emvqr: invalid valueConvenienceFeeFixed "${this.valueConvenienceFeeFixed}"`,
        );
      }
      return base + fee;
    }

    if (this.tipOrConvenienceIndicator === TIP_INDICATOR_PERCENTAGE_FEE) {
      if (!this.valueConvenienceFeePercent) return base;
      const pct = parseFloat(this.valueConvenienceFeePercent);
      if (isNaN(pct)) {
        throw new EMVQRError(
          `emvqr: invalid valueConvenienceFeePercent "${this.valueConvenienceFeePercent}"`,
        );
      }
      return base + base * (pct / 100);
    }

    return base;
  }

  /**
   * Reports whether the consumer app should prompt the consumer to enter
   * a loyalty number.
   */
  loyaltyNumberRequired(): boolean {
    return this.additionalData?.loyaltyNumber === PROMPT_VALUE;
  }

  /**
   * Reports whether the consumer app should prompt the consumer to enter
   * a mobile number.
   */
  mobileNumberRequired(): boolean {
    return this.additionalData?.mobileNumber === PROMPT_VALUE;
  }

  /**
   * Returns the merchant name for the given BCP-47 language tag.
   * Falls back to the primary `merchantName` if no alternate template
   * is present or if the language does not match.
   */
  preferredMerchantName(lang: string): string {
    if (
      this.languageTemplate?.merchantName &&
      this.languageTemplate.languagePreference === lang
    ) {
      return this.languageTemplate.merchantName;
    }
    return this.merchantName;
  }

  /**
   * Returns the merchant city for the given language, falling back to
   * the primary `merchantCity`.
   */
  preferredMerchantCity(lang: string): string {
    if (
      this.languageTemplate?.merchantCity &&
      this.languageTemplate.languagePreference === lang
    ) {
      return this.languageTemplate.merchantCity;
    }
    return this.merchantCity;
  }

  /**
   * Reports whether the payload contains more than one Merchant Account
   * Information entry, indicating multi-network (e.g. UPI + RuPay) support.
   */
  hasMultipleNetworks(): boolean {
    return this.merchantAccountInfos.length > 1;
  }
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/**
 * Creates a new Payload pre-populated with `payloadFormatIndicator = "01"`.
 */
export function newPayload(): Payload {
  return new Payload();
}

// ---------------------------------------------------------------------------
// Internal validation (used by encode.ts)
// ---------------------------------------------------------------------------

export function validatePayload(p: Payload | null): void {
  if (!p) {
    throw new EMVQRMissingRequiredError("payload must not be null");
  }

  const required: Array<[string, string]> = [
    ["merchantCategoryCode", p.merchantCategoryCode],
    ["transactionCurrency", p.transactionCurrency],
    ["countryCode", p.countryCode],
    ["merchantName", p.merchantName],
    ["merchantCity", p.merchantCity],
  ];

  for (const [name, val] of required) {
    if (!val) throw new EMVQRMissingRequiredError(name);
  }

  if (p.merchantAccountInfos.length === 0) {
    throw new EMVQRMissingRequiredError(
      "at least one merchantAccountInfo is required",
    );
  }

  const validIndicators = [
    "",
    TIP_INDICATOR_PROMPT_CONSUMER,
    TIP_INDICATOR_FIXED_CONVENIENCE_FEE,
    TIP_INDICATOR_PERCENTAGE_FEE,
  ];
  if (!validIndicators.includes(p.tipOrConvenienceIndicator)) {
    throw new EMVQRError(
      `emvqr: invalid tipOrConvenienceIndicator "${p.tipOrConvenienceIndicator}" (must be "01", "02", or "03")`,
    );
  }
}
