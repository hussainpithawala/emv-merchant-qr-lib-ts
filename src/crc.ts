/**
 * CRC-16/CCITT-FALSE implementation used by EMV QR codes.
 *
 * Parameters:
 *   Polynomial     : 0x1021
 *   Initial value  : 0xFFFF
 *   Input reflect  : false
 *   Output reflect : false
 *   XOR out        : 0x0000
 *
 * JavaScript bit operations work on 32-bit signed integers, so every
 * intermediate value is masked to 16 bits with `& 0xFFFF`.
 */

const POLY = 0x1021;

/**
 * Computes CRC16-CCITT over the given string (ASCII / UTF-8 compatible
 * for the character set used in EMV QR payloads).
 *
 * @param data - The input string (the payload up to and including `"6304"`).
 * @returns A 16-bit unsigned integer CRC value.
 */
export function crc16CCITT(data: string): number {
  let crc = 0xffff;

  for (let i = 0; i < data.length; i++) {
    crc ^= (data.charCodeAt(i) << 8) & 0xffff;

    for (let bit = 0; bit < 8; bit++) {
      if (crc & 0x8000) {
        crc = ((crc << 1) ^ POLY) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }

  return crc;
}

/**
 * Encodes a 16-bit unsigned integer as a 4-character upper-case hex string,
 * zero-padded to exactly 4 characters.
 *
 * @param crc - The CRC value from {@link crc16CCITT}.
 */
export function crcToString(crc: number): string {
  return crc.toString(16).toUpperCase().padStart(4, "0");
}
