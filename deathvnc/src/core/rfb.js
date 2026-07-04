/**
 * DeathVNC - Browser-based VNC Client
 * Core RFB Protocol implementation
 * 
 * By DeathLegion Team
 */

import { EventTargetMixin } from '../util/eventtarget.js';
import { RFBMessages } from './messages.js';
import { SECURITY_TYPES, AUTH_TYPES, ENCODINGS, CONNECTION_STATES, DEFAULTS, ERROR_CODES } from './constants.js';
import { Log } from '../util/logging.js';
import { toUnsigned32bit, toSigned32bit } from '../util/int.js';
import { encodeUTF8, decodeUTF8 } from '../util/strings.js';

/**
 * RFB (Remote Framebuffer) Protocol Client
 * 
 * This class implements the RFB protocol used by VNC servers.
 * It handles connection, authentication, and framebuffer updates.
 */
export class RFB extends EventTargetMixin {
  
  /**
   * Create a new RFB client
   * @param {HTMLElement} target - DOM element to render into
   * @param {string|WebSocket} urlOrSocket - WebSocket URL or existing WebSocket
   * @param {Object} options - Configuration options
   */
  constructor(target, urlOrSocket, options = {}) {
    super();
    
    if (!target) {
      throw new Error('Must specify target element');
    }
    
    if (!urlOrSocket) {
      throw new Error('Must specify URL or WebSocket');
    }
    
    // Store target
    this._target = target;
    
    // Connection settings
    this._url = typeof urlOrSocket === 'string' ? urlOrSocket : null;
    this._socket = typeof urlOrSocket === 'string' ? null : urlOrSocket;
    this._credentials = options.credentials || {};
    this._shared = options.shared !== undefined ? options.shared : DEFAULTS.SHARED;
    this._repeaterID = options.repeaterID || '';
    this._wsProtocols = options.wsProtocols || [];
    
    // Connection state
    this._connectionState = CONNECTION_STATES.DISCONNECTED;
    this._initState = '';
    this._authScheme = null;
    this._cleanDisconnect = true;
    
    // Server capabilities
    this._version = 0;
    this._maxVersion = 3.8;
    this._tightVNC = false;
    this._veNCryptState = 0;
    this._xvpVer = 0;
    
    // Framebuffer info
    this._fbWidth = 0;
    this._fbHeight = 0;
    this._fbName = '';
    this._pixelFormat = null;
    
    // Capabilities
    this._capabilities = { power: false };
    this._supportsFence = false;
    this._supportsContinuousUpdates = false;
    this._enabledContinuousUpdates = false;
    this._supportsSetDesktopSize = false;
    this._screenID = 0;
    this._screenFlags = 0;
    this._pendingRemoteResize = false;
    this._lastResize = 0;
    
    // Extended features
    this._qemuExtKeyEventSupported = false;
    this._extendedPointerEventSupported = false;
    
    // Clipboard
    this._clipboardText = null;
    this._clipboardServerCapabilities = {
      actions: {},
      formats: {}
    };
    
    // WebSocket
    this._ws = null;
    this._messageQueue = [];
    
    // Display and input
    this._display = null;
    this._keyboard = null;
    this._mouse = null;
    this._clipboard = null;
    
    // Settings
    this._viewOnly = DEFAULTS.VIEW_ONLY;
    this._clipViewport = DEFAULTS.CLIP_VIEWPORT;
    this._scaleViewport = DEFAULTS.SCALE_VIEWPORT;
    this._resizeSession = DEFAULTS.RESIZE_SESSION;
    this._showDotCursor = DEFAULTS.SHOW_DOT_CURSOR;
    this._localCursor = DEFAULTS.LOCAL_CURSOR;
    this._qualityLevel = DEFAULTS.QUALITY_LEVEL;
    this._compressionLevel = DEFAULTS.COMPRESSION_LEVEL;
    
    // Encodings
    this._preferredEncodings = [
      ENCODINGS.ZRLE,
      ENCODINGS.TIGHT,
      ENCODINGS.TIGHT_PNG,
      ENCODINGS.HEXTILE,
      ENCODINGS.ZLIB,
      ENCODINGS.COPY_RECT,
      ENCODINGS.RRE,
      ENCODINGS.RAW
    ];
    
    // Mouse state
    this._mousePos = { x: 0, y: 0 };
    this._mouseButtonMask = 0;
    this._mouseLastMoveTime = 0;
    
    // Reconnection
    this._reconnectAttempts = 0;
    this._reconnectTimer = null;
    
    // Keep-alive
    this._keepAliveTimer = null;
    
    // Event handlers
    this._eventHandlers = {
      handleMessage: this._handleMessage.bind(this),
      handleOpen: this._handleOpen.bind(this),
      handleClose: this._handleClose.bind(this),
      handleError: this._handleError.bind(this)
    };
    
    // Initialize
    this._init();
  }
  
