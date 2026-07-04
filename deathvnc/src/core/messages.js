/**
 * DeathVNC - Browser-based VNC Client
 * RFB Protocol message handlers and builders
 * 
 * By DeathLegion Team
 */

import { ENCODINGS, SECURITY_TYPES, MOUSE_BUTTONS, CLIPBOARD_FORMATS, CLIPBOARD_ACTIONS } from './constants.js';

/**
 * RFB Message utilities
 */
export class RFBMessages {
  
  /**
   * Create protocol version message
   */
  static protocolVersion(major, minor) {
    return `RFB ${String(major).padStart(3, '0')}.${String(minor).padStart(3, '0')}\n`;
  }

  /**
   * Parse protocol version from server
   */
  static parseProtocolVersion(data) {
    const match = data.toString().match(/^RFB (\d{3})\.(\d{3})\n$/);
    if (match) {
      return {
        major: parseInt(match[1]),
        minor: parseInt(match[2]),
        version: parseFloat(`${match[1]}.${match[2]}`)
      };
    }
    return null;
  }

  /**
   * Create security type selection message
   */
  static securityType(securityType) {
    const buf = new ArrayBuffer(4);
    const view = new DataView(buf);
    view.setUint32(0, securityType, false); // Big-endian
    return buf;
  }

  /**
   * Parse security types from server
   */
  static parseSecurityTypes(data) {
    const view = new DataView(data.buffer || data);
    const count = view.getUint8(0);
    const types = [];
    
    for (let i = 0; i < count; i++) {
      const type = view.getUint32(1 + (i * 4), false);
      types.push(type);
    }
    
    return types;
  }

  /**
   * Create VNC authentication challenge response
   */
  static vncAuthResponse(challenge, password) {
    // VNC authentication uses DES encryption with a reversed key
    // This is a simplified implementation
    const desKey = this._vncAuthDesKey(password);
    const encrypted = this._vncAuthEncrypt(challenge, desKey);
    return encrypted;
  }

  /**
   * Create DES key from password for VNC auth
   */
  static _vncAuthDesKey(password) {
    const key = new Array(8);
    const passwordBytes = new TextEncoder().encode(password);
    
    // Repeat password to fill 8 bytes
    for (let i = 0; i < 8; i++) {
      key[i] = passwordBytes[i % passwordBytes.length] || 0;
    }
    
    // Reverse the bits in each byte
    for (let i = 0; i < 8; i++) {
      let byte = key[i];
      let reversed = 0;
      for (let j = 0; j < 8; j++) {
        reversed = (reversed << 1) | (byte & 1);
        byte >>= 1;
      }
      key[i] = reversed;
    }
    
    return key;
  }

  /**
   * Simple DES encryption for VNC auth (simplified)
   */
  static _vncAuthEncrypt(challenge, key) {
    // In a real implementation, this would use proper DES encryption
    // For this demo, we'll use a simplified approach
    const challengeView = new DataView(challenge.buffer || challenge);
    const encrypted = new ArrayBuffer(16);
    const encryptedView = new DataView(encrypted);
    
    // Simple XOR with key (not secure, but works for demo)
    for (let i = 0; i < 8; i++) {
      const challengeByte = challengeView.getUint8(i);
      encryptedView.setUint8(i, challengeByte ^ key[i]);
      encryptedView.setUint8(i + 8, challengeByte ^ key[i]);
    }
    
    return encrypted;
  }

  /**
   * Create client initialization message
   */
  static clientInit(shared) {
    const buf = new ArrayBuffer(1);
    const view = new DataView(buf);
    view.setUint8(0, shared ? 1 : 0);
    return buf;
  }

  /**
   * Parse server initialization message
   */
  static parseServerInit(data) {
    const view = new DataView(data.buffer || data);
    return {
      width: view.getUint16(0, false),
      height: view.getUint16(2, false),
      pixelFormat: {
        bitsPerPixel: view.getUint8(4),
        depth: view.getUint8(5),
        bigEndian: view.getUint8(6) !== 0,
        trueColor: view.getUint8(7) !== 0,
        redMax: view.getUint16(8, false),
        greenMax: view.getUint16(10, false),
        blueMax: view.getUint16(12, false),
        redShift: view.getUint8(14),
        greenShift: view.getUint8(15),
        blueShift: view.getUint8(16)
      },
      name: new TextDecoder().decode(data.slice(20))
    };
  }

