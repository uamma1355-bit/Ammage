/**
 * DeathVNC - Browser-based VNC Client
 * Main client class
 * 
 * By DeathLegion Team
 */

import { RFB } from './core/rfb.js';
import { DEFAULTS, CONNECTION_STATES, ERROR_CODES, MOUSE_BUTTONS, TOUCH_GESTURES, CLOUD_EVENTS, SKILL_EVENTS } from './core/constants.js';
import { Log, setLogLevel, addLogHandler, removeLogHandler, createLogger } from './util/logging.js';
import { EventTargetMixin } from './util/eventtarget.js';

/**
 * DeathVNC - Main VNC Client Class
 * 
 * This is the main class that provides a high-level interface for VNC connections.
 * It handles WebSocket connections, authentication, and provides a simple API
 * for controlling remote desktops.
 */
export class DeathVNC extends EventTargetMixin {
  
  /**
   * Create a new DeathVNC instance
   * @param {HTMLElement|string} target - DOM element or selector to render into
   * @param {Object} options - Configuration options
   */
  constructor(target, options = {}) {
    super();
    
    // Parse target
    if (typeof target === 'string') {
      const element = document.querySelector(target);
      if (!element) {
        throw new Error(`Element not found: ${target}`);
      }
      this._target = element;
    } else if (target instanceof HTMLElement) {
      this._target = target;
    } else {
      throw new Error('Target must be a DOM element or selector string');
    }
    
    // Store options
    this._options = {
      ...DEFAULTS,
      ...options
    };
    
    // Create RFB instance
    this._rfb = null;
    
    // Connection state
    this._connected = false;
    this._connecting = false;
    
    // Display elements
    this._canvas = null;
    this._container = null;
    
    // Input state
    this._mousePos = { x: 0, y: 0 };
    this._mouseButtonMask = 0;
    this._touchActive = false;
    this._touchStartTime = 0;
    this._touchStartPos = { x: 0, y: 0 };
    this._lastTapTime = 0;
    
    // Clipboard
    this._clipboardText = '';
    
    // Cloud integration
    this._cloudPlugin = null;
    this._cloudConnected = false;
    
    // Skill integration
    this._skillHandler = null;
    
    // Event handlers
    this._eventHandlers = {
      handleMouseDown: this._handleMouseDown.bind(this),
      handleMouseUp: this._handleMouseUp.bind(this),
      handleMouseMove: this._handleMouseMove.bind(this),
      handleMouseWheel: this._handleMouseWheel.bind(this),
      handleContextMenu: this._handleContextMenu.bind(this),
      handleTouchStart: this._handleTouchStart.bind(this),
      handleTouchEnd: this._handleTouchEnd.bind(this),
      handleTouchMove: this._handleTouchMove.bind(this),
      handleTouchCancel: this._handleTouchCancel.bind(this),
      handleKeyDown: this._handleKeyDown.bind(this),
      handleKeyUp: this._handleKeyUp.bind(this),
      handleKeyPress: this._handleKeyPress.bind(this),
      handlePaste: this._handlePaste.bind(this),
      handleCopy: this._handleCopy.bind(this),
      handleCut: this._handleCut.bind(this),
      handleResize: this._handleResize.bind(this),
      handleRfbConnect: this._handleRfbConnect.bind(this),
      handleRfbDisconnect: this._handleRfbDisconnect.bind(this),
      handleRfbError: this._handleRfbError.bind(this),
      handleRfbFramebufferUpdate: this._handleRfbFramebufferUpdate.bind(this),
      handleRfbClipboard: this._handleRfbClipboard.bind(this),
      handleRfbBell: this._handleRfbBell.bind(this)
    };
    
    // Initialize
    this._init();
  }
  
  /**
   * Initialize the DeathVNC client
   */
  _init() {
    Log.debug('>> DeathVNC._init');
    
    // Create container
    this._createContainer();
    
    // Create canvas
    this._createCanvas();
    
    // Setup event listeners
    this._setupEventListeners();
    
    // Set log level from options
    if (this._options.logLevel !== undefined) {
      setLogLevel(this._options.logLevel);
    }
    
    // Add custom log handler if provided
    if (this._options.logHandler) {
      addLogHandler(this._options.logHandler);
    }
    
    Log.debug('<< DeathVNC._init');
  }
  