  /**
   * Initialize the RFB client
   */
  _init() {
    Log.debug('>> RFB._init');
    
    // Set connection state
    this._updateConnectionState(CONNECTION_STATES.CONNECTING);
    
    // Create WebSocket if needed
    if (this._url) {
      this._createWebSocket();
    } else {
      // Use existing socket
      this._attachWebSocket();
    }
    
    Log.debug('<< RFB._init');
  }
  
  /**
   * Create WebSocket connection
   */
  _createWebSocket() {
    Log.info(`Connecting to ${this._url}`);
    
    try {
      this._ws = new WebSocket(this._url, this._wsProtocols);
      this._setupWebSocketHandlers();
    } catch (error) {
      this._fail(`WebSocket creation failed: ${error.message}`, ERROR_CODES.NETWORK_ERROR);
    }
  }
  
  /**
   * Attach to existing WebSocket
   */
  _attachWebSocket() {
    if (!this._socket || this._socket.readyState === WebSocket.CLOSED) {
      this._fail('Cannot use closed WebSocket', ERROR_CODES.NETWORK_ERROR);
      return;
    }
    
    this._ws = this._socket;
    this._setupWebSocketHandlers();
    
    if (this._ws.readyState === WebSocket.OPEN) {
      this._handleOpen();
    }
  }
  
  /**
   * Setup WebSocket event handlers
   */
  _setupWebSocketHandlers() {
    this._ws.binaryType = 'arraybuffer';
    this._ws.onopen = this._eventHandlers.handleOpen;
    this._ws.onclose = this._eventHandlers.handleClose;
    this._ws.onerror = this._eventHandlers.handleError;
    this._ws.onmessage = this._eventHandlers.handleMessage;
  }
  
  /**
   * Handle WebSocket open
   */
  _handleOpen() {
    Log.debug('WebSocket opened');
    
    if (this._connectionState === CONNECTION_STATES.CONNECTING && 
        this._initState === '') {
      this._initState = 'ProtocolVersion';
      this._sendProtocolVersion();
    } else {
      this._fail('Unexpected WebSocket open', ERROR_CODES.PROTOCOL_ERROR);
    }
  }
  
  /**
   * Handle WebSocket close
   */
  _handleClose(event) {
    Log.debug('WebSocket closed');
    
    let msg = '';
    if (event.code) {
      msg = `(code: ${event.code}`;
      if (event.reason) {
        msg += `, reason: ${event.reason}`;
      }
      msg += ')';
    }
    
    switch (this._connectionState) {
      case CONNECTION_STATES.CONNECTING:
        this._fail(`Connection closed ${msg}`, ERROR_CODES.CONNECTION_FAILED);
        break;
      case CONNECTION_STATES.CONNECTED:
        this._updateConnectionState(CONNECTION_STATES.DISCONNECTING);
        this._updateConnectionState(CONNECTION_STATES.DISCONNECTED);
        break;
      case CONNECTION_STATES.DISCONNECTING:
        this._updateConnectionState(CONNECTION_STATES.DISCONNECTED);
        break;
      case CONNECTION_STATES.DISCONNECTED:
        this._fail(`Unexpected disconnect ${msg}`, ERROR_CODES.NETWORK_ERROR);
        break;
      default:
        this._fail(`Unexpected disconnect state ${msg}`, ERROR_CODES.NETWORK_ERROR);
    }
  }
  
