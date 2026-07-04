/**
 * DeathVNC - Skill Integration System
 * 
 * Provides integration with AI assistants and skill systems.
 * 
 * By DeathLegion Team
 */

import { EventTargetMixin } from '../util/eventtarget.js';
import { SKILL_EVENTS, ERROR_CODES } from '../core/constants.js';
import { Log } from '../util/logging.js';

/**
 * Skill Handler class
 * 
 * Base class for handling skill commands and responses.
 */
export class SkillHandler extends EventTargetMixin {
  
  /**
   * Create a new skill handler
   * @param {Object} options - Handler options
   */
  constructor(options = {}) {
    super();
    
    this.options = {
      name: 'BaseSkillHandler',
      description: 'Base skill handler',
      ...options
    };
    
    this._commands = new Map();
    this._context = {};
  }
  
  /**
   * Register a command
   * @param {string} name - Command name
   * @param {Function} handler - Command handler function
   * @param {Object} options - Command options
   */
  registerCommand(name, handler, options = {}) {
    this._commands.set(name, {
      handler,
      options: {
        description: '',
        parameters: [],
        ...options
      }
    });
  }
  
  /**
   * Unregister a command
   * @param {string} name - Command name
   */
  unregisterCommand(name) {
    this._commands.delete(name);
  }
  
  /**
   * Execute a command
   * @param {string} name - Command name
   * @param {Object} data - Command data
   */
  async executeCommand(name, data = {}) {
    const command = this._commands.get(name);
    
    if (!command) {
      throw new Error(`Command not found: ${name}`);
    }
    
    try {
      const result = await command.handler(data, this._context);
      
      this.dispatchEvent(new CustomEvent(SKILL_EVENTS.RESPONSE, {
        detail: {
          command: name,
          success: true,
          result
        }
      }));
      
      return result;
    } catch (error) {
      this.dispatchEvent(new CustomEvent(SKILL_EVENTS.ERROR, {
        detail: {
          command: name,
          success: false,
          error: error.message
        }
      }));
      
      throw error;
    }
  }
  
  /**
   * Set context
   * @param {Object} context - Context object
   */
  setContext(context) {
    this._context = { ...this._context, ...context };
  }
  
  /**
   * Get context
   */
  getContext() {
    return { ...this._context };
  }
  
  /**
   * Get available commands
   */
  getCommands() {
    return Array.from(this._commands.keys());
  }
  
  /**
   * Get command info
   * @param {string} name - Command name
   */
  getCommandInfo(name) {
    const command = this._commands.get(name);
    return command ? command.options : null;
  }
  
  // ===== PROPERTIES =====
  
  get name() {
    return this.options.name;
  }
  
  get description() {
    return this.options.description;
  }
}

/**
 * DeathVNC Skill Handler
 * 
 * Handles DeathVNC-specific skill commands.
 */
export class DeathVNCSkillHandler extends SkillHandler {
  
  /**
   * Create a new DeathVNC skill handler
   * @param {DeathVNC} deathvnc - DeathVNC instance
   */
  constructor(deathvnc) {
    super({
      name: 'DeathVNC',
      description: 'DeathVNC remote desktop control'
    });
    
    this._deathvnc = deathvnc;
    
    // Register commands
    this._registerCommands();
  }
  
