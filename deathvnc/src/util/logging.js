/**
 * DeathVNC - Browser-based VNC Client
 * Logging utilities
 * 
 * By DeathLegion Team
 */

/**
 * Log levels
 */
export const LOG_LEVELS = {
  DEBUG: 0,
  INFO: 1,
  WARN: 2,
  ERROR: 3,
  NONE: 4
};

/**
 * Logger class
 */
export class Logger {
  constructor(name = 'DeathVNC', level = LOG_LEVELS.INFO) {
    this.name = name;
    this.level = level;
    this._handlers = [];
  }

  /**
   * Add a log handler
   */
  addHandler(handler) {
    this._handlers.push(handler);
  }

  /**
   * Remove a log handler
   */
  removeHandler(handler) {
    const index = this._handlers.indexOf(handler);
    if (index !== -1) {
      this._handlers.splice(index, 1);
    }
  }

  /**
   * Log a debug message
   */
  debug(message, ...args) {
    if (this.level <= LOG_LEVELS.DEBUG) {
      this._log('DEBUG', message, ...args);
    }
  }

  /**
   * Log an info message
   */
  info(message, ...args) {
    if (this.level <= LOG_LEVELS.INFO) {
      this._log('INFO', message, ...args);
    }
  }

  /**
   * Log a warning message
   */
  warn(message, ...args) {
    if (this.level <= LOG_LEVELS.WARN) {
      this._log('WARN', message, ...args);
    }
  }

  /**
   * Log an error message
   */
  error(message, ...args) {
    if (this.level <= LOG_LEVELS.ERROR) {
      this._log('ERROR', message, ...args);
    }
  }

  /**
   * Internal log method
   */
  _log(level, message, ...args) {
    const timestamp = new Date().toISOString();
    const formattedMessage = `[${timestamp}] [${this.name}] [${level}] ${message}`;
    
    // Call handlers
    for (const handler of this._handlers) {
      try {
        handler(level, formattedMessage, ...args);
      } catch (error) {
        console.error('Error in log handler:', error);
      }
    }

    // Default console output
    switch (level) {
      case 'DEBUG':
        console.debug(formattedMessage, ...args);
        break;
      case 'INFO':
        console.info(formattedMessage, ...args);
        break;
      case 'WARN':
        console.warn(formattedMessage, ...args);
        break;
      case 'ERROR':
        console.error(formattedMessage, ...args);
        break;
    }
  }
}

/**
 * Global logger instance
 */
export const Log = new Logger('DeathVNC');

/**
 * Set global log level
 */
export function setLogLevel(level) {
  Log.level = level;
}

/**
 * Add global log handler
 */
export function addLogHandler(handler) {
  Log.addHandler(handler);
}

/**
 * Remove global log handler
 */
export function removeLogHandler(handler) {
  Log.removeHandler(handler);
}

/**
 * Create a named logger
 */
export function createLogger(name, level) {
  return new Logger(name, level);
}

export default Log;
