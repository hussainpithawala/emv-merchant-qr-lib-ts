/**
 * Bharat QR / NPCI India test suite
 *
 * All scenarios use:
 *   Currency  : 356 (INR, ISO 4217)
 *   Country   : IN
 *   NPCI GUID : A000000524 (production Application GUID)
 *
 * Network layout in full Bharat QR (NPCI circular, Sept 2017):
 *   MAI ID 26 → UPI VPA  (GUID A000000524, sub-field [01] = VPA)
 *   MAI ID 27 → RuPay    (GUID A000000524, sub-field [01] = acquirer cred)
 */

import {
  newPayload,
  encode,
  decode,
  decodeWithOptions,
  MerchantAccountInfo,
  PROMPT_VALUE,
  TIP_INDICATOR_PROMPT_CONSUMER,
  TIP_INDICATOR_FIXED_CONVENIENCE_FEE,
  TIP_INDICATOR_PERCENTAGE_FEE,
  EMVQRCRCMismatchError,
  EMVQRMissingRequiredError,
  EMVQRError,
} from "../src/index";

// ---------------------------------------------------------------------------
// Test constants — Indian payment context
// ---------------------------------------------------------------------------

const INR = "356";
const NPCI_GUID = "A000000524";
const HDFC_ACQUIRER_MID = "4403847000746908";

const UPI_VPA_KIRANA = "sharmakirana.mumbai@icici";
const UPI_VPA_HOTEL = "saravana.chennai@hdfcbank";
const UPI_VPA_MEDICAL = "apollopharmacy.del@axis";
const UPI_VPA_UTILITY = "bescom.bengaluru@sbi";

// ---------------------------------------------------------------------------
// Helper — build a minimal Bharat QR Payload
// ---------------------------------------------------------------------------

function indianBase() {
  const p = newPayload();
  p.addTemplateMerchantAccount("26", NPCI_GUID, {
    id: "01",
    value: UPI_VPA_KIRANA,
  });
  p.merchantCategoryCode = "5411"; // Grocery Stores
  p.transactionCurrency = INR;
  p.countryCode = "IN";
  p.merchantName = "Sharma Kirana Store";
  p.merchantCity = "Mumbai";
  return p;
}

// =============================================================================
// CRC round-trip
// =============================================================================

describe("CRC — Bharat QR round-trip", () => {
  it("a freshly-encoded Indian payload passes CRC verification", () => {
    const raw = encode(indianBase());
    expect(() => decode(raw)).not.toThrow();
  });

  it("corrupting the CRC triggers EMVQRCRCMismatchError", () => {
    const raw = encode(indianBase());
    const corrupted = raw.slice(0, -4) + "0000";
    expect(() => decode(corrupted)).toThrow(EMVQRCRCMismatchError);
  });

  it("skipCRCValidation bypasses the check", () => {
    const raw = encode(indianBase());
    const corrupted = raw.slice(0, -4) + "0000";
    expect(() =>
      decodeWithOptions(corrupted, { skipCRCValidation: true }),
    ).not.toThrow();
  });
});

// =============================================================================
// Scenario 1 — Static Kirana Store QR (Mumbai)
// Printed sticker; no amount encoded — consumer enters it in their UPI app.
// =============================================================================

describe("Scenario 1 — Static Kirana Store QR (Mumbai)", () => {
  it("encodes and decodes all fields correctly", () => {
    const p = newPayload();
    p.addPrimitiveMerchantAccount("02", HDFC_ACQUIRER_MID);
    p.merchantCategoryCode = "5411";
    p.transactionCurrency = INR;
    p.countryCode = "IN";
    p.merchantName = "Sharma Kirana Store";
    p.merchantCity = "Mumbai";
    p.postalCode = "400001"; // Mumbai GPO

    const raw = encode(p);
    const d = decode(raw);

    expect(d.payloadFormatIndicator).toBe("01");
    expect(d.merchantCategoryCode).toBe("5411");
    expect(d.transactionCurrency).toBe(INR);
    expect(d.countryCode).toBe("IN");
    expect(d.merchantName).toBe("Sharma Kirana Store");
    expect(d.merchantCity).toBe("Mumbai");
    expect(d.postalCode).toBe("400001");
    expect(d.merchantAccountInfos).toHaveLength(1);
    expect(d.merchantAccountInfos[0].value).toBe(HDFC_ACQUIRER_MID);
    // Static QR — no amount
    expect(d.transactionAmount).toBeFalsy();
  });
});