  /**
   * Register DeathVNC commands
   */
  _registerCommands() {
    // Connection commands
    this.registerCommand('connect', this._handleConnect.bind(this), {
      description: 'Connect to a VNC server',
      parameters: [
        { name: 'url', type: 'string', required: true, description: 'WebSocket URL' },
        { name: 'password', type: 'string', required: false, description: 'VNC password' },
        { name: 'username', type: 'string', required: false, description: 'Username' }
      ]
    });
    
    this.registerCommand('disconnect', this._handleDisconnect.bind(this), {
      description: 'Disconnect from current VNC server'
    });
    
    // Input commands
    this.registerCommand('send-keys', this._handleSendKeys.bind(this), {
      description: 'Send keyboard input',
      parameters: [
        { name: 'text', type: 'string', required: true, description: 'Text to send' }
      ]
    });
    
    this.registerCommand('send-key', this._handleSendKey.bind(this), {
      description: 'Send a single key',
      parameters: [
        { name: 'key', type: 'string', required: true, description: 'Key to send' },
        { name: 'down', type: 'boolean', required: false, description: 'Key down (true) or up (false)' }
      ]
    });
    
    this.registerCommand('mouse-click', this._handleMouseClick.bind(this), {
      description: 'Send mouse click',
      parameters: [
        { name: 'x', type: 'number', required: true, description: 'X coordinate' },
        { name: 'y', type: 'number', required: true, description: 'Y coordinate' },
        { name: 'button', type: 'string', required: false, description: 'Button (left, right, middle)' }
      ]
    });
    
    this.registerCommand('mouse-move', this._handleMouseMove.bind(this), {
      description: 'Move mouse cursor',
      parameters: [
        { name: 'x', type: 'number', required: true, description: 'X coordinate' },
        { name: 'y', type: 'number', required: true, description: 'Y coordinate' }
      ]
    });
    
    this.registerCommand('ctrl-alt-del', this._handleCtrlAltDel.bind(this), {
      description: 'Send Ctrl+Alt+Del'
    });
    
    // Clipboard commands
    this.registerCommand('copy-text', this._handleCopyText.bind(this), {
      description: 'Copy text to clipboard',
      parameters: [
        { name: 'text', type: 'string', required: true, description: 'Text to copy' }
      ]
    });
    
    this.registerCommand('paste-text', this._handlePasteText.bind(this), {
      description: 'Paste text from clipboard'
    });
    
    // Settings commands
    this.registerCommand('set-quality', this._handleSetQuality.bind(this), {
      description: 'Set quality level',
      parameters: [
        { name: 'level', type: 'number', required: true, description: 'Quality level (0-9)' }
      ]
    });
    
    this.registerCommand('set-compression', this._handleSetCompression.bind(this), {
      description: 'Set compression level',
      parameters: [
        { name: 'level', type: 'number', required: true, description: 'Compression level (0-9)' }
      ]
    });
    
    this.registerCommand('set-view-only', this._handleSetViewOnly.bind(this), {
      description: 'Set view only mode',
      parameters: [
        { name: 'enabled', type: 'boolean', required: true, description: 'Enable view only mode' }
      ]
    });
    
    // Status commands
    this.registerCommand('get-status', this._handleGetStatus.bind(this), {
      description: 'Get connection status'
    });
    
    this.registerCommand('get-info', this._handleGetInfo.bind(this), {
      description: 'Get DeathVNC information'
    });
  }
  
  // Command handlers
  
  async _handleConnect(data) {
    if (!this._deathvnc) {
      throw new Error('DeathVNC instance not available');
    }
    
    const url = data.url;
    const password = data.password || '';
    const username = data.username || '';
    
    await this._deathvnc.connect(url, { password, username });
    
    return { 
      success: true, 
      message: 'Connected successfully' 
    };
  }
  
  async _handleDisconnect() {
    if (!this._deathvnc) {
      throw new Error('DeathVNC instance not available');
    }
    
    await this._deathvnc.disconnect();
    
    return { 
      success: true, 
      message: 'Disconnected successfully' 
    };
  }
  
  async _handleSendKeys(data) {
    if (!this._deathvnc) {
      throw new Error('DeathVNC instance not available');
    }
    
    const text = data.text || '';
    this._deathvnc.sendClipboardText(text);
    
    // Note: Actual key sending would need to be implemented
    // based on the specific keysym mapping
    
    return { 
      success: true, 
      message: 'Text sent to clipboard' 
    };
  }
  