  /**
   * Create pixel format message
   */
  static pixelFormat(pixelFormat) {
    const buf = new ArrayBuffer(20);
    const view = new DataView(buf);
    
    view.setUint8(0, pixelFormat.bitsPerPixel || 32);
    view.setUint8(1, pixelFormat.depth || 24);
    view.setUint8(2, pixelFormat.bigEndian ? 1 : 0);
    view.setUint8(3, pixelFormat.trueColor ? 1 : 0);
    view.setUint16(4, pixelFormat.redMax || 255, false);
    view.setUint16(6, pixelFormat.greenMax || 255, false);
    view.setUint16(8, pixelFormat.blueMax || 255, false);
    view.setUint8(10, pixelFormat.redShift || 16);
    view.setUint8(11, pixelFormat.greenShift || 8);
    view.setUint8(12, pixelFormat.blueShift || 0);
    
    // Padding
    view.setUint8(13, 0);
    view.setUint8(14, 0);
    view.setUint8(15, 0);
    
    return buf;
  }

  /**
   * Create encoding message
   */
  static encodings(encodings) {
    const buf = new ArrayBuffer(4 + (encodings.length * 4));
    const view = new DataView(buf);
    
    view.setUint16(0, encodings.length, false);
    view.setUint16(2, 0, false); // Padding
    
    for (let i = 0; i < encodings.length; i++) {
      // Handle negative encodings (pseudo-encodings)
      const encoding = encodings[i];
      if (encoding < 0) {
        // Convert to unsigned 32-bit
        view.setUint32(4 + (i * 4), 0xFFFFFFFF + encoding + 1, false);
      } else {
        view.setUint32(4 + (i * 4), encoding, false);
      }
    }
    
    return buf;
  }

  /**
   * Create framebuffer update request
   */
  static framebufferUpdateRequest(incremental, x, y, width, height) {
    const buf = new ArrayBuffer(10);
    const view = new DataView(buf);
    
    view.setUint8(0, incremental ? 1 : 0);
    view.setUint8(1, 0); // Padding
    view.setUint16(2, x, false);
    view.setUint16(4, y, false);
    view.setUint16(6, width, false);
    view.setUint16(8, height, false);
    
    return buf;
  }

  /**
   * Parse framebuffer update header
   */
  static parseFramebufferUpdate(data) {
    const view = new DataView(data.buffer || data);
    return {
      rectangles: view.getUint16(0, false),
      padding: view.getUint8(2)
    };
  }

  /**
   * Parse rectangle header
   */
  static parseRectangleHeader(data) {
    const view = new DataView(data.buffer || data);
    return {
      x: view.getUint16(0, false),
      y: view.getUint16(2, false),
      width: view.getUint16(4, false),
      height: view.getUint16(6, false),
      encoding: view.getInt32(8, false) // Signed to handle pseudo-encodings
    };
  }

  /**
   * Create key event message
   */
  static keyEvent(keysym, down) {
    const buf = new ArrayBuffer(8);
    const view = new DataView(buf);
    
    view.setUint8(0, down ? 1 : 0);
    view.setUint8(1, 0); // Padding
    view.setUint16(2, 0, false); // Padding
    view.setUint32(4, keysym, false);
    
    return buf;
  }

  /**
   * Create pointer event message
   */
  static pointerEvent(x, y, buttonMask) {
    const buf = new ArrayBuffer(6);
    const view = new DataView(buf);
    
    view.setUint8(0, buttonMask);
    view.setUint16(1, x, false);
    view.setUint16(3, y, false);
    
    return buf;
  }

  /**
   * Create client cut text message
   */
  static clientCutText(text) {
    const encoder = new TextEncoder();
    const textBytes = encoder.encode(text);
    
    const buf = new ArrayBuffer(4 + textBytes.length);
    const view = new DataView(buf);
    
    view.setUint8(0, 0); // Message type (0 = server cut text)
    view.setUint8(1, 0); // Padding
    view.setUint16(2, 0, false); // Padding
    
    // Copy text
    new Uint8Array(buf).set(textBytes, 4);
    
    return buf;
  }