// =============================================================================
// Scenario 2 — Dynamic QR with Transaction Amount (₹450)
// =============================================================================

describe("Scenario 2 — Dynamic QR with amount", () => {
  it("locks the amount in the QR; consumer cannot alter it", () => {
    const p = indianBase();
    p.transactionAmount = "450.00";

    const d = decode(encode(p));
    expect(d.transactionAmount).toBe("450.00");
    expect(d.transactionCurrency).toBe(INR);
  });
});

// =============================================================================
// Scenario 3 — Full Bharat QR: UPI + RuPay (multi-network)
// MAI ID=26 = UPI VPA; MAI ID=27 = RuPay acquirer credential.
// =============================================================================

describe("Scenario 3 — Full Bharat QR: UPI + RuPay", () => {
  it("encodes both networks and detects multi-network flag", () => {
    const p = newPayload();
    p.addTemplateMerchantAccount("26", NPCI_GUID, {
      id: "01",
      value: UPI_VPA_KIRANA,
    });
    p.addTemplateMerchantAccount("27", NPCI_GUID, {
      id: "01",
      value: HDFC_ACQUIRER_MID,
    });
    p.merchantCategoryCode = "5411";
    p.transactionCurrency = INR;
    p.transactionAmount = "350.00";
    p.countryCode = "IN";
    p.merchantName = "Sharma Kirana Store";
    p.merchantCity = "Mumbai";

    const d = decode(encode(p));

    expect(d.hasMultipleNetworks()).toBe(true);
    expect(d.merchantAccountInfos).toHaveLength(2);

    const upi = d.merchantAccountInfos[0];
    expect(upi.id).toBe("26");
    expect(upi.globallyUniqueID()).toBe(NPCI_GUID);
    expect(upi.subField("01")).toBe(UPI_VPA_KIRANA);

    const rupay = d.merchantAccountInfos[1];
    expect(rupay.id).toBe("27");
    expect(rupay.globallyUniqueID()).toBe(NPCI_GUID);
    expect(rupay.subField("01")).toBe(HDFC_ACQUIRER_MID);
  });

  it("auto-assigns IDs 26 and 27 when id is empty string", () => {
    const p = newPayload();
    p.addTemplateMerchantAccount("", NPCI_GUID, {
      id: "01",
      value: UPI_VPA_KIRANA,
    });
    p.addTemplateMerchantAccount("", NPCI_GUID, {
      id: "01",
      value: HDFC_ACQUIRER_MID,
    });
    expect(p.merchantAccountInfos[0].id).toBe("26");
    expect(p.merchantAccountInfos[1].id).toBe("27");
  });
});

// =============================================================================
// Scenario 4 — Restaurant with Fixed Convenience Fee (Chennai)
// ₹800 + ₹25 packaging fee = ₹825
// =============================================================================

describe("Scenario 4 — Restaurant with fixed convenience fee", () => {
  it("adds ₹25 to ₹800 and totalAmount() returns ₹825", () => {
    const p = newPayload();
    p.addTemplateMerchantAccount("26", NPCI_GUID, {
      id: "01",
      value: UPI_VPA_HOTEL,
    });
    p.merchantCategoryCode = "5812"; // Eating Places
    p.transactionCurrency = INR;
    p.transactionAmount = "800";
    p.countryCode = "IN";
    p.merchantName = "Saravana Bhavan";
    p.merchantCity = "Chennai";
    p.setFixedConvenienceFee("25");

    const d = decode(encode(p));

    expect(d.tipOrConvenienceIndicator).toBe(
      TIP_INDICATOR_FIXED_CONVENIENCE_FEE,
    );
    expect(d.valueConvenienceFeeFixed).toBe("25");
    expect(d.totalAmount()).toBe(825);
  });
});

// =============================================================================
// Scenario 5 — Restaurant with Tip Prompt (Bengaluru)
// =============================================================================

