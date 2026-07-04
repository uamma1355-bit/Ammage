/**
 * DeathVNC - Browser-based VNC Client
 * Constants and protocol definitions
 * 
 * By DeathLegion Team
 */

// RFB Protocol versions
export const RFB_VERSIONS = {
  '003.003': 3.3,
  '003.007': 3.7,
  '003.008': 3.8,
  '003.889': 3.889
};

// Security types
export const SECURITY_TYPES = {
  INVALID: 0,
  NONE: 1,
  VNC_AUTH: 2,
  RA2: 5,
  RA2NE: 6,
  TIGHT: 16,
  VENCRYPT: 19,
  XVP: 22,
  ARD: 30,
  MS_LOGON_II: 113,
  UNIX_LOGON: 129,
  // VeNCrypt subtypes
  PLAIN: 256,
  TLS_NONE: 257,
  TLS_VNC: 258,
  TLS_PLAIN: 259,
  X509_NONE: 260,
  X509_VNC: 261,
  X509_PLAIN: 262
};

// Authentication types
export const AUTH_TYPES = {
  NONE: 'none',
  VNC: 'vnc',
  RA2: 'ra2',
  VENCRYPT: 'vencrypt',
  MS_LOGON_II: 'mslogonii',
  UNIX_LOGON: 'unixlogon'
};

// Encoding types
export const ENCODINGS = {
  // Standard encodings
  RAW: 0,
  COPY_RECT: 1,
  RRE: 2,
  CO_RRE: 4,
  HEXTILE: 5,
  ZLIB: 6,
  TIGHT: 7,
  ZLIB_HEX: 8,
  ULTRA: 9,
  ULTRA_ZRLE: 10,
  
  // Pseudo-encodings
  ZRLE: 16,
  
  // Extended encodings
  TIGHT_PNG: 0x000000FF, // -256
  JPEG: 0xFFFFFF00,     // -256
  H264: 0xFFFFFF01,     // -255
  
  // Pseudo-encodings (negative)
  CURSOR: -239,
  DESKTOP_SIZE: -223,
  EXTENDED_CLIPBOARD: -224,
  FENCE: -225,
  CONTINUOUS_UPDATES: -226,
  CURSOR_WITH_ALPHA: -227,
  EXTENDED_DESKTOP_SIZE: -228,
  
  // Quality level pseudo-encodings
  QUALITY_LEVEL_0: -232,
  QUALITY_LEVEL_1: -231,
  QUALITY_LEVEL_2: -230,
  QUALITY_LEVEL_3: -229,
  QUALITY_LEVEL_4: -228,
  QUALITY_LEVEL_5: -227,
  QUALITY_LEVEL_6: -226,
  QUALITY_LEVEL_7: -225,
  QUALITY_LEVEL_8: -224,
  QUALITY_LEVEL_9: -223,
  
  // Compression level pseudo-encodings
  COMPRESSION_LEVEL_0: -240,
  COMPRESSION_LEVEL_1: -239,
  COMPRESSION_LEVEL_2: -238,
  COMPRESSION_LEVEL_3: -237,
  COMPRESSION_LEVEL_4: -236,
  COMPRESSION_LEVEL_5: -235,
  COMPRESSION_LEVEL_6: -234,
  COMPRESSION_LEVEL_7: -233,
  COMPRESSION_LEVEL_8: -232,
  COMPRESSION_LEVEL_9: -231
};

// Encoding names for negotiation
export const ENCODING_NAMES = {
  [ENCODINGS.RAW]: 'raw',
  [ENCODINGS.COPY_RECT]: 'copyrect',
  [ENCODINGS.RRE]: 'rre',
  [ENCODINGS.CO_RRE]: 'corre',
  [ENCODINGS.HEXTILE]: 'hextile',
  [ENCODINGS.ZLIB]: 'zlib',
  [ENCODINGS.TIGHT]: 'tight',
  [ENCODINGS.ZLIB_HEX]: 'zlibhex',
  [ENCODINGS.ZRLE]: 'zrle',
  [ENCODINGS.TIGHT_PNG]: 'tightpng',
  [ENCODINGS.JPEG]: 'jpeg',
  [ENCODINGS.H264]: 'h264'
};