  /**
   * Create container element
   */
  _createContainer() {
    this._container = document.createElement('div');
    this._container.className = 'deathvnc-container';
    this._container.style.position = 'relative';
    this._container.style.width = '100%';
    this._container.style.height = '100%';
    this._container.style.overflow = 'hidden';
    this._container.style.backgroundColor = this._options.background || '#282828';
    
    this._target.appendChild(this._container);
  }
  
  /**
   * Create canvas element
   */
  _createCanvas() {
    this._canvas = document.createElement('canvas');
    this._canvas.className = 'deathvnc-canvas';
    this._canvas.style.position = 'absolute';
    this._canvas.style.top = '0';
    this._canvas.style.left = '0';
    this._canvas.style.cursor = this._options.showDotCursor ? 'none' : 'default';
    this._canvas.tabIndex = 0; // Make canvas focusable
    
    // Set initial size
    this._resizeCanvas();
    
    this._container.appendChild(this._canvas);
  }
  
  /**
   * Setup event listeners
   */
  _setupEventListeners() {
    // Mouse events
    this._canvas.addEventListener('mousedown', this._eventHandlers.handleMouseDown);
    this._canvas.addEventListener('mouseup', this._eventHandlers.handleMouseUp);
    this._canvas.addEventListener('mousemove', this._eventHandlers.handleMouseMove);
    this._canvas.addEventListener('wheel', this._eventHandlers.handleMouseWheel);
    this._canvas.addEventListener('contextmenu', this._eventHandlers.handleContextMenu);
    
    // Touch events
    this._canvas.addEventListener('touchstart', this._eventHandlers.handleTouchStart, { passive: false });
    this._canvas.addEventListener('touchend', this._eventHandlers.handleTouchEnd, { passive: false });
    this._canvas.addEventListener('touchmove', this._eventHandlers.handleTouchMove, { passive: false });
    this._canvas.addEventListener('touchcancel', this._eventHandlers.handleTouchCancel, { passive: false });
    
    // Keyboard events
    this._canvas.addEventListener('keydown', this._eventHandlers.handleKeyDown);
    this._canvas.addEventListener('keyup', this._eventHandlers.handleKeyUp);
    this._canvas.addEventListener('keypress', this._eventHandlers.handleKeyPress);
    
    // Clipboard events
    this._canvas.addEventListener('paste', this._eventHandlers.handlePaste);
    this._canvas.addEventListener('copy', this._eventHandlers.handleCopy);
    this._canvas.addEventListener('cut', this._eventHandlers.handleCut);
    
    // Resize events
    window.addEventListener('resize', this._eventHandlers.handleResize);
    
    // Setup ResizeObserver for container
    this._resizeObserver = new ResizeObserver(this._eventHandlers.handleResize);
    this._resizeObserver.observe(this._container);
  }
  
  /**
   * Cleanup event listeners
   */
  _cleanupEventListeners() {
    if (!this._canvas) return;
    
    // Mouse events
    this._canvas.removeEventListener('mousedown', this._eventHandlers.handleMouseDown);
    this._canvas.removeEventListener('mouseup', this._eventHandlers.handleMouseUp);
    this._canvas.removeEventListener('mousemove', this._eventHandlers.handleMouseMove);
    this._canvas.removeEventListener('wheel', this._eventHandlers.handleMouseWheel);
    this._canvas.removeEventListener('contextmenu', this._eventHandlers.handleContextMenu);
    
    // Touch events
    this._canvas.removeEventListener('touchstart', this._eventHandlers.handleTouchStart);
    this._canvas.removeEventListener('touchend', this._eventHandlers.handleTouchEnd);
    this._canvas.removeEventListener('touchmove', this._eventHandlers.handleTouchMove);
    this._canvas.removeEventListener('touchcancel', this._eventHandlers.handleTouchCancel);
    
    // Keyboard events
    this._canvas.removeEventListener('keydown', this._eventHandlers.handleKeyDown);
    this._canvas.removeEventListener('keyup', this._eventHandlers.handleKeyUp);
    this._canvas.removeEventListener('keypress', this._eventHandlers.handleKeyPress);
    
    // Clipboard events
    this._canvas.removeEventListener('paste', this._eventHandlers.handlePaste);
    this._canvas.removeEventListener('copy', this._eventHandlers.handleCopy);
    this._canvas.removeEventListener('cut', this._eventHandlers.handleCut);
    
    // Resize events
    window.removeEventListener('resize', this._eventHandlers.handleResize);
    
    // Cleanup ResizeObserver
    if (this._resizeObserver) {
      this._resizeObserver.disconnect();
      this._resizeObserver = null;
    }
  }
  