describe("Scenario 5 — Restaurant with tip prompt", () => {
  it('sets indicator "01" and clears fee fields', () => {
    const p = newPayload();
    p.addTemplateMerchantAccount("26", NPCI_GUID, {
      id: "01",
      value: "karavalli.bengaluru@upi",
    });
    p.merchantCategoryCode = "5812";
    p.transactionCurrency = INR;
    p.transactionAmount = "1200";
    p.countryCode = "IN";
    p.merchantName = "Karavalli Restaurant";
    p.merchantCity = "Bengaluru";
    p.setPromptForTip();

    const d = decode(encode(p));

    expect(d.tipOrConvenienceIndicator).toBe(TIP_INDICATOR_PROMPT_CONSUMER);
    expect(d.valueConvenienceFeeFixed).toBeFalsy();
    expect(d.valueConvenienceFeePercent).toBeFalsy();
  });
});

// =============================================================================
// Scenario 6 — Electricity Bill with Percentage Surcharge (Bengaluru)
// ₹5000 + 1.50% = ₹5075
// =============================================================================

describe("Scenario 6 — Utility bill with percentage surcharge", () => {
  it("applies 1.50% to ₹5000 and totalAmount() returns ₹5075", () => {
    const p = newPayload();
    p.addTemplateMerchantAccount("26", NPCI_GUID, {
      id: "01",
      value: UPI_VPA_UTILITY,
    });
    p.merchantCategoryCode = "4900"; // Utilities
    p.transactionCurrency = INR;
    p.transactionAmount = "5000";
    p.countryCode = "IN";
    p.merchantName = "BESCOM Payments";
    p.merchantCity = "Bengaluru";
    p.setPercentageConvenienceFee("1.50");

    const d = decode(encode(p));

    expect(d.tipOrConvenienceIndicator).toBe(TIP_INDICATOR_PERCENTAGE_FEE);
    expect(d.valueConvenienceFeePercent).toBe("1.50");
    expect(d.totalAmount()).toBe(5075);
  });
});

// =============================================================================
// Scenario 7 — Additional Data: Loyalty Number Prompt (Pharmacy, Delhi)
// =============================================================================

describe("Scenario 7 — Additional Data: loyalty number prompt", () => {
  it("encodes PROMPT_VALUE and loyaltyNumberRequired() returns true", () => {
    const p = newPayload();
    p.addTemplateMerchantAccount("26", NPCI_GUID, {
      id: "01",
      value: UPI_VPA_MEDICAL,
    });
    p.merchantCategoryCode = "5912"; // Drug Stores
    p.transactionCurrency = INR;
    p.transactionAmount = "650";
    p.countryCode = "IN";
    p.merchantName = "Apollo Pharmacy";
    p.merchantCity = "New Delhi";
    p.setAdditionalData((adf) => {
      adf.loyaltyNumber = PROMPT_VALUE;
      adf.storeLabel = "CP Branch";
    });

    const d = decode(encode(p));

    expect(d.loyaltyNumberRequired()).toBe(true);
    expect(d.additionalData?.loyaltyNumber).toBe(PROMPT_VALUE);
    expect(d.additionalData?.storeLabel).toBe("CP Branch");
  });
});

// =============================================================================
// Scenario 8 — Additional Data: All Nine Sub-Fields
//
// Inner TLV byte accounting (must total ≤ 99):
//   [01] "INV2024"  → 0107INV2024  = 11
//   [02] "***"      → 0203***      =  7
//   [03] "Main"     → 0304Main     =  8
//   [04] "LY001"    → 0405LY001    =  9
//   [05] "ORD01"    → 0505ORD01    =  9
//   [06] "C01"      → 0603C01      =  7
//   [07] "T01"      → 0703T01      =  7
//   [08] "Buy"      → 0803Buy      =  7
//   [09] "AME"      → 0903AME      =  7
//   Total = 72 chars ✓
// =============================================================================

describe("Scenario 8 — Additional Data: all nine sub-fields", () => {
  it("round-trips all ADF sub-fields correctly", () => {
    const p = indianBase();
    p.setAdditionalData((adf) => {
      adf.billNumber = "INV2024";
      adf.mobileNumber = "***";
      adf.storeLabel = "Main";
      adf.loyaltyNumber = "LY001";
      adf.referenceLabel = "ORD01";
      adf.customerLabel = "C01";
      adf.terminalLabel = "T01";
      adf.purposeOfTransaction = "Buy";
      adf.additionalConsumerDataRequest = "AME";
    });

    const d = decode(encode(p));
    const adf = d.additionalData!;

    expect(adf.billNumber).toBe("INV2024");
    expect(adf.mobileNumber).toBe("***");
    expect(adf.storeLabel).toBe("Main");
    expect(adf.loyaltyNumber).toBe("LY001");
    expect(adf.referenceLabel).toBe("ORD01");
    expect(adf.customerLabel).toBe("C01");
    expect(adf.terminalLabel).toBe("T01");
    expect(adf.purposeOfTransaction).toBe("Buy");
    expect(adf.additionalConsumerDataRequest).toBe("AME");
    expect(d.mobileNumberRequired()).toBe(true);
  });
});

