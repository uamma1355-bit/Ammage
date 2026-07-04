/**
 * DeathVNC - Browser-based VNC Client
 * Integer utilities
 * 
 * By DeathLegion Team
 */

/**
 * Convert a signed 32-bit integer to unsigned
 */
export function toUnsigned32bit(value) {
  return value >>> 0;
}

/**
 * Convert an unsigned 32-bit integer to signed
 */
export function toSigned32bit(value) {
  return value | 0;
}

/**
 * Convert a signed 16-bit integer to unsigned
 */
export function toUnsigned16bit(value) {
  return value & 0xFFFF;
}

/**
 * Convert an unsigned 16-bit integer to signed
 */
export function toSigned16bit(value) {
  return value << 16 >> 16;
}

/**
 * Convert a signed 8-bit integer to unsigned
 */
export function toUnsigned8bit(value) {
  return value & 0xFF;
}

/**
 * Convert an unsigned 8-bit integer to signed
 */
export function toSigned8bit(value) {
  return value << 24 >> 24;
}

/**
 * Read a 32-bit unsigned integer from a DataView
 */
export function readUint32(view, offset, littleEndian = false) {
  return view.getUint32(offset, littleEndian);
}

/**
 * Read a 32-bit signed integer from a DataView
 */
export function readInt32(view, offset, littleEndian = false) {
  return view.getInt32(offset, littleEndian);
}

/**
 * Read a 16-bit unsigned integer from a DataView
 */
export function readUint16(view, offset, littleEndian = false) {
  return view.getUint16(offset, littleEndian);
}

/**
 * Read a 16-bit signed integer from a DataView
 */
export function readInt16(view, offset, littleEndian = false) {
  return view.getInt16(offset, littleEndian);
}

/**
 * Read an 8-bit unsigned integer from a DataView
 */
export function readUint8(view, offset) {
  return view.getUint8(offset);
}

/**
 * Read an 8-bit signed integer from a DataView
 */
export function readInt8(view, offset) {
  return view.getInt8(offset);
}

/**
 * Write a 32-bit unsigned integer to a DataView
 */
export function writeUint32(view, offset, value, littleEndian = false) {
  view.setUint32(offset, value, littleEndian);
}

/**
 * Write a 32-bit signed integer to a DataView
 */
export function writeInt32(view, offset, value, littleEndian = false) {
  view.setInt32(offset, value, littleEndian);
}

/**
 * Write a 16-bit unsigned integer to a DataView
 */
export function writeUint16(view, offset, value, littleEndian = false) {
  view.setUint16(offset, value, littleEndian);
}

/**
 * Write a 16-bit signed integer to a DataView
 */
export function writeInt16(view, offset, value, littleEndian = false) {
  view.setInt16(offset, value, littleEndian);
}

/**
 * Write an 8-bit unsigned integer to a DataView
 */
export function writeUint8(view, offset, value) {
  view.setUint8(offset, value);
}

/**
 * Write an 8-bit signed integer to a DataView
 */
export function writeInt8(view, offset, value) {
  view.setInt8(offset, value);
}

export default {
  toUnsigned32bit,
  toSigned32bit,
  toUnsigned16bit,
  toSigned16bit,
  toUnsigned8bit,
  toSigned8bit,
  readUint32,
  readInt32,
  readUint16,
  readInt16,
  readUint8,
  readInt8,
  writeUint32,
  writeInt32,
  writeUint16,
  writeInt16,
  writeUint8,
  writeInt8
};