  /**
   * Handle WebSocket error
   */
  _handleError(event) {
    Log.warn('WebSocket error');
    // Errors are usually followed by close events
  }
  
  /**
   * Handle incoming message
   */
  _handleMessage(event) {
    if (typeof event.data === 'string') {
      // Text message (protocol version, security types)
      this._handleTextMessage(event.data);
    } else if (event.data instanceof ArrayBuffer) {
      // Binary message (framebuffer updates, etc.)
      this._handleBinaryMessage(event.data);
    }
  }
  
  /**
   * Handle text message
   */
  _handleTextMessage(data) {
    Log.debug(`Received text message: ${data.substring(0, 50)}...`);
    
    switch (this._initState) {
      case 'ProtocolVersion':
        this._handleProtocolVersion(data);
        break;
      case 'SecurityTypes':
        this._handleSecurityTypes(data);
        break;
      default:
        Log.warn(`Unexpected text message in state: ${this._initState}`);
    }
  }
  
  /**
   * Handle binary message
   */
  _handleBinaryMessage(data) {
    const view = new DataView(data);
    const type = view.getUint8(0);
    
    switch (type) {
      case 0: // Framebuffer update
        this._handleFramebufferUpdate(data);
        break;
      case 1: // Set color map entries
        this._handleSetColorMapEntries(data);
        break;
      case 2: // Bell
        this._handleBell();
        break;
      case 3: // Server cut text
        this._handleServerCutText(data);
        break;
      default:
        Log.warn(`Unknown message type: ${type}`);
    }
  }
  
  /**
   * Handle protocol version message
   */
  _handleProtocolVersion(data) {
    const version = RFBMessages.parseProtocolVersion(data);
    if (!version) {
      this._fail('Invalid protocol version', ERROR_CODES.PROTOCOL_ERROR);
      return;
    }
    
    this._version = version.version;
    Log.info(`Server protocol version: ${version.version}`);
    
    // Choose the highest supported version
    const supportedVersions = Object.values(RFBMessages.RFB_VERSIONS)
      .filter(v => v <= this._maxVersion)
      .sort((a, b) => b - a);
    
    const chosenVersion = supportedVersions[0] || 3.8;
    
    // Send our protocol version
    const major = Math.floor(chosenVersion);
    const minor = Math.round((chosenVersion % 1) * 1000);
    this._send(RFBMessages.protocolVersion(major, minor));
    
    this._initState = 'SecurityTypes';
  }
  
  /**
   * Send protocol version
   */
  _sendProtocolVersion() {
    const major = Math.floor(this._maxVersion);
    const minor = Math.round((this._maxVersion % 1) * 1000);
    this._send(RFBMessages.protocolVersion(major, minor));
  }
  
  /**
   * Handle security types message
   */
  _handleSecurityTypes(data) {
    const view = new DataView(data);
    const count = view.getUint8(0);
    const types = [];
    
    for (let i = 0; i < count; i++) {
      const type = view.getUint32(1 + (i * 4), false);
      types.push(type);
    }
    
    Log.info(`Server security types: ${types.join(', ')}`);
    
    // Choose the best security type we support
    const chosenType = this._chooseSecurityType(types);
    
    if (chosenType === null) {
      this._fail('No supported security types', ERROR_CODES.UNSUPPORTED_AUTH);
      return;
    }
    
    this._authScheme = chosenType;
    this._send(RFBMessages.securityType(chosenType));
    
    switch (chosenType) {
      case SECURITY_TYPES.NONE:
        this._initState = 'ClientInit';
        break;
      case SECURITY_TYPES.VNC_AUTH:
        this._initState = 'VNCAuthChallenge';
        break;
      case SECURITY_TYPES.VENCRYPT:
        this._initState = 'VeNCrypt';
        break;
      default:
        this._initState = 'AuthChallenge';
    }
  }
  