// =============================================================================
// Scenario 9 — Alternate Language Template: Hindi Merchant Name
// Language template inner: [00]"hi" + [01]"Sharma Kiraane" = 24 chars ✓
// =============================================================================

describe("Scenario 9 — Alternate Language Template: Hindi", () => {
  it('returns Hindi name for "hi" consumer and English for others', () => {
    const p = indianBase();
    p.merchantName = "Sharma Kirana Store";
    p.setLanguageTemplate("hi", "Sharma Kiraane", "");

    const d = decode(encode(p));

    expect(d.languageTemplate?.languagePreference).toBe("hi");
    expect(d.languageTemplate?.merchantName).toBe("Sharma Kiraane");
    expect(d.preferredMerchantName("hi")).toBe("Sharma Kiraane");
    expect(d.preferredMerchantName("en")).toBe("Sharma Kirana Store");
    expect(d.preferredMerchantCity("hi")).toBe("Mumbai"); // city not localised → fallback
  });

  it("falls back to primary name for any language when no template is set", () => {
    const d = decode(encode(indianBase()));
    expect(d.preferredMerchantName("hi")).toBe("Sharma Kirana Store");
    expect(d.preferredMerchantName("ta")).toBe("Sharma Kirana Store");
  });
});

// =============================================================================
// Scenario 10 — NPCI Unreserved Template (ID=80)
// Inner: [00]"A000000524NPCI" + [01]"TXN1234" = 29 chars ✓
// =============================================================================

describe("Scenario 10 — Unreserved Template (NPCI proprietary)", () => {
  it("encodes and decodes the NPCI proprietary template", () => {
    const p = indianBase();
    p.unreservedTemplates = [
      {
        id: "80",
        globallyUniqueID: "A000000524NPCI",
        subFields: [{ id: "01", value: "TXN1234" }],
      },
    ];

    const d = decode(encode(p));

    expect(d.unreservedTemplates).toHaveLength(1);
    expect(d.unreservedTemplates[0].id).toBe("80");
    expect(d.unreservedTemplates[0].globallyUniqueID).toBe("A000000524NPCI");
    expect(d.unreservedTemplates[0].subFields?.[0]).toEqual({
      id: "01",
      value: "TXN1234",
    });
  });
});

// =============================================================================
// Scenario 11 — Postal Code (Mumbai PIN)
// =============================================================================

describe("Scenario 11 — Postal Code", () => {
  it("encodes and decodes a 6-digit Indian PIN code", () => {
    const p = indianBase();
    p.postalCode = "400001"; // Mumbai GPO

    expect(decode(encode(p)).postalCode).toBe("400001");
  });
});

// =============================================================================
// Validation tests
// =============================================================================

describe("Encode — missing required fields", () => {
  const cases: Array<[string, (p: ReturnType<typeof indianBase>) => void]> = [
    [
      "no MAI",
      (p) => {
        p.merchantAccountInfos = [];
      },
    ],
    [
      "no MCC",
      (p) => {
        p.merchantCategoryCode = "";
      },
    ],
    [
      "no currency",
      (p) => {
        p.transactionCurrency = "";
      },
    ],
    [
      "no country",
      (p) => {
        p.countryCode = "";
      },
    ],
    [
      "no merchantName",
      (p) => {
        p.merchantName = "";
      },
    ],
    [
      "no merchantCity",
      (p) => {
        p.merchantCity = "";
      },
    ],
  ];

  for (const [label, mutate] of cases) {
    it(`throws EMVQRMissingRequiredError when ${label}`, () => {
      const p = indianBase();
      mutate(p);
      expect(() => encode(p)).toThrow(EMVQRMissingRequiredError);
    });
  }

  it("throws EMVQRError for an invalid tipOrConvenienceIndicator", () => {
    const p = indianBase();
    p.tipOrConvenienceIndicator = "99";
    expect(() => encode(p)).toThrow(EMVQRError);
  });
});

// =============================================================================
// MerchantAccountInfo method tests
// =============================================================================