  /**
   * Handle mouse down
   */
  _handleMouseDown(event) {
    if (this._options.viewOnly) return;
    
    this._canvas.focus();
    
    // Update button mask
    switch (event.button) {
      case 0: // Left
        this._mouseButtonMask |= MOUSE_BUTTONS.LEFT;
        break;
      case 1: // Middle
        this._mouseButtonMask |= MOUSE_BUTTONS.MIDDLE;
        break;
      case 2: // Right
        this._mouseButtonMask |= MOUSE_BUTTONS.RIGHT;
        break;
      case 3: // Back
        this._mouseButtonMask |= MOUSE_BUTTONS.BACK;
        break;
      case 4: // Forward
        this._mouseButtonMask |= MOUSE_BUTTONS.FORWARD;
        break;
    }
    
    // Get position relative to canvas
    const rect = this._canvas.getBoundingClientRect();
    const x = Math.floor((event.clientX - rect.left) * (this._canvas.width / rect.width));
    const y = Math.floor((event.clientY - rect.top) * (this._canvas.height / rect.height));
    
    this._mousePos = { x, y };
    
    // Send pointer event
    if (this._rfb) {
      this._rfb.sendPointer(x, y, this._mouseButtonMask);
    }
    
    // Prevent default to avoid text selection
    event.preventDefault();
  }
  
  /**
   * Handle mouse up
   */
  _handleMouseUp(event) {
    if (this._options.viewOnly) return;
    
    // Update button mask
    switch (event.button) {
      case 0: // Left
        this._mouseButtonMask &= ~MOUSE_BUTTONS.LEFT;
        break;
      case 1: // Middle
        this._mouseButtonMask &= ~MOUSE_BUTTONS.MIDDLE;
        break;
      case 2: // Right
        this._mouseButtonMask &= ~MOUSE_BUTTONS.RIGHT;
        break;
      case 3: // Back
        this._mouseButtonMask &= ~MOUSE_BUTTONS.BACK;
        break;
      case 4: // Forward
        this._mouseButtonMask &= ~MOUSE_BUTTONS.FORWARD;
        break;
    }
    
    // Get position relative to canvas
    const rect = this._canvas.getBoundingClientRect();
    const x = Math.floor((event.clientX - rect.left) * (this._canvas.width / rect.width));
    const y = Math.floor((event.clientY - rect.top) * (this._canvas.height / rect.height));
    
    this._mousePos = { x, y };
    
    // Send pointer event
    if (this._rfb) {
      this._rfb.sendPointer(x, y, this._mouseButtonMask);
    }
    
    // Prevent default
    event.preventDefault();
  }
  
  /**
   * Handle mouse move
   */
  _handleMouseMove(event) {
    if (this._options.viewOnly) return;
    
    // Get position relative to canvas
    const rect = this._canvas.getBoundingClientRect();
    const x = Math.floor((event.clientX - rect.left) * (this._canvas.width / rect.width));
    const y = Math.floor((event.clientY - rect.top) * (this._canvas.height / rect.height));
    
    this._mousePos = { x, y };
    
    // Send pointer event
    if (this._rfb) {
      this._rfb.sendPointer(x, y, this._mouseButtonMask);
    }
  }
  
  /**
   * Handle mouse wheel
   */
  _handleMouseWheel(event) {
    if (this._options.viewOnly) return;
    
    // Handle wheel events
    let buttonMask = this._mouseButtonMask;
    
    if (event.deltaY > 0) {
      buttonMask |= MOUSE_BUTTONS.WHEEL_DOWN;
    } else if (event.deltaY < 0) {
      buttonMask |= MOUSE_BUTTONS.WHEEL_UP;
    }
    
    // Get position relative to canvas
    const rect = this._canvas.getBoundingClientRect();
    const x = Math.floor((event.clientX - rect.left) * (this._canvas.width / rect.width));
    const y = Math.floor((event.clientY - rect.top) * (this._canvas.height / rect.height));
    
    // Send pointer event
    if (this._rfb) {
      this._rfb.sendPointer(x, y, buttonMask);
      
      // Reset wheel buttons
      setTimeout(() => {
        this._rfb.sendPointer(x, y, this._mouseButtonMask);
      }, 50);
    }
    
    // Prevent default to avoid page scrolling
    event.preventDefault();
  }
  