  /**
   * Choose the best security type from available options
   */
  _chooseSecurityType(types) {
    // Prefer more secure types first
    const preferred = [
      SECURITY_TYPES.VENCRYPT,
      SECURITY_TYPES.TIGHT,
      SECURITY_TYPES.RA2,
      SECURITY_TYPES.VNC_AUTH,
      SECURITY_TYPES.NONE
    ];
    
    for (const preferredType of preferred) {
      if (types.includes(preferredType)) {
        return preferredType;
      }
    }
    
    // Fallback to first available type
    return types.length > 0 ? types[0] : null;
  }
  
  /**
   * Handle VNC authentication challenge
   */
  _handleVNCAuthChallenge(data) {
    const password = this._credentials.password || '';
    const response = RFBMessages.vncAuthResponse(data, password);
    this._send(response);
    this._initState = 'ClientInit';
  }
  
  /**
   * Handle client initialization
   */
  _handleClientInit() {
    this._send(RFBMessages.clientInit(this._shared));
    this._initState = 'ServerInit';
  }
  
  /**
   * Handle server initialization
   */
  _handleServerInit(data) {
    const serverInit = RFBMessages.parseServerInit(data);
    
    this._fbWidth = serverInit.width;
    this._fbHeight = serverInit.height;
    this._fbName = serverInit.name;
    this._pixelFormat = serverInit.pixelFormat;
    
    Log.info(`Server initialization: ${serverInit.width}x${serverInit.height}, ${serverInit.name}`);
    
    // Send pixel format
    this._send(RFBMessages.pixelFormat(this._pixelFormat));
    
    // Send encodings
    this._sendEncodings();
    
    // Request initial framebuffer update
    this._send(RFBMessages.framebufferUpdateRequest(false, 0, 0, this._fbWidth, this._fbHeight));
    
    // Update connection state
    this._updateConnectionState(CONNECTION_STATES.CONNECTED);
    
    // Dispatch connect event
    this.dispatchEvent(new CustomEvent('connect', {
      detail: {
        width: this._fbWidth,
        height: this._fbHeight,
        name: this._fbName
      }
    }));
    
    // Start keep-alive timer
    this._startKeepAlive();
  }
  
  /**
   * Send encoding preferences to server
   */
  _sendEncodings() {
    const encodings = [...this._preferredEncodings];
    
    // Add quality and compression level pseudo-encodings
    const qualityEncoding = ENCODINGS[`QUALITY_LEVEL_${this._qualityLevel}`];
    const compressionEncoding = ENCODINGS[`COMPRESSION_LEVEL_${this._compressionLevel}`];
    
    if (qualityEncoding) {
      encodings.push(qualityEncoding);
    }
    if (compressionEncoding) {
      encodings.push(compressionEncoding);
    }
    
    // Add extended features
    encodings.push(ENCODINGS.EXTENDED_CLIPBOARD);
    encodings.push(ENCODINGS.FENCE);
    encodings.push(ENCODINGS.CONTINUOUS_UPDATES);
    encodings.push(ENCODINGS.EXTENDED_DESKTOP_SIZE);
    
    this._send(RFBMessages.encodings(encodings));
  }
  