describe("MerchantAccountInfo", () => {
  it("isTemplate() returns true for IDs 26–51", () => {
    const mai = new MerchantAccountInfo("26", "", []);
    expect(mai.isTemplate()).toBe(true);
  });

  it("isTemplate() returns false for IDs 02–25", () => {
    const mai = new MerchantAccountInfo("02", HDFC_ACQUIRER_MID);
    expect(mai.isTemplate()).toBe(false);
  });

  it('globallyUniqueID() returns sub-field "00" value', () => {
    const mai = new MerchantAccountInfo("26", "", [
      { id: "00", value: NPCI_GUID },
      { id: "01", value: UPI_VPA_KIRANA },
    ]);
    expect(mai.globallyUniqueID()).toBe(NPCI_GUID);
  });

  it("subField() returns the value for a given sub-field ID", () => {
    const mai = new MerchantAccountInfo("26", "", [
      { id: "00", value: NPCI_GUID },
      { id: "01", value: UPI_VPA_KIRANA },
    ]);
    expect(mai.subField("01")).toBe(UPI_VPA_KIRANA);
  });

  it("subField() returns empty string for an absent sub-field", () => {
    const mai = new MerchantAccountInfo("26", "", []);
    expect(mai.subField("99")).toBe("");
  });
});

// =============================================================================
// totalAmount() tests
// =============================================================================

describe("Payload.totalAmount()", () => {
  it("throws when transactionAmount is absent (static QR)", () => {
    expect(() => indianBase().totalAmount()).toThrow(EMVQRError);
  });

  it("returns base amount when no fee indicator is set", () => {
    const p = indianBase();
    p.transactionAmount = "1500";
    expect(p.totalAmount()).toBe(1500);
  });

  it("adds a fixed fee", () => {
    const p = indianBase();
    p.transactionAmount = "800";
    p.setFixedConvenienceFee("25");
    expect(p.totalAmount()).toBe(825);
  });

  it("applies a percentage fee", () => {
    const p = indianBase();
    p.transactionAmount = "5000";
    p.setPercentageConvenienceFee("1.50");
    expect(p.totalAmount()).toBe(5075);
  });
});

// =============================================================================
// Auto-ID allocation tests
// =============================================================================

describe("Auto-ID allocation", () => {
  it("allocates primitive IDs 02, 03 sequentially", () => {
    const p = newPayload();
    p.addPrimitiveMerchantAccount("", "4403847000746908"); // Visa
    p.addPrimitiveMerchantAccount("", "5555123400007469"); // MC
    expect(p.merchantAccountInfos[0].id).toBe("02");
    expect(p.merchantAccountInfos[1].id).toBe("03");
  });

  it("allocates template IDs 26, 27 sequentially", () => {
    const p = newPayload();
    p.addTemplateMerchantAccount("", NPCI_GUID, {
      id: "01",
      value: UPI_VPA_KIRANA,
    });
    p.addTemplateMerchantAccount("", NPCI_GUID, {
      id: "01",
      value: HDFC_ACQUIRER_MID,
    });
    expect(p.merchantAccountInfos[0].id).toBe("26");
    expect(p.merchantAccountInfos[1].id).toBe("27");
  });

  it("throws for a primitive ID outside 02–25", () => {
    const p = newPayload();
    expect(() => p.addPrimitiveMerchantAccount("01", "v")).toThrow(EMVQRError);
    expect(() => p.addPrimitiveMerchantAccount("26", "v")).toThrow(EMVQRError);
  });

  it("throws for a template ID outside 26–51", () => {
    const p = newPayload();
    expect(() => p.addTemplateMerchantAccount("02", NPCI_GUID)).toThrow(
      EMVQRError,
    );
    expect(() => p.addTemplateMerchantAccount("52", NPCI_GUID)).toThrow(
      EMVQRError,
    );
  });
});

// =============================================================================
// hasMultipleNetworks tests
// =============================================================================

describe("hasMultipleNetworks()", () => {
  it("returns false for a single-MAI payload", () => {
    expect(indianBase().hasMultipleNetworks()).toBe(false);
  });

  it("returns true for a dual-MAI payload", () => {
    const p = indianBase();
    p.addTemplateMerchantAccount("27", NPCI_GUID, {
      id: "01",
      value: HDFC_ACQUIRER_MID,
    });
    expect(p.hasMultipleNetworks()).toBe(true);
  });
});
