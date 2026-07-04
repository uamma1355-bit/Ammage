/**
 * DeathVNC - Browser-based VNC Client
 * Keyboard input handler
 * 
 * By DeathLegion Team
 */

import { Log } from '../util/logging.js';
import { EventTargetMixin } from '../util/eventtarget.js';

/**
 * Keyboard input handler
 * 
 * Handles keyboard input and converts browser key events to RFB key events.
 */
export class Keyboard extends EventTargetMixin {
  
  /**
   * Create a new keyboard handler
   * @param {HTMLElement} element - Element to attach to
   */
  constructor(element) {
    super();
    
    if (!element) {
      throw new Error('Must specify element');
    }
    
    this._element = element;
    this._grabbed = false;
    this._keysDown = new Set();
    this._modifiers = {
      shift: false,
      ctrl: false,
      alt: false,
      meta: false
    };
    
    // Event handlers
    this._eventHandlers = {
      handleKeyDown: this._handleKeyDown.bind(this),
      handleKeyUp: this._handleKeyUp.bind(this),
      handleKeyPress: this._handleKeyPress.bind(this),
      handleBlur: this._handleBlur.bind(this)
    };
    
    // Keysym mappings
    this._keyMap = this._createKeyMap();
    this._reverseKeyMap = this._createReverseKeyMap();
  }
  
  /**
   * Create key mapping from keysym to key code
   */
  _createKeyMap() {
    return {
      // Special keys
      'Backspace': 0xFF08,
      'Tab': 0xFF09,
      'Enter': 0xFF0D,
      'Escape': 0xFF1B,
      ' ': 0x0020,
      
      // Navigation keys
      'ArrowUp': 0xFF52,
      'ArrowDown': 0xFF54,
      'ArrowLeft': 0xFF51,
      'ArrowRight': 0xFF53,
      'Home': 0xFF50,
      'End': 0xFF57,
      'PageUp': 0xFF55,
      'PageDown': 0xFF56,
      
      // Editing keys
      'Delete': 0xFFFF,
      'Insert': 0xFF63,
      
      // Function keys
      'F1': 0xFFBE,
      'F2': 0xFFBF,
      'F3': 0xFFC0,
      'F4': 0xFFC1,
      'F5': 0xFFC2,
      'F6': 0xFFC3,
      'F7': 0xFFC4,
      'F8': 0xFFC5,
      'F9': 0xFFC6,
      'F10': 0xFFC7,
      'F11': 0xFFC8,
      'F12': 0xFFC9,
      
      // Modifier keys
      'Shift': 0xFFE1,
      'Control': 0xFFE3,
      'Alt': 0xFFE9,
      'Meta': 0xFFE7,
      'AltGraph': 0xFFE7,
      
      // Lock keys
      'CapsLock': 0xFFE5,
      'NumLock': 0xFF7F,
      'ScrollLock': 0xFF14,
      
      // Numpad keys
      'Numpad0': 0xFFB0,
      'Numpad1': 0xFFB1,
      'Numpad2': 0xFFB2,
      'Numpad3': 0xFFB3,
      'Numpad4': 0xFFB4,
      'Numpad5': 0xFFB5,
      'Numpad6': 0xFFB6,
      'Numpad7': 0xFFB7,
      'Numpad8': 0xFFB8,
      'Numpad9': 0xFFB9,
      'NumpadMultiply': 0xFFAA,
      'NumpadAdd': 0xFFAB,
      'NumpadSubtract': 0xFFAD,
      'NumpadDecimal': 0xFFAE,
      'NumpadDivide': 0xFFAF,
      'NumpadEnter': 0xFF8D,
      
      // Other special keys
      'PrintScreen': 0xFF61,
      'Pause': 0xFF13,
      'ContextMenu': 0xFF67
    };
  }
  
  /**
   * Create reverse key mapping from key code to keysym
   */
  _createReverseKeyMap() {
    const reverseMap = {};
    for (const [key, value] of Object.entries(this._keyMap)) {
      reverseMap[value] = key;
    }
    return reverseMap;
  }
  
  /**
   * Grab keyboard input
   */
  grab() {
    if (this._grabbed) return;
    
    this._grabbed = true;
    this._element.addEventListener('keydown', this._eventHandlers.handleKeyDown);
    this._element.addEventListener('keyup', this._eventHandlers.handleKeyUp);
    this._element.addEventListener('keypress', this._eventHandlers.handleKeyPress);
    this._element.addEventListener('blur', this._eventHandlers.handleBlur);
    
    Log.debug('Keyboard grabbed');
  }
  
  /**
   * Ungrab keyboard input
   */
  ungrab() {
    if (!this._grabbed) return;
    
    this._grabbed = false;
    this._element.removeEventListener('keydown', this._eventHandlers.handleKeyDown);
    this._element.removeEventListener('keyup', this._eventHandlers.handleKeyUp);
    this._element.removeEventListener('keypress', this._eventHandlers.handleKeyPress);
    this._element.removeEventListener('blur', this._eventHandlers.handleBlur);
    
    // Release all keys
    this._releaseAllKeys();
    
    Log.debug('Keyboard ungrabbed');
  }
  
  /**
   * Release all keys
   */
  _releaseAllKeys() {
    for (const keysym of this._keysDown) {
      this._sendKeyEvent(keysym, false);
    }
    this._keysDown.clear();
    this._modifiers = {
      shift: false,
      ctrl: false,
      alt: false,
      meta: false
    };
  }
  