  /**
   * Handle framebuffer update
   */
  _handleFramebufferUpdate(data) {
    const header = RFBMessages.parseFramebufferUpdate(data);
    let offset = 4; // Skip header
    
    for (let i = 0; i < header.rectangles; i++) {
      const rectHeader = RFBMessages.parseRectangleHeader(data.slice(offset));
      offset += 12; // Rectangle header size
      
      const rectData = data.slice(offset, offset + rectHeader.width * rectHeader.height * 4);
      offset += rectData.byteLength;
      
      // Process rectangle
      this._processRectangle(rectHeader, rectData);
    }
    
    // Dispatch framebuffer update event
    this.dispatchEvent(new CustomEvent('framebufferupdate', {
      detail: { rectangles: header.rectangles }
    }));
  }
  
  /**
   * Process a rectangle from framebuffer update
   */
  _processRectangle(header, data) {
    // TODO: Implement rectangle decoding based on encoding
    switch (header.encoding) {
      case ENCODINGS.RAW:
        this._decodeRawRectangle(header, data);
        break;
      case ENCODINGS.COPY_RECT:
        this._decodeCopyRectRectangle(header, data);
        break;
      case ENCODINGS.HEXTILE:
        this._decodeHextileRectangle(header, data);
        break;
      case ENCODINGS.ZRLE:
        this._decodeZRLERectangle(header, data);
        break;
      case ENCODINGS.TIGHT:
        this._decodeTightRectangle(header, data);
        break;
      default:
        Log.warn(`Unsupported encoding: ${header.encoding}`);
    }
  }
  
  /**
   * Decode raw rectangle
   */
  _decodeRawRectangle(header, data) {
    // TODO: Implement raw rectangle decoding
    Log.debug(`Raw rectangle: ${header.x},${header.y} ${header.width}x${header.height}`);
  }
  
  /**
   * Decode copy rectangle
   */
  _decodeCopyRectRectangle(header, data) {
    // TODO: Implement copy rectangle decoding
    Log.debug(`CopyRect rectangle: ${header.x},${header.y} from ${data.getUint16(0)}:${data.getUint16(2)}`);
  }
  
  /**
   * Decode hextile rectangle
   */
  _decodeHextileRectangle(header, data) {
    // TODO: Implement hextile decoding
    Log.debug(`Hextile rectangle: ${header.x},${header.y} ${header.width}x${header.height}`);
  }
  
  /**
   * Decode ZRLE rectangle
   */
  _decodeZRLERectangle(header, data) {
    // TODO: Implement ZRLE decoding
    Log.debug(`ZRLE rectangle: ${header.x},${header.y} ${header.width}x${header.height}`);
  }
  
  /**
   * Decode tight rectangle
   */
  _decodeTightRectangle(header, data) {
    // TODO: Implement tight decoding
    Log.debug(`Tight rectangle: ${header.x},${header.y} ${header.width}x${header.height}`);
  }
  
  /**
   * Handle set color map entries
   */
  _handleSetColorMapEntries(data) {
    // TODO: Implement color map handling
    Log.debug('Set color map entries');
  }
  
  /**
   * Handle bell
   */
  _handleBell() {
    Log.debug('Bell received');
    this.dispatchEvent(new CustomEvent('bell'));
  }
  
  /**
   * Handle server cut text
   */
  _handleServerCutText(data) {
    const text = RFBMessages.parseServerCutText(data);
    Log.debug(`Server cut text: ${text}`);
    
    this._clipboardText = text;
    this.dispatchEvent(new CustomEvent('clipboard', {
      detail: { text }
    }));
  }
  
  /**
   * Send message to server
   */
  _send(message) {
    if (!this._ws || this._ws.readyState !== WebSocket.OPEN) {
      Log.warn('Cannot send message, WebSocket not open');
      return;
    }
    
    try {
      if (message instanceof ArrayBuffer) {
        this._ws.send(message);
      } else if (typeof message === 'string') {
        this._ws.send(message);
      } else {
        Log.warn('Unknown message type');
      }
    } catch (error) {
      Log.error(`Failed to send message: ${error.message}`);
    }
  }
  