  /**
   * Handle context menu
   */
  _handleContextMenu(event) {
    // Prevent context menu on canvas
    event.preventDefault();
  }
  
  /**
   * Handle touch start
   */
  _handleTouchStart(event) {
    if (this._options.viewOnly) return;
    
    this._canvas.focus();
    this._touchActive = true;
    this._touchStartTime = Date.now();
    
    const touch = event.touches[0];
    const rect = this._canvas.getBoundingClientRect();
    this._touchStartPos = {
      x: Math.floor((touch.clientX - rect.left) * (this._canvas.width / rect.width)),
      y: Math.floor((touch.clientY - rect.top) * (this._canvas.height / rect.height))
    };
    this._mousePos = { ...this._touchStartPos };
    
    // Single tap - left mouse down
    this._mouseButtonMask |= MOUSE_BUTTONS.LEFT;
    
    if (this._rfb) {
      this._rfb.sendPointer(this._touchStartPos.x, this._touchStartPos.y, this._mouseButtonMask);
    }
    
    event.preventDefault();
  }
  
  /**
   * Handle touch end
   */
  _handleTouchEnd(event) {
    if (this._options.viewOnly) return;
    
    const now = Date.now();
    const touchDuration = now - this._touchStartTime;
    
    // Check for double tap
    if (now - this._lastTapTime < 300) {
      // Double tap
      this._handleGesture(TOUCH_GESTURES.DOUBLE_TAP, this._touchStartPos);
      this._lastTapTime = 0;
    } else if (touchDuration < 300) {
      // Single tap
      this._handleGesture(TOUCH_GESTURES.TAP, this._touchStartPos);
      this._lastTapTime = now;
    } else {
      // Long press
      this._handleGesture(TOUCH_GESTURES.LONG_PRESS, this._touchStartPos);
    }
    
    this._touchActive = false;
    
    // Release mouse button
    this._mouseButtonMask &= ~MOUSE_BUTTONS.LEFT;
    
    if (this._rfb) {
      this._rfb.sendPointer(this._touchStartPos.x, this._touchStartPos.y, this._mouseButtonMask);
    }
    
    event.preventDefault();
  }
  
  /**
   * Handle touch move
   */
  _handleTouchMove(event) {
    if (this._options.viewOnly) return;
    
    if (!this._touchActive) return;
    
    const touch = event.touches[0];
    const rect = this._canvas.getBoundingClientRect();
    const x = Math.floor((touch.clientX - rect.left) * (this._canvas.width / rect.width));
    const y = Math.floor((touch.clientY - rect.top) * (this._canvas.height / rect.height));
    
    this._mousePos = { x, y };
    
    // Handle pan gesture
    const dx = x - this._touchStartPos.x;
    const dy = y - this._touchStartPos.y;
    
    if (Math.abs(dx) > 10 || Math.abs(dy) > 10) {
      this._handleGesture(TOUCH_GESTURES.PAN, { x, y, dx, dy });
      this._touchStartPos = { x, y };
    }
    
    // Send pointer event
    if (this._rfb) {
      this._rfb.sendPointer(x, y, this._mouseButtonMask);
    }
    
    event.preventDefault();
  }
  
  /**
   * Handle touch cancel
   */
  _handleTouchCancel(event) {
    if (this._options.viewOnly) return;
    
    this._touchActive = false;
    this._mouseButtonMask &= ~MOUSE_BUTTONS.LEFT;
    
    if (this._rfb) {
      this._rfb.sendPointer(this._touchStartPos.x, this._touchStartPos.y, this._mouseButtonMask);
    }
    
    event.preventDefault();
  }
  