  async _handleSendKey(data) {
    if (!this._deathvnc) {
      throw new Error('DeathVNC instance not available');
    }
    
    const key = data.key;
    const down = data.down !== undefined ? data.down : true;
    
    // Convert key name to keysym
    const keysym = this._keyNameToKeysym(key);
    
    if (keysym) {
      this._deathvnc.getRFB().sendKey(keysym, down);
    }
    
    return { 
      success: true, 
      keysym: keysym 
    };
  }
  
  async _handleMouseClick(data) {
    if (!this._deathvnc) {
      throw new Error('DeathVNC instance not available');
    }
    
    const x = data.x || 0;
    const y = data.y || 0;
    const button = data.button || 'left';
    
    // Convert button name to mask
    const buttonMask = this._buttonNameToMask(button);
    
    // Send mouse down
    this._deathvnc.getRFB().sendPointer(x, y, buttonMask);
    
    // Send mouse up after a short delay
    setTimeout(() => {
      this._deathvnc.getRFB().sendPointer(x, y, 0);
    }, 50);
    
    return { 
      success: true, 
      x, y, button 
    };
  }
  
  async _handleMouseMove(data) {
    if (!this._deathvnc) {
      throw new Error('DeathVNC instance not available');
    }
    
    const x = data.x || 0;
    const y = data.y || 0;
    
    this._deathvnc.getRFB().sendPointer(x, y, 0);
    
    return { 
      success: true, 
      x, y 
    };
  }
  
  async _handleCtrlAltDel() {
    if (!this._deathvnc) {
      throw new Error('DeathVNC instance not available');
    }
    
    this._deathvnc.sendCtrlAltDel();
    
    return { 
      success: true, 
      message: 'Ctrl+Alt+Del sent' 
    };
  }
  
  async _handleCopyText(data) {
    if (!this._deathvnc) {
      throw new Error('DeathVNC instance not available');
    }
    
    const text = data.text || '';
    this._deathvnc.sendClipboardText(text);
    
    return { 
      success: true, 
      message: 'Text copied to clipboard' 
    };
  }
  
  async _handlePasteText() {
    if (!this._deathvnc) {
      throw new Error('DeathVNC instance not available');
    }
    
    // Get clipboard text from DeathVNC
    const text = this._deathvnc.clipboardText;
    
    return { 
      success: true, 
      text 
    };
  }
  
  async _handleSetQuality(data) {
    if (!this._deathvnc) {
      throw new Error('DeathVNC instance not available');
    }
    
    const level = data.level || 6;
    this._deathvnc.setQualityLevel(level);
    
    return { 
      success: true, 
      level 
    };
  }
  
  async _handleSetCompression(data) {
    if (!this._deathvnc) {
      throw new Error('DeathVNC instance not available');
    }
    
    const level = data.level || 2;
    this._deathvnc.setCompressionLevel(level);
    
    return { 
      success: true, 
      level 
    };
  }
  
  async _handleSetViewOnly(data) {
    if (!this._deathvnc) {
      throw new Error('DeathVNC instance not available');
    }
    
    const enabled = data.enabled !== undefined ? data.enabled : true;
    this._deathvnc.setViewOnly(enabled);
    
    return { 
      success: true, 
      enabled 
    };
  }
  
  async _handleGetStatus() {
    if (!this._deathvnc) {
      throw new Error('DeathVNC instance not available');
    }
    
    return {
      connected: this._deathvnc.connected,
      connecting: this._deathvnc.connecting,
      viewOnly: this._deathvnc.viewOnly,
      qualityLevel: this._deathvnc.qualityLevel,
      compressionLevel: this._deathvnc.compressionLevel
    };
  }
  
  async _handleGetInfo() {
    return {
      name: 'DeathVNC',
      version: '1.0.0',
      description: 'Browser-based VNC client by DeathLegion Team',
      commands: this.getCommands()
    };
  }
  
  // Helper methods
  
