/**
 * DeathVNC - Browser-based VNC Client
 * EventTarget polyfill and mixin
 * 
 * By DeathLegion Team
 */

/**
 * EventTarget mixin for classes that want to dispatch events
 */
export const EventTargetMixin = (Base) => class extends Base {
  constructor(...args) {
    super(...args);
    this._eventListeners = new Map();
  }

  /**
   * Add event listener
   */
  addEventListener(type, listener, options) {
    if (!this._eventListeners.has(type)) {
      this._eventListeners.set(type, new Set());
    }
    
    const listeners = this._eventListeners.get(type);
    listeners.add(listener);
    
    // Handle once option
    if (options && options.once) {
      const onceWrapper = (event) => {
        listener(event);
        this.removeEventListener(type, onceWrapper);
      };
      listeners.delete(listener);
      listeners.add(onceWrapper);
    }
  }

  /**
   * Remove event listener
   */
  removeEventListener(type, listener) {
    if (this._eventListeners.has(type)) {
      const listeners = this._eventListeners.get(type);
      listeners.delete(listener);
    }
  }

  /**
   * Dispatch event
   */
  dispatchEvent(event) {
    const type = event.type;
    if (this._eventListeners.has(type)) {
      const listeners = this._eventListeners.get(type);
      for (const listener of listeners) {
        try {
          listener(event);
        } catch (error) {
          console.error(`Error in event listener for ${type}:`, error);
        }
      }
    }
  }

  /**
   * Get all event listeners for a type
   */
  getEventListeners(type) {
    return this._eventListeners.get(type) || new Set();
  }

  /**
   * Clear all event listeners
   */
  clearEventListeners() {
    this._eventListeners.clear();
  }
};

/**
 * Simple Event class
 */
export class CustomEvent {
  constructor(type, options = {}) {
    this.type = type;
    this.bubbles = options.bubbles || false;
    this.cancelable = options.cancelable || false;
    this.detail = options.detail || null;
    this.timeStamp = Date.now();
  }
}

/**
 * EventTarget class that can be used directly
 */
export class EventTarget {
  constructor() {
    this._eventListeners = new Map();
  }

  addEventListener(type, listener, options) {
    if (!this._eventListeners.has(type)) {
      this._eventListeners.set(type, new Set());
    }
    
    const listeners = this._eventListeners.get(type);
    listeners.add(listener);
    
    if (options && options.once) {
      const onceWrapper = (event) => {
        listener(event);
        this.removeEventListener(type, onceWrapper);
      };
      listeners.delete(listener);
      listeners.add(onceWrapper);
    }
  }

  removeEventListener(type, listener) {
    if (this._eventListeners.has(type)) {
      const listeners = this._eventListeners.get(type);
      listeners.delete(listener);
    }
  }

  dispatchEvent(event) {
    const type = event.type;
    if (this._eventListeners.has(type)) {
      const listeners = this._eventListeners.get(type);
      for (const listener of listeners) {
        try {
          listener(event);
        } catch (error) {
          console.error(`Error in event listener for ${type}:`, error);
        }
      }
    }
  }
}

export default EventTargetMixin;