  /**
   * Handle gesture
   */
  _handleGesture(type, data) {
    Log.debug(`Gesture: ${type}`, data);
    
    // Dispatch gesture event
    this.dispatchEvent(new CustomEvent('gesture', {
      detail: { type, data }
    }));
    
    // Handle specific gestures
    switch (type) {
      case TOUCH_GESTURES.DOUBLE_TAP:
        // Double tap - right click
        this._mouseButtonMask |= MOUSE_BUTTONS.RIGHT;
        if (this._rfb) {
          this._rfb.sendPointer(data.x, data.y, this._mouseButtonMask);
          setTimeout(() => {
            this._mouseButtonMask &= ~MOUSE_BUTTONS.RIGHT;
            if (this._rfb) {
              this._rfb.sendPointer(data.x, data.y, this._mouseButtonMask);
            }
          }, 100);
        }
        break;
      
      case TOUCH_GESTURES.LONG_PRESS:
        // Long press - show context menu
        this._handleGesture(TOUCH_GESTURES.TAP, data); // Simulate tap
        break;
    }
  }
  
  /**
   * Handle key down
   */
  _handleKeyDown(event) {
    if (this._options.viewOnly) return;
    
    // Don't handle if typing in an input field
    if (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA') {
      return;
    }
    
    // Convert key event to keysym
    const keysym = this._keyEventToKeysym(event);
    
    if (keysym && this._rfb) {
      this._rfb.sendKey(keysym, true);
    }
    
    // Prevent default for special keys
    if ([
      'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
      'Backspace', 'Delete', 'Tab', 'Enter', 'Escape',
      'Control', 'Alt', 'Shift', 'Meta'
    ].includes(event.key)) {
      event.preventDefault();
    }
  }
  