  /**
   * Update connection state
   */
  _updateConnectionState(state) {
    const oldState = this._connectionState;
    
    if (state === oldState) {
      Log.debug(`Already in state '${state}', ignoring`);
      return;
    }
    
    // Validate state transitions
    switch (state) {
      case CONNECTION_STATES.CONNECTED:
        if (oldState !== CONNECTION_STATES.CONNECTING) {
          this._fail(`Bad transition to connected state, previous: ${oldState}`, ERROR_CODES.PROTOCOL_ERROR);
          return;
        }
        break;
      case CONNECTION_STATES.DISCONNECTED:
        if (oldState !== CONNECTION_STATES.DISCONNECTING) {
          this._fail(`Bad transition to disconnected state, previous: ${oldState}`, ERROR_CODES.PROTOCOL_ERROR);
          return;
        }
        break;
      case CONNECTION_STATES.CONNECTING:
        if (oldState !== CONNECTION_STATES.DISCONNECTED) {
          this._fail(`Bad transition to connecting state, previous: ${oldState}`, ERROR_CODES.PROTOCOL_ERROR);
          return;
        }
        break;
      case CONNECTION_STATES.DISCONNECTING:
        if (oldState !== CONNECTION_STATES.CONNECTED && 
            oldState !== CONNECTION_STATES.CONNECTING) {
          this._fail(`Bad transition to disconnecting state, previous: ${oldState}`, ERROR_CODES.PROTOCOL_ERROR);
          return;
        }
        break;
    }
    
    this._connectionState = state;
    Log.debug(`New state '${state}', was '${oldState}'`);
    
    // State change actions
    switch (state) {
      case CONNECTION_STATES.CONNECTING:
        this._reconnectAttempts = 0;
        if (this._url) {
          this._createWebSocket();
        } else {
          this._attachWebSocket();
        }
        break;
      case CONNECTION_STATES.CONNECTED:
        this._startKeepAlive();
        break;
      case CONNECTION_STATES.DISCONNECTING:
        this._stopKeepAlive();
        if (this._ws) {
          this._ws.close();
        }
        break;
      case CONNECTION_STATES.DISCONNECTED:
        this._stopKeepAlive();
        this.dispatchEvent(new CustomEvent('disconnect', {
          detail: { clean: this._cleanDisconnect }
        }));
        break;
    }
  }
  
  /**
   * Start keep-alive timer
   */
  _startKeepAlive() {
    this._stopKeepAlive();
    this._keepAliveTimer = setInterval(() => {
      if (this._connectionState === CONNECTION_STATES.CONNECTED) {
        this._send(RFBMessages.keepAlive());
      }
    }, DEFAULTS.KEEP_ALIVE_INTERVAL);
  }
  
  /**
   * Stop keep-alive timer
   */
  _stopKeepAlive() {
    if (this._keepAliveTimer) {
      clearInterval(this._keepAliveTimer);
      this._keepAliveTimer = null;
    }
  }
  
  /**
   * Handle connection failure
   */
  _fail(message, code = ERROR_CODES.CLIENT_ERROR) {
    Log.error(message);
    this._cleanDisconnect = false;
    this._updateConnectionState(CONNECTION_STATES.DISCONNECTED);
    
    this.dispatchEvent(new CustomEvent('error', {
      detail: { message, code }
    }));
    
    // Attempt reconnection if enabled
    if (this._reconnectAttempts < DEFAULTS.MAX_RECONNECT_ATTEMPTS) {
      this._reconnectAttempts++;
      setTimeout(() => {
        if (this._connectionState === CONNECTION_STATES.DISCONNECTED) {
          this._updateConnectionState(CONNECTION_STATES.CONNECTING);
        }
      }, DEFAULTS.RECONNECT_DELAY);
    }
  }
  
  // ===== PUBLIC METHODS =====
  
