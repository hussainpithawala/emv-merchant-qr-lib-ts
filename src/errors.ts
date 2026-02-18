/**
 * Typed error classes for the EMV QR library.
 */

/** Base class for all EMV QR errors. */
export class EMVQRError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EMVQRError";
    // Maintain prototype chain in transpiled ES5
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/** Thrown when the payload string is too short to be valid. */
export class EMVQRInvalidLengthError extends EMVQRError {
  constructor(message = "emvqr: data length is too short") {
    super(message);
    this.name = "EMVQRInvalidLengthError";
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/** Thrown when the TLV structure is malformed. */
export class EMVQRInvalidTLVError extends EMVQRError {
  constructor(message: string) {
    super(message);
    this.name = "EMVQRInvalidTLVError";
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/** Thrown when the CRC16-CCITT checksum does not match. */
export class EMVQRCRCMismatchError extends EMVQRError {
  constructor(got: string, want: string) {
    super(`emvqr: CRC mismatch: got ${got}, want ${want}`);
    this.name = "EMVQRCRCMismatchError";
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/** Thrown when a required field is absent during encoding. */
export class EMVQRMissingRequiredError extends EMVQRError {
  constructor(field: string) {
    super(`emvqr: missing required field: ${field}`);
    this.name = "EMVQRMissingRequiredError";
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/** Thrown when a specific field cannot be parsed. */
export class EMVQRParseError extends EMVQRError {
  readonly fieldId: string;

  constructor(fieldId: string, cause: string | Error) {
    const msg = typeof cause === "string" ? cause : cause.message;
    super(`emvqr: error parsing field ${fieldId}: ${msg}`);
    this.name = "EMVQRParseError";
    this.fieldId = fieldId;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
