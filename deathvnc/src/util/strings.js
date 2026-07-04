/**
 * DeathVNC - Browser-based VNC Client
 * String utilities
 * 
 * By DeathLegion Team
 */

/**
 * Encode UTF-8 string to bytes
 */
export function encodeUTF8(str) {
  const encoder = new TextEncoder();
  return encoder.encode(str);
}

/**
 * Decode UTF-8 bytes to string
 */
export function decodeUTF8(bytes) {
  const decoder = new TextDecoder('utf-8');
  return decoder.decode(bytes);
}

/**
 * Encode Latin-1 string to bytes
 */
export function encodeLatin1(str) {
  const encoder = new TextEncoder('iso-8859-1');
  return encoder.encode(str);
}

/**
 * Decode Latin-1 bytes to string
 */
export function decodeLatin1(bytes) {
  const decoder = new TextDecoder('iso-8859-1');
  return decoder.decode(bytes);
}

/**
 * Convert string to UTF-8 bytes (fallback for older browsers)
 */
export function stringToUTF8Bytes(str) {
  // Use TextEncoder if available
  if (typeof TextEncoder !== 'undefined') {
    return encodeUTF8(str);
  }
  
  // Fallback implementation
  let bytes = [];
  for (let i = 0; i < str.length; i++) {
    let code = str.charCodeAt(i);
    
    if (code < 0x80) {
      bytes.push(code);
    } else if (code < 0x800) {
      bytes.push(0xC0 | (code >> 6));
      bytes.push(0x80 | (code & 0x3F));
    } else if (code < 0x10000) {
      bytes.push(0xE0 | (code >> 12));
      bytes.push(0x80 | ((code >> 6) & 0x3F));
      bytes.push(0x80 | (code & 0x3F));
    } else {
      // Surrogate pair
      code = 0x10000 + (((code & 0x3FF) << 10) | (str.charCodeAt(++i) & 0x3FF));
      bytes.push(0xF0 | (code >> 18));
      bytes.push(0x80 | ((code >> 12) & 0x3F));
      bytes.push(0x80 | ((code >> 6) & 0x3F));
      bytes.push(0x80 | (code & 0x3F));
    }
  }
  
  return new Uint8Array(bytes);
}

/**
 * Convert UTF-8 bytes to string (fallback for older browsers)
 */
export function utf8BytesToString(bytes) {
  // Use TextDecoder if available
  if (typeof TextDecoder !== 'undefined') {
    return decodeUTF8(bytes);
  }
  
  // Fallback implementation
  let str = '';
  for (let i = 0; i < bytes.length; ) {
    let code = bytes[i++];
    
    if (code < 0x80) {
      str += String.fromCharCode(code);
    } else if ((code & 0xE0) === 0xC0) {
      code = ((code & 0x1F) << 6) | (bytes[i++] & 0x3F);
      str += String.fromCharCode(code);
    } else if ((code & 0xF0) === 0xE0) {
      code = ((code & 0x0F) << 12) | ((bytes[i++] & 0x3F) << 6) | (bytes[i++] & 0x3F);
      str += String.fromCharCode(code);
    } else if ((code & 0xF8) === 0xF0) {
      code = ((code & 0x07) << 18) | ((bytes[i++] & 0x3F) << 12) | 
             ((bytes[i++] & 0x3F) << 6) | (bytes[i++] & 0x3F);
      
      if (code > 0xFFFF) {
        // Surrogate pair
        code -= 0x10000;
        str += String.fromCharCode(0xD800 | ((code >> 10) & 0x3FF));
        str += String.fromCharCode(0xDC00 | (code & 0x3FF));
      } else {
        str += String.fromCharCode(code);
      }
    }
  }
  
  return str;
}

/**
 * Convert string to Latin-1 bytes
 */
export function stringToLatin1Bytes(str) {
  const bytes = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) {
    bytes[i] = str.charCodeAt(i) & 0xFF;
  }
  return bytes;
}

/**
 * Convert Latin-1 bytes to string
 */
export function latin1BytesToString(bytes) {
  let str = '';
  for (let i = 0; i < bytes.length; i++) {
    str += String.fromCharCode(bytes[i]);
  }
  return str;
}

/**
 * Escape special characters in a string
 */
export function escapeString(str) {
  return str.replace(/[&<>"']/g, (char) => {
    switch (char) {
      case '&': return '&amp;';
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '"': return '&quot;';
      case "'": return '&#39;';
      default: return char;
    }
  });
}

/**
 * Unescape special characters in a string
 */
export function unescapeString(str) {
  return str.replace(/&(amp|lt|gt|quot|#39);/g, (match) => {
    switch (match) {
      case '&amp;': return '&';
      case '&lt;': return '<';
      case '&gt;': return '>';
      case '&quot;': return '"';
      case '&#39;': return "'";
      default: return match;
    }
  });
}

/**
 * Truncate a string to a maximum length
 */
export function truncateString(str, maxLength) {
  if (str.length <= maxLength) {
    return str;
  }
  return str.substring(0, maxLength - 3) + '...';
}

/**
 * Pad a string to a minimum length
 */
export function padString(str, minLength, padChar = ' ') {
  if (str.length >= minLength) {
    return str;
  }
  return str + padChar.repeat(minLength - str.length);
}

/**
 * Check if a string is empty or whitespace
 */
export function isEmpty(str) {
  return !str || str.trim().length === 0;
}

/**
 * Check if a string is a valid URL
 */
export function isValidUrl(str) {
  try {
    new URL(str);
    return true;
  } catch {
    return false;
  }
}

export default {
  encodeUTF8,
  decodeUTF8,
  encodeLatin1,
  decodeLatin1,
  stringToUTF8Bytes,
  utf8BytesToString,
  stringToLatin1Bytes,
  latin1BytesToString,
  escapeString,
  unescapeString,
  truncateString,
  padString,
  isEmpty,
  isValidUrl
};
