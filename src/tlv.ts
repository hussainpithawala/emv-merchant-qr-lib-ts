import { EMVQRInvalidTLVError, EMVQRError } from "./errors";
import { DataObject } from "./types";

// ---------------------------------------------------------------------------
// Internal TLV object (not exported — used only within the library)
// ---------------------------------------------------------------------------

export interface TLVObject {
  id: string;
  value: string;
}

// ---------------------------------------------------------------------------
// Parsing
// ---------------------------------------------------------------------------

/**
 * Splits a raw string into a sequence of TLV data objects.
 * Each object occupies: 2-char ID + 2-char decimal length + <length> chars value.
 *
 * @throws {@link EMVQRInvalidTLVError} if the input is malformed.
 */
export function parseTLV(s: string): TLVObject[] {
  const objects: TLVObject[] = [];
  let pos = 0;

  while (pos < s.length) {
    if (s.length - pos < 4) {
      throw new EMVQRInvalidTLVError(
        `emvqr: malformed TLV: expected at least 4 chars at position ${pos}, got ${s.length - pos}`,
      );
    }

    const id = s.slice(pos, pos + 2);
    const lenStr = s.slice(pos + 2, pos + 4);
    const length = parseInt(lenStr, 10);

    if (isNaN(length)) {
      throw new EMVQRInvalidTLVError(
        `emvqr: malformed TLV: non-numeric length "${lenStr}" for ID ${id}`,
      );
    }

    if (s.length - (pos + 4) < length) {
      throw new EMVQRInvalidTLVError(
        `emvqr: malformed TLV: declared length ${length} for ID ${id} exceeds remaining data (${s.length - (pos + 4)} chars)`,
      );
    }

    const value = s.slice(pos + 4, pos + 4 + length);
    objects.push({ id, value });
    pos += 4 + length;
  }

  return objects;
}

// ---------------------------------------------------------------------------
// Encoding
// ---------------------------------------------------------------------------

/**
 * Encodes a single ID+value pair into TLV format.
 *
 * @throws {@link EMVQRError} if the value length exceeds 99 (the maximum
 *   representable in a 2-digit decimal length field).
 */
export function encodeTLV(id: string, value: string): string {
  if (value.length > 99) {
    throw new EMVQRError(
      `emvqr: value for ID ${id} is ${value.length} chars, exceeds maximum of 99`,
    );
  }
  return `${id}${String(value.length).padStart(2, "0")}${value}`;
}

/**
 * Like {@link encodeTLV} but throws a programming-error `Error` rather than
 * an {@link EMVQRError}. Used internally for values that are already validated.
 */
export function mustEncodeTLV(id: string, value: string): string {
  return encodeTLV(id, value);
}

/**
 * Encodes a set of sub-objects as a template TLV (inner TLV wrapped in outer TLV).
 *
 * @throws {@link EMVQRError} if any sub-value exceeds 99 chars or if the
 *   combined inner string exceeds 99 chars.
 */
export function encodeTemplate(id: string, subObjects: DataObject[]): string {
  const inner = subObjects.map((obj) => encodeTLV(obj.id, obj.value)).join("");
  return encodeTLV(id, inner);
}