  /**
   * Handle key up
   */
  _handleKeyUp(event) {
    if (this._options.viewOnly) return;
    
    // Don't handle if typing in an input field
    if (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA') {
      return;
    }
    
    // Convert key event to keysym
    const keysym = this._keyEventToKeysym(event);
    
    if (keysym && this._rfb) {
      this._rfb.sendKey(keysym, false);
    }
    
    // Prevent default for special keys
    if ([
      'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
      'Backspace', 'Delete', 'Tab', 'Enter', 'Escape',
      'Control', 'Alt', 'Shift', 'Meta'
    ].includes(event.key)) {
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
   * Convert key event to keysym
   */
  _keyEventToKeysym(event) {
    // Map common keys to keysyms
    const keyMap = {
      'Backspace': 0xFF08,
      'Tab': 0xFF09,
      'Enter': 0xFF0D,
      'Escape': 0xFF1B,
      'ArrowUp': 0xFF52,
      'ArrowDown': 0xFF54,
      'ArrowLeft': 0xFF51,
      'ArrowRight': 0xFF53,
      'Delete': 0xFFFF,
      'Home': 0xFF50,
      'End': 0xFF57,
      'PageUp': 0xFF55,
      'PageDown': 0xFF56,
      'Control': 0xFFE3,
      'Alt': 0xFFE9,
      'Shift': 0xFFE1,
      'Meta': 0xFFE7,
      ' ': 0x0020
    };
    
    if (keyMap[event.key]) {
      return keyMap[event.key];
    }
    
    // For character keys, use the character code
    if (event.key.length === 1) {
      return event.key.charCodeAt(0);
    }
    
    return null;
  }
  
  /**
   * Handle paste event
   */
  _handlePaste(event) {
    if (this._options.viewOnly) return;
    
    const text = event.clipboardData.getData('text/plain');
    if (text && this._rfb) {
      this._rfb.sendClipboardText(text);
    }
    
    // Prevent default to avoid pasting into canvas
    event.preventDefault();
  }
  
  /**
   * Handle copy event
   */
  _handleCopy(event) {
    if (this._options.viewOnly) return;
    
    // Copy clipboard text to system clipboard
    if (this._clipboardText) {
      event.clipboardData.setData('text/plain', this._clipboardText);
      event.preventDefault();
    }
  }
  
  /**
   * Handle cut event
   */
  _handleCut(event) {
    this._handleCopy(event);
  }
  
  /**
   * Handle resize
   */
  _handleResize() {
    this._resizeCanvas();
    
    // Request remote resize if enabled
    if (this._options.resizeSession && this._rfb) {
      const rect = this._container.getBoundingClientRect();
      this._rfb.resizeSession = true;
    }
  }
  
  /**
   * Resize canvas to fit container
   */
  _resizeCanvas() {
    if (!this._canvas || !this._container) return;
    
    const rect = this._container.getBoundingClientRect();
    const width = Math.floor(rect.width);
    const height = Math.floor(rect.height);
    
    // Only resize if dimensions changed
    if (this._canvas.width !== width || this._canvas.height !== height) {
      this._canvas.width = width;
      this._canvas.height = height;
      
      Log.debug(`Canvas resized to ${width}x${height}`);
    }
  }
  
  /**
   * Handle RFB connect
   */
  _handleRfbConnect(event) {
    this._connected = true;
    this._connecting = false;
    
    Log.info(`Connected to VNC server: ${event.detail.name} (${event.detail.width}x${event.detail.height})`);
    
    // Dispatch connect event
    this.dispatchEvent(new CustomEvent('connect', {
      detail: event.detail
    }));
  }
  
  /**
   * Handle RFB disconnect
   */
  _handleRfbDisconnect(event) {
    this._connected = false;
    this._connecting = false;
    
    Log.info('Disconnected from VNC server');
    
    // Dispatch disconnect event
    this.dispatchEvent(new CustomEvent('disconnect', {
      detail: event.detail
    }));
  }
  
  /**
   * Handle RFB error
   */
  _handleRfbError(event) {
    Log.error(`RFB error: ${event.detail.message} (code: ${event.detail.code})`);
    
    // Dispatch error event
    this.dispatchEvent(new CustomEvent('error', {
      detail: event.detail
    }));
  }
  
  /**
   * Handle RFB framebuffer update
   */
  _handleRfbFramebufferUpdate(event) {
    // Dispatch framebuffer update event
    this.dispatchEvent(new CustomEvent('framebufferupdate', {
      detail: event.detail
    }));
  }
  
  /**
   * Handle RFB clipboard
   */
  _handleRfbClipboard(event) {
    this._clipboardText = event.detail.text;
    
    // Dispatch clipboard event
    this.dispatchEvent(new CustomEvent('clipboard', {
      detail: { text: this._clipboardText }
    }));
  }
  
  /**
   * Handle RFB bell
   */
  _handleRfbBell() {
    // Dispatch bell event
    this.dispatchEvent(new CustomEvent('bell'));
  }
  
  // ===== PUBLIC METHODS =====
  
  /**
   * Connect to VNC server
   * @param {string} url - WebSocket URL
   * @param {Object} credentials - Connection credentials
   */
  connect(url, credentials = {}) {
    if (this._connected) {
      Log.warn('Already connected');
      return Promise.resolve();
    }
    
    if (this._connecting) {
      Log.warn('Already connecting');
      return Promise.resolve();
    }
    
    this._connecting = true;
    
    // Create RFB instance
    this._rfb = new RFB(this._container, url, {
      credentials,
      shared: this._options.shared,
      wsProtocols: this._options.wsProtocols
    });
    
    // Setup RFB event handlers
    this._rfb.addEventListener('connect', this._eventHandlers.handleRfbConnect);
    this._rfb.addEventListener('disconnect', this._eventHandlers.handleRfbDisconnect);
    this._rfb.addEventListener('error', this._eventHandlers.handleRfbError);
    this._rfb.addEventListener('framebufferupdate', this._eventHandlers.handleRfbFramebufferUpdate);
    this._rfb.addEventListener('clipboard', this._eventHandlers.handleRfbClipboard);
    this._rfb.addEventListener('bell', this._eventHandlers.handleRfbBell);
    
    // Set RFB options
    this._rfb.viewOnly = this._options.viewOnly;
    this._rfb.qualityLevel = this._options.qualityLevel;
    this._rfb.compressionLevel = this._options.compressionLevel;
    
    // Start connection
    this._rfb.connect();
    
    return new Promise((resolve, reject) => {
      const onConnect = () => {
        this._rfb.removeEventListener('connect', onConnect);
        this._rfb.removeEventListener('error', onError);
        resolve();
      };
      
      const onError = (event) => {
        this._rfb.removeEventListener('connect', onConnect);
        this._rfb.removeEventListener('error', onError);
        reject(new Error(event.detail.message));
      };
      
      this._rfb.addEventListener('connect', onConnect);
      this._rfb.addEventListener('error', onError);
    });
  }
  
  /**
   * Disconnect from VNC server
   */
  disconnect() {
    if (!this._connected && !this._connecting) {
      return Promise.resolve();
    }
    
    this._connecting = false;
    
    if (this._rfb) {
      this._rfb.disconnect();
    }
    
    return Promise.resolve();
  }
  
  /**
   * Send credentials for authentication
   * @param {Object} credentials - Connection credentials
   */
  sendCredentials(credentials) {
    if (this._rfb) {
      this._rfb.sendCredentials(credentials);
    }
  }
  
  /**
   * Send Ctrl+Alt+Del
   */
  sendCtrlAltDel() {
    if (this._rfb) {
      this._rfb.sendCtrlAltDel();
    }
  }
  
  /**
   * Send clipboard text
   * @param {string} text - Text to send
   */
  sendClipboardText(text) {
    if (this._rfb) {
      this._rfb.sendClipboardText(text);
    }
  }
  
  /**
   * Request framebuffer update
   * @param {boolean} incremental - Whether to request incremental update
   * @param {number} x - X position
   * @param {number} y - Y position
   * @param {number} width - Width
   * @param {number} height - Height
   */
  requestFramebufferUpdate(incremental = false, x = 0, y = 0, width = null, height = null) {
    if (this._rfb) {
      this._rfb.requestFramebufferUpdate(incremental, x, y, width, height);
    }
  }
  
  /**
   * Focus the canvas
   */
  focus() {
    if (this._canvas) {
      this._canvas.focus();
    }
  }
  
  /**
   * Blur the canvas
   */
  blur() {
    if (this._canvas) {
      this._canvas.blur();
    }
  }
  
  /**
   * Get canvas element
   */
  getCanvas() {
    return this._canvas;
  }
  
  /**
   * Get container element
   */
  getContainer() {
    return this._container;
  }
  
  /**
   * Get RFB instance
   */
  getRFB() {
    return this._rfb;
  }
  
  /**
   * Set view only mode
   * @param {boolean} viewOnly - Whether to enable view only mode
   */
  setViewOnly(viewOnly) {
    this._options.viewOnly = viewOnly;
    if (this._rfb) {
      this._rfb.viewOnly = viewOnly;
    }
  }
  
  /**
   * Set quality level
   * @param {number} level - Quality level (0-9)
   */
  setQualityLevel(level) {
    this._options.qualityLevel = level;
    if (this._rfb) {
      this._rfb.qualityLevel = level;
    }
  }
  
  /**
   * Set compression level
   * @param {number} level - Compression level (0-9)
   */
  setCompressionLevel(level) {
    this._options.compressionLevel = level;
    if (this._rfb) {
      this._rfb.compressionLevel = level;
    }
  }
  
  /**
   * Set shared mode
   * @param {boolean} shared - Whether to enable shared mode
   */
  setShared(shared) {
    this._options.shared = shared;
    if (this._rfb) {
      this._rfb.shared = shared;
    }
  }
  
  /**
   * Set resize session
   * @param {boolean} resize - Whether to enable resize session
   */
  setResizeSession(resize) {
    this._options.resizeSession = resize;
    if (this._rfb) {
      this._rfb.resizeSession = resize;
    }
  }
  
  /**
   * Cleanup resources
   */
  destroy() {
    Log.debug('>> DeathVNC.destroy');
    
    // Disconnect
    this.disconnect();
    
    // Cleanup event listeners
    this._cleanupEventListeners();
    
    // Remove elements
    if (this._container && this._container.parentNode) {
      this._container.parentNode.removeChild(this._container);
    }
    
    // Cleanup RFB
    if (this._rfb) {
      this._rfb.clearEventListeners();
      this._rfb = null;
    }
    
    // Cleanup references
    this._canvas = null;
    this._container = null;
    this._target = null;
    
    Log.debug('<< DeathVNC.destroy');
  }
  
  // ===== CLOUD INTEGRATION =====
  
  /**
   * Set cloud plugin
   * @param {Object} plugin - Cloud plugin instance
   */
  setCloudPlugin(plugin) {
    this._cloudPlugin = plugin;
    
    if (plugin) {
      // Setup cloud event handlers
      plugin.addEventListener(CLOUD_EVENTS.CONNECT, (event) => {
        this._handleCloudEvent(CLOUD_EVENTS.CONNECT, event);
      });
      
      plugin.addEventListener(CLOUD_EVENTS.DISCONNECT, (event) => {
        this._handleCloudEvent(CLOUD_EVENTS.DISCONNECT, event);
      });
      
      plugin.addEventListener(CLOUD_EVENTS.AUTHENTICATE, (event) => {
        this._handleCloudEvent(CLOUD_EVENTS.AUTHENTICATE, event);
      });
      
      plugin.addEventListener(CLOUD_EVENTS.ERROR, (event) => {
        this._handleCloudEvent(CLOUD_EVENTS.ERROR, event);
      });
    }
  }
  
  /**
   * Handle cloud event
   */
  _handleCloudEvent(type, event) {
    Log.debug(`Cloud event: ${type}`, event);
    
    switch (type) {
      case CLOUD_EVENTS.CONNECT:
        this._cloudConnected = true;
        this.dispatchEvent(new CustomEvent('cloudconnect', {
          detail: event.detail
        }));
        break;
      
      case CLOUD_EVENTS.DISCONNECT:
        this._cloudConnected = false;
        this.dispatchEvent(new CustomEvent('clouddisconnect', {
          detail: event.detail
        }));
        break;
      
      case CLOUD_EVENTS.AUTHENTICATE:
        this.dispatchEvent(new CustomEvent('cloudauthenticate', {
          detail: event.detail
        }));
        break;
      
      case CLOUD_EVENTS.ERROR:
        this.dispatchEvent(new CustomEvent('clouderror', {
          detail: event.detail
        }));
        break;
    }
  }
  
  /**
   * Connect via cloud
   * @param {Object} options - Cloud connection options
   */
  async connectCloud(options) {
    if (!this._cloudPlugin) {
      throw new Error('No cloud plugin set');
    }
    
    try {
      const result = await this._cloudPlugin.connect(options);
      
      if (result.url) {
        // Connect to the provided URL
        await this.connect(result.url, result.credentials);
      }
      
      return result;
    } catch (error) {
      Log.error(`Cloud connection failed: ${error.message}`);
      throw error;
    }
  }
  
  /**
   * Disconnect from cloud
   */
  async disconnectCloud() {
    if (this._cloudPlugin) {
      await this._cloudPlugin.disconnect();
    }
  }
  
  // ===== SKILL INTEGRATION =====
  
  /**
   * Set skill handler
   * @param {Function} handler - Skill command handler
   */
  setSkillHandler(handler) {
    this._skillHandler = handler;
  }
  
  /**
   * Send skill command
   * @param {string} command - Command to send
   * @param {Object} data - Command data
   */
  sendSkillCommand(command, data = {}) {
    if (this._skillHandler) {
      return this._skillHandler(command, data);
    }
    
    // Dispatch skill command event
    this.dispatchEvent(new CustomEvent(SKILL_EVENTS.COMMAND, {
      detail: { command, data }
    }));
  }
  
  /**
   * Handle skill response
   * @param {Object} response - Response data
   */
  handleSkillResponse(response) {
    this.dispatchEvent(new CustomEvent(SKILL_EVENTS.RESPONSE, {
      detail: response
    }));
  }
  
  // ===== PROPERTIES =====
  
  get connected() {
    return this._connected;
  }
  
  get connecting() {
    return this._connecting;
  }
  
  get cloudConnected() {
    return this._cloudConnected;
  }
  
  get viewOnly() {
    return this._options.viewOnly;
  }
  
  get qualityLevel() {
    return this._options.qualityLevel;
  }
  
  get compressionLevel() {
    return this._options.compressionLevel;
  }
  
  get shared() {
    return this._options.shared;
  }
  
  get resizeSession() {
    return this._options.resizeSession;
  }
  
  get clipboardText() {
    return this._clipboardText;
  }
}

/**
 * Create a DeathVNC instance
 * @param {HTMLElement|string} target - DOM element or selector
 * @param {Object} options - Configuration options
 */
export function createDeathVNC(target, options = {}) {
  return new DeathVNC(target, options);
}

export default DeathVNC;