  _keyNameToKeysym(key) {
    const keyMap = {
      'backspace': 0xFF08,
      'tab': 0xFF09,
      'enter': 0xFF0D,
      'escape': 0xFF1B,
      'space': 0x0020,
      'up': 0xFF52,
      'down': 0xFF54,
      'left': 0xFF51,
      'right': 0xFF53,
      'delete': 0xFFFF,
      'home': 0xFF50,
      'end': 0xFF57,
      'pageup': 0xFF55,
      'pagedown': 0xFF56,
      'control': 0xFFE3,
      'alt': 0xFFE9,
      'shift': 0xFFE1,
      'meta': 0xFFE7
    };
    
    const normalizedKey = key.toLowerCase();
    return keyMap[normalizedKey] || null;
  }
  
  _buttonNameToMask(button) {
    const buttonMap = {
      'left': 1,
      'middle': 2,
      'right': 4,
      'back': 8,
      'forward': 16
    };
    
    const normalizedButton = button.toLowerCase();
    return buttonMap[normalizedButton] || 1; // Default to left
  }
}

/**
 * Skill Manager
 * 
 * Manages multiple skill handlers and provides a unified interface.
 */
export class SkillManager extends EventTargetMixin {
  
  constructor() {
    super();
    
    this._handlers = new Map();
    this._currentHandler = null;
  }
  
  /**
   * Register a skill handler
   * @param {string} name - Handler name
   * @param {SkillHandler} handler - Handler instance
   */
  registerHandler(name, handler) {
    this._handlers.set(name, handler);
    
    // Forward events from handler
    handler.addEventListener(SKILL_EVENTS.RESPONSE, (event) => {
      this.dispatchEvent(new CustomEvent(SKILL_EVENTS.RESPONSE, {
        detail: { handler: name, ...event.detail }
      }));
    });
    
    handler.addEventListener(SKILL_EVENTS.ERROR, (event) => {
      this.dispatchEvent(new CustomEvent(SKILL_EVENTS.ERROR, {
        detail: { handler: name, ...event.detail }
      }));
    });
  }
  
  /**
   * Unregister a skill handler
   * @param {string} name - Handler name
   */
  unregisterHandler(name) {
    this._handlers.delete(name);
    
    if (this._currentHandler === name) {
      this._currentHandler = null;
    }
  }
  
  /**
   * Set current handler
   * @param {string} name - Handler name
   */
  setCurrentHandler(name) {
    if (!this._handlers.has(name)) {
      throw new Error(`Handler not found: ${name}`);
    }
    
    this._currentHandler = name;
  }
  
  /**
   * Get current handler
   */
  getCurrentHandler() {
    if (!this._currentHandler) return null;
    return this._handlers.get(this._currentHandler);
  }
  
  /**
   * Get handler by name
   * @param {string} name - Handler name
   */
  getHandler(name) {
    return this._handlers.get(name);
  }
  
  /**
   * Get all registered handlers
   */
  getHandlers() {
    return Array.from(this._handlers.values());
  }
  
  /**
   * Get handler names
   */
  getHandlerNames() {
    return Array.from(this._handlers.keys());
  }
  
  /**
   * Execute command using current handler
   * @param {string} command - Command name
   * @param {Object} data - Command data
   */
  async executeCommand(command, data = {}) {
    const handler = this.getCurrentHandler();
    if (!handler) {
      throw new Error('No handler selected');
    }
    
    return handler.executeCommand(command, data);
  }
  
  /**
   * Execute command using specific handler
   * @param {string} handlerName - Handler name
   * @param {string} command - Command name
   * @param {Object} data - Command data
   */
  async executeCommandWithHandler(handlerName, command, data = {}) {
    const handler = this.getHandler(handlerName);
    if (!handler) {
      throw new Error(`Handler not found: ${handlerName}`);
    }
    
    return handler.executeCommand(command, data);
  }
}

/**
 * Create a skill manager
 */
export function createSkillManager() {
  return new SkillManager();
}

export default {
  SkillHandler,
  DeathVNCSkillHandler,
  SkillManager,
  createSkillManager
};