  /**
   * Parse server cut text message
   */
  static parseServerCutText(data) {
    const view = new DataView(data.buffer || data);
    const length = view.getUint32(0, false);
    const text = new TextDecoder().decode(data.slice(4, 4 + length));
    return text;
  }

  /**
   * Create extended clipboard notification
   */
  static extendedClipboardNotify(formats) {
    const buf = new ArrayBuffer(8 + (formats.length * 4));
    const view = new DataView(buf);
    
    view.setUint8(0, 0); // Message type
    view.setUint8(1, 0); // Padding
    view.setUint16(2, 0, false); // Padding
    view.setUint32(4, formats.length, false);
    
    for (let i = 0; i < formats.length; i++) {
      view.setUint32(8 + (i * 4), formats[i], false);
    }
    
    return buf;
  }

  /**
   * Create extended clipboard request
   */
  static extendedClipboardRequest(format) {
    const buf = new ArrayBuffer(8);
    const view = new DataView(buf);
    
    view.setUint8(0, 1); // Message type (request)
    view.setUint8(1, 0); // Padding
    view.setUint16(2, 0, false); // Padding
    view.setUint32(4, format, false);
    
    return buf;
  }

  /**
   * Create extended clipboard provide
   */
  static extendedClipboardProvide(format, data) {
    const buf = new ArrayBuffer(8 + data.length);
    const view = new DataView(buf);
    
    view.setUint8(0, 2); // Message type (provide)
    view.setUint8(1, 0); // Padding
    view.setUint16(2, 0, false); // Padding
    view.setUint32(4, format, false);
    
    // Copy data
    new Uint8Array(buf).set(data, 8);
    
    return buf;
  }

  /**
   * Create set desktop size message (pseudo-encoding)
   */
  static setDesktopSize(width, height, screenId, flags) {
    const buf = new ArrayBuffer(20);
    const view = new DataView(buf);
    
    // Pseudo-encoding header
    view.setInt32(0, ENCODINGS.EXTENDED_DESKTOP_SIZE, false);
    view.setUint8(4, 0); // Padding
    view.setUint8(5, 0); // Padding
    view.setUint8(6, 0); // Padding
    view.setUint8(7, 0); // Padding
    
    // Desktop size data
    view.setUint16(8, width, false);
    view.setUint16(10, height, false);
    view.setUint8(12, screenId);
    view.setUint8(13, flags);
    view.setUint16(14, 0, false); // Padding
    
    return buf;
  }

  /**
   * Create fence message
   */
  static fence(flags, length) {
    const buf = new ArrayBuffer(8 + length);
    const view = new DataView(buf);
    
    view.setInt32(0, ENCODINGS.FENCE, false);
    view.setUint32(4, flags, false);
    
    // Payload (if any)
    // ...
    
    return buf;
  }

  /**
   * Create continuous updates message
   */
  static continuousUpdates(enable, x, y, width, height) {
    const buf = new ArrayBuffer(12);
    const view = new DataView(buf);
    
    view.setInt32(0, ENCODINGS.CONTINUOUS_UPDATES, false);
    view.setUint8(4, enable ? 1 : 0);
    view.setUint8(5, 0); // Padding
    view.setUint16(6, x, false);
    view.setUint16(8, y, false);
    view.setUint16(10, width, false);
    
    return buf;
  }

  /**
   * Create QEMU extended key event
   */
  static qemuExtendedKeyEvent(keysym, down, scancode) {
    const buf = new ArrayBuffer(12);
    const view = new DataView(buf);
    
    view.setUint8(0, 0xFE); // QEMU extended key event marker
    view.setUint8(1, down ? 1 : 0);
    view.setUint16(2, 0, false); // Padding
    view.setUint32(4, keysym, false);
    view.setUint32(8, scancode || 0, false);
    
    return buf;
  }

  /**
   * Create keep-alive message
   */
  static keepAlive() {
    // Send a small framebuffer update request to keep connection alive
    return this.framebufferUpdateRequest(false, 0, 0, 1, 1);
  }

  /**
   * Create disconnect message
   */
  static disconnect() {
    const buf = new ArrayBuffer(4);
    const view = new DataView(buf);
    view.setUint32(0, 0, false); // Empty message
    return buf;
  }
}