  /**
   * Handle key down
   */
  _handleKeyDown(event) {
    // Don't handle if typing in an input field
    if (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA') {
      return;
    }
    
    const keysym = this._getKeysym(event);
    if (keysym) {
      this._keysDown.add(keysym);
      this._sendKeyEvent(keysym, true);
      
      // Update modifiers
      this._updateModifiers(event, true);
    }
    
    // Prevent default for special keys
    if (this._shouldPreventDefault(event)) {
      event.preventDefault();
    }
  }
  
  /**
   * Handle key up
   */
  _handleKeyUp(event) {
    // Don't handle if typing in an input field
    if (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA') {
      return;
    }
    
    const keysym = this._getKeysym(event);
    if (keysym) {
      this._keysDown.delete(keysym);
      this._sendKeyEvent(keysym, false);
      
      // Update modifiers
      this._updateModifiers(event, false);
    }
    
    // Prevent default for special keys
    if (this._shouldPreventDefault(event)) {
      event.preventDefault();
    }
  }
  
  /**
   * Handle key press
   */
  _handleKeyPress(event) {
    // Key press is handled by key down/up
  }
  
  /**
   * Handle blur
   */
  _handleBlur() {
    // Release all keys when element loses focus
    this._releaseAllKeys();
  }
  
  /**
   * Get keysym from key event
   */
  _getKeysym(event) {
    // Check if it's a special key
    if (this._keyMap[event.key]) {
      return this._keyMap[event.key];
    }
    
    // For character keys, use the character code
    if (event.key.length === 1) {
      return event.key.charCodeAt(0);
    }
    
    // Check keyCode for older browsers
    if (event.keyCode) {
      return this._getKeysymFromKeyCode(event.keyCode);
    }
    
    return null;
  }
  
  /**
   * Get keysym from key code (legacy)
   */
  _getKeysymFromKeyCode(keyCode) {
    // Map key codes to keysyms
    const keyCodeMap = {
      8: 0xFF08,   // Backspace
      9: 0xFF09,   // Tab
      13: 0xFF0D,  // Enter
      27: 0xFF1B,  // Escape
      32: 0x0020,  // Space
      37: 0xFF51,  // Left
      38: 0xFF52,  // Up
      39: 0xFF53,  // Right
      40: 0xFF54,  // Down
      46: 0xFFFF,  // Delete
      48: 0xFFB0,  // Numpad0
      49: 0xFFB1,  // Numpad1
      50: 0xFFB2,  // Numpad2
      51: 0xFFB3,  // Numpad3
      52: 0xFFB4,  // Numpad4
      53: 0xFFB5,  // Numpad5
      54: 0xFFB6,  // Numpad6
      55: 0xFFB7,  // Numpad7
      56: 0xFFB8,  // Numpad8
      57: 0xFFB9,  // Numpad9
      16: 0xFFE1,  // Shift
      17: 0xFFE3,  // Control
      18: 0xFFE9,  // Alt
      91: 0xFFE7,  // Meta (Windows key)
      93: 0xFF67,  // Context menu
      112: 0xFFBE, // F1
      113: 0xFFBF, // F2
      114: 0xFFC0, // F3
      115: 0xFFC1, // F4
      116: 0xFFC2, // F5
      117: 0xFFC3, // F6
      118: 0xFFC4, // F7
      119: 0xFFC5, // F8
      120: 0xFFC6, // F9
      121: 0xFFC7, // F10
      122: 0xFFC8, // F11
      123: 0xFFC9  // F12
    };
    
    return keyCodeMap[keyCode] || null;
  }
  
  /**
   * Update modifiers state
   */
  _updateModifiers(event, down) {
    switch (event.key) {
      case 'Shift':
        this._modifiers.shift = down;
        break;
      case 'Control':
        this._modifiers.ctrl = down;
        break;
      case 'Alt':
        this._modifiers.alt = down;
        break;
      case 'Meta':
        this._modifiers.meta = down;
        break;
    }
  }
  
  /**
   * Check if we should prevent default behavior
   */
  _shouldPreventDefault(event) {
    const specialKeys = [
      'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
      'Backspace', 'Delete', 'Tab', 'Enter', 'Escape',
      'Control', 'Alt', 'Shift', 'Meta', 'ContextMenu',
      'Home', 'End', 'PageUp', 'PageDown',
      'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12'
    ];
    
    return specialKeys.includes(event.key);
  }
  
  /**
   * Send key event
   */
  _sendKeyEvent(keysym, down) {
    this.dispatchEvent(new CustomEvent('keyevent', {
      detail: { keysym, down }
    }));
  }
  
  /**
   * Send key (convenience method)
   */
  sendKey(keysym, down = true) {
    if (down) {
      this._keysDown.add(keysym);
    } else {
      this._keysDown.delete(keysym);
    }
    
    this._sendKeyEvent(keysym, down);
  }
  
  /**
   * Get current modifiers state
   */
  getModifiers() {
    return { ...this._modifiers };
  }
  
  /**
   * Get keys currently pressed
   */
  getKeysDown() {
    return new Set(this._keysDown);
  }
  
  /**
   * Check if grabbed
   */
  get grabbed() {
    return this._grabbed;
  }
}

export default Keyboard;