  /**
   * Connect to VNC server
   */
  connect() {
    if (this._connectionState !== CONNECTION_STATES.DISCONNECTED) {
      Log.warn('Already connecting or connected');
      return;
    }
    
    this._updateConnectionState(CONNECTION_STATES.CONNECTING);
  }
  
  /**
   * Disconnect from VNC server
   */
  disconnect() {
    if (this._connectionState === CONNECTION_STATES.DISCONNECTED) {
      return;
    }
    
    this._cleanDisconnect = true;
    this._updateConnectionState(CONNECTION_STATES.DISCONNECTING);
  }
  
  /**
   * Send credentials for authentication
   */
  sendCredentials(credentials) {
    this._credentials = { ...this._credentials, ...credentials };
    
    if (this._initState === 'VNCAuthChallenge') {
      // We'll get the challenge and respond automatically
    } else if (this._initState === 'ClientInit') {
      this._handleClientInit();
    }
  }
  
  /**
   * Send key event
   */
  sendKey(keysym, down = true) {
    if (this._connectionState !== CONNECTION_STATES.CONNECTED || this._viewOnly) {
      return;
    }
    
    this._send(RFBMessages.keyEvent(keysym, down));
  }
  
  /**
   * Send pointer event
   */
  sendPointer(x, y, buttonMask) {
    if (this._connectionState !== CONNECTION_STATES.CONNECTED || this._viewOnly) {
      return;
    }
    
    this._send(RFBMessages.pointerEvent(x, y, buttonMask));
  }
  
  /**
   * Send clipboard text
   */
  sendClipboardText(text) {
    if (this._connectionState !== CONNECTION_STATES.CONNECTED || this._viewOnly) {
      return;
    }
    
    this._send(RFBMessages.clientCutText(text));
  }
  
  /**
   * Request framebuffer update
   */
  requestFramebufferUpdate(incremental = false, x = 0, y = 0, width = null, height = null) {
    if (this._connectionState !== CONNECTION_STATES.CONNECTED) {
      return;
    }
    
    width = width || this._fbWidth;
    height = height || this._fbHeight;
    
    this._send(RFBMessages.framebufferUpdateRequest(incremental, x, y, width, height));
  }
  
  /**
   * Send Ctrl+Alt+Del
   */
  sendCtrlAltDel() {
    if (this._connectionState !== CONNECTION_STATES.CONNECTED || this._viewOnly) {
      return;
    }
    
    // Send Control+Alt+Delete key sequence
    this.sendKey(0xFFE3, true); // Control_L
    this.sendKey(0xFFE9, true); // Alt_L
    this.sendKey(0xFFFF, true); // Delete
    this.sendKey(0xFFFF, false); // Delete
    this.sendKey(0xFFE9, false); // Alt_L
    this.sendKey(0xFFE3, false); // Control_L
  }
  
  // ===== PROPERTIES =====
  
  get connectionState() {
    return this._connectionState;
  }
  
  get fbWidth() {
    return this._fbWidth;
  }
  
  get fbHeight() {
    return this._fbHeight;
  }
  
  get fbName() {
    return this._fbName;
  }
  
  get viewOnly() {
    return this._viewOnly;
  }
  
  set viewOnly(value) {
    this._viewOnly = value;
  }
  
  get shared() {
    return this._shared;
  }
  
  set shared(value) {
    this._shared = value;
  }
  
  get qualityLevel() {
    return this._qualityLevel;
  }
  
  set qualityLevel(value) {
    if (value >= 0 && value <= 9) {
      this._qualityLevel = value;
      if (this._connectionState === CONNECTION_STATES.CONNECTED) {
        this._sendEncodings();
      }
    }
  }
  
  get compressionLevel() {
    return this._compressionLevel;
  }
  
  set compressionLevel(value) {
    if (value >= 0 && value <= 9) {
      this._compressionLevel = value;
      if (this._connectionState === CONNECTION_STATES.CONNECTED) {
        this._sendEncodings();
      }
    }
  }
}

// Export RFB class
export default RFB;
