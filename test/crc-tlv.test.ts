import { crc16CCITT, crcToString } from "../src/crc";
import { parseTLV, encodeTLV } from "../src/tlv";
import { EMVQRInvalidTLVError, EMVQRError } from "../src/errors";

// =============================================================================
// CRC16-CCITT Tests
// =============================================================================

describe("crc16CCITT", () => {
  it("produces a 16-bit number in range 0x0000–0xFFFF", () => {
    const input =
      "000201021644038470007469085204999953033565802IN5911Raj Medicos6009New Delhi6304";
    const crc = crc16CCITT(input);
    expect(crc).toBeGreaterThanOrEqual(0);
    expect(crc).toBeLessThanOrEqual(0xffff);
  });

  it("is deterministic — same input always produces the same output", () => {
    const input =
      "0002010216some-mid5204520153033565802IN5910Some Store6006Mumbai6304";
    expect(crc16CCITT(input)).toBe(crc16CCITT(input));
  });

  it("changes when input changes", () => {
    const a = crc16CCITT("000201");
    const b = crc16CCITT("000202");
    expect(a).not.toBe(b);
  });

  it("handles an empty string without throwing", () => {
    expect(() => crc16CCITT("")).not.toThrow();
    expect(crc16CCITT("")).toBe(0xffff); // CRC of empty = initial value
  });
});

describe("crcToString", () => {
  it("produces exactly 4 uppercase hex chars", () => {
    const cases: Array<[number, string]> = [
      [0x0000, "0000"],
      [0x00ff, "00FF"],
      [0xffff, "FFFF"],
      [0x1234, "1234"],
      [0xabcd, "ABCD"],
    ];
    for (const [input, expected] of cases) {
      expect(crcToString(input)).toBe(expected);
    }
  });

  it("zero-pads values shorter than 4 hex digits", () => {
    expect(crcToString(0x0001)).toBe("0001");
    expect(crcToString(0x000f)).toBe("000F");
  });
});

// =============================================================================
// TLV Parsing Tests
// =============================================================================

describe("parseTLV", () => {
  it("parses a single TLV object", () => {
    const result = parseTLV("5911ABC Hammers");
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("59");
    expect(result[0].value).toBe("ABC Hammers");
  });

  it('parses an INR currency field (ID 53, value "356")', () => {
    const result = parseTLV("5303356");
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("53");
    expect(result[0].value).toBe("356");
  });

  it("parses an Indian country+merchant field pair", () => {
    const result = parseTLV("5802IN5919Sharma Kirana Store");
    expect(result).toHaveLength(2);
    expect(result[0]).toEqual({ id: "58", value: "IN" });
    expect(result[1]).toEqual({ id: "59", value: "Sharma Kirana Store" });
  });

  it("parses multiple sequential TLV objects", () => {
    const result = parseTLV("5802IN5303356");
    expect(result).toHaveLength(2);
    expect(result[0]).toEqual({ id: "58", value: "IN" });
    expect(result[1]).toEqual({ id: "53", value: "356" });
  });

  it("parses an empty string to an empty array", () => {
    expect(parseTLV("")).toEqual([]);
  });

  it("throws EMVQRInvalidTLVError when fewer than 4 chars remain", () => {
    expect(() => parseTLV("59")).toThrow(EMVQRInvalidTLVError);
    expect(() => parseTLV("591")).toThrow(EMVQRInvalidTLVError);
  });

  it("throws EMVQRInvalidTLVError when declared length exceeds remaining data", () => {
    expect(() => parseTLV("5919Sharma")).toThrow(EMVQRInvalidTLVError);
  });

  it("throws EMVQRInvalidTLVError when length field is not numeric", () => {
    expect(() => parseTLV("59XXSharma Kirana Store")).toThrow(
      EMVQRInvalidTLVError,
    );
  });

  it("parses a NPCI UPI template MAI inner string", () => {
    // inner = "0010A0000005240125sharmakirana@icici"
    const inner = "0010A0000005240125sharmakirana.mumbai@icici";
    const result = parseTLV(inner);
    expect(result).toHaveLength(2);
    expect(result[0]).toEqual({ id: "00", value: "A000000524" });
    expect(result[1]).toEqual({ id: "01", value: "sharmakirana.mumbai@icici" });
  });
});

// =============================================================================
// TLV Encoding Tests
// =============================================================================

describe("encodeTLV", () => {
  it("encodes a simple field", () => {
    expect(encodeTLV("59", "ABC Hammers")).toBe("5911ABC Hammers");
  });

  it("encodes the INR currency code", () => {
    expect(encodeTLV("53", "356")).toBe("5303356");
  });

  it("encodes the Indian country code", () => {
    expect(encodeTLV("58", "IN")).toBe("5802IN");
  });

  it("zero-pads the length field to 2 digits", () => {
    expect(encodeTLV("00", "01")).toBe("000201");
  });

  it("encodes a 99-character value without error", () => {
    const val = "A".repeat(99);
    expect(encodeTLV("59", val)).toBe(`5999${"A".repeat(99)}`);
  });

  it("throws EMVQRError for values longer than 99 characters", () => {
    expect(() => encodeTLV("59", "A".repeat(100))).toThrow(EMVQRError);
  });

  it("round-trips: encodeTLV → parseTLV", () => {
    const encoded = encodeTLV("53", "356");
    const parsed = parseTLV(encoded);
    expect(parsed).toHaveLength(1);
    expect(parsed[0].value).toBe("356");
  });
});