// Mouse button masks
export const MOUSE_BUTTONS = {
  LEFT: 1,
  MIDDLE: 2,
  RIGHT: 4,
  WHEEL_UP: 8,
  WHEEL_DOWN: 16,
  BACK: 32,
  FORWARD: 64
};

// Clipboard formats
export const CLIPBOARD_FORMATS = {
  TEXT: 1,
  RTF: 2,
  HTML: 4,
  DIB: 8,
  FILES: 16
};

// Clipboard actions
export const CLIPBOARD_ACTIONS = {
  CAPS: 1 << 24,
  REQUEST: 1 << 25,
  PEEK: 1 << 26,
  NOTIFY: 1 << 27,
  PROVIDE: 1 << 28
};

// Connection states
export const CONNECTION_STATES = {
  DISCONNECTED: 'disconnected',
  CONNECTING: 'connecting',
  CONNECTED: 'connected',
  DISCONNECTING: 'disconnecting'
};

// Default settings
export const DEFAULTS = {
  PORT: 5900,
  WS_PORT: 6080,
  QUALITY_LEVEL: 6,
  COMPRESSION_LEVEL: 2,
  VIEW_ONLY: false,
  SHARED: true,
  SCALE_VIEWPORT: true,
  CLIP_VIEWPORT: false,
  RESIZE_SESSION: false,
  SHOW_DOT_CURSOR: false,
  LOCAL_CURSOR: true,
  CLIPBOARD_ENABLED: true,
  TOUCH_ENABLED: true,
  GESTURE_ENABLED: true,
  MAX_RECONNECT_ATTEMPTS: 5,
  RECONNECT_DELAY: 3000,
  KEEP_ALIVE_INTERVAL: 30000,
  MOUSE_MOVE_DELAY: 17,
  WHEEL_STEP: 50,
  WHEEL_LINE_HEIGHT: 19,
  DOUBLE_TAP_TIMEOUT: 1000,
  DOUBLE_TAP_THRESHOLD: 50,
  GESTURE_ZOOM_SENSITIVITY: 75,
  GESTURE_SCROLL_SENSITIVITY: 50
};

// Error codes
export const ERROR_CODES = {
  OK: 0,
  CONNECTION_FAILED: 1,
  AUTHENTICATION_FAILED: 2,
  PROTOCOL_ERROR: 3,
  UNSUPPORTED_ENCODING: 4,
  UNSUPPORTED_AUTH: 5,
  TIMEOUT: 6,
  NETWORK_ERROR: 7,
  SERVER_ERROR: 8,
  CLIENT_ERROR: 9
};

// Cursor types
export const CURSOR_TYPES = {
  NONE: 0,
  ARROW: 1,
  WAIT: 2,
  CROSSHAIR: 3,
  IBEAM: 4,
  SIZE_NWSE: 5,
  SIZE_NESW: 6,
  SIZE_WE: 7,
  SIZE_NS: 8,
  SIZE_ALL: 9,
  NO: 10,
  HAND: 11,
  BLANK: 12
};

// Default cursor data (arrow cursor)
export const DEFAULT_CURSOR = {
  width: 32,
  height: 32,
  hotspotX: 0,
  hotspotY: 0,
  data: 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
  mask: 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'
};

// Touch gesture types
export const TOUCH_GESTURES = {
  TAP: 'tap',
  DOUBLE_TAP: 'doubleTap',
  LONG_PRESS: 'longPress',
  PAN: 'pan',
  PINCH: 'pinch',
  ROTATE: 'rotate',
  SWIPE: 'swipe'
};

// Cloud plugin events
export const CLOUD_EVENTS = {
  CONNECT: 'cloud:connect',
  DISCONNECT: 'cloud:disconnect',
  AUTHENTICATE: 'cloud:authenticate',
  SESSION_START: 'cloud:session:start',
  SESSION_END: 'cloud:session:end',
  ERROR: 'cloud:error',
  MESSAGE: 'cloud:message'
};

// Skill integration events
export const SKILL_EVENTS = {
  COMMAND: 'skill:command',
  RESPONSE: 'skill:response',
  ERROR: 'skill:error'
};
