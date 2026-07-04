/**
 * DeathVNC - WebSocket Proxy Server
 * 
 * A simple WebSocket to TCP proxy for VNC connections.
 * This allows browsers to connect to VNC servers that don't natively support WebSockets.
 * 
 * By DeathLegion Team
 */

const WebSocket = require('ws');
const net = require('net');
const url = require('url');
const crypto = require('crypto');

/**
 * WebSocket Proxy Server
 * 
 * Creates a WebSocket server that proxies connections to VNC servers.
 */
class WebSocketProxy {
  
  /**
   * Create a new WebSocket proxy
   * @param {Object} options - Proxy options
   */
  constructor(options = {}) {
    this.options = {
      port: 6080,
      host: '0.0.0.0',
      vncPort: 5900,
      vncHost: 'localhost',
      ssl: false,
      sslCert: null,
      sslKey: null,
      authToken: null,
      maxConnections: 100,
      ...options
    };
    
    this.server = null;
    this.connections = new Map();
    this.connectionCount = 0;
  }
  
  /**
   * Start the proxy server
   */
  start() {
    return new Promise((resolve, reject) => {
      try {
        // Create WebSocket server
        const WebSocketServer = this.options.ssl ? WebSocket.Server : WebSocket.Server;
        
        const serverOptions = {
          port: this.options.port,
          host: this.options.host
        };
        
        if (this.options.ssl) {
          serverOptions.cert = this.options.sslCert;
          serverOptions.key = this.options.sslKey;
        }
        
        this.server = new WebSocketServer(serverOptions);
        
        this.server.on('listening', () => {
          console.log(`WebSocket proxy listening on ${this.options.host}:${this.options.port}`);
          resolve();
        });
        
        this.server.on('error', (error) => {
          console.error('WebSocket server error:', error);
          reject(error);
        });
        
        this.server.on('connection', (ws, req) => {
          this._handleWebSocketConnection(ws, req);
        });
        
      } catch (error) {
        reject(error);
      }
    });
  }
  
  /**
   * Stop the proxy server
   */
  stop() {
    return new Promise((resolve) => {
      if (this.server) {
        this.server.close(() => {
          console.log('WebSocket proxy stopped');
          resolve();
        });
      } else {
        resolve();
      }
    });
  }
  
  /**
   * Handle WebSocket connection
   */
  _handleWebSocketConnection(ws, req) {
    const connectionId = this._generateConnectionId();
    
    console.log(`New WebSocket connection: ${connectionId}`);
    
    // Check authentication
    if (this.options.authToken) {
      const token = this._extractAuthToken(req);
      if (token !== this.options.authToken) {
        ws.close(1008, 'Authentication failed');
        return;
      }
    }
    
    // Parse target from query parameters
    const target = this._parseTarget(req);
    
    // Connect to VNC server
    const vncSocket = net.createConnection({
      host: target.host || this.options.vncHost,
      port: target.port || this.options.vncPort
    }, () => {
      console.log(`Connected to VNC server: ${target.host}:${target.port}`);
      
      // Store connection
      this.connections.set(connectionId, {
        ws,
        vncSocket,
        createdAt: Date.now()
      });
      
      this.connectionCount++;
      
      // Setup message forwarding
      ws.on('message', (data) => {
        this._forwardToVNC(vncSocket, data);
      });
      
      ws.on('close', () => {
        this._cleanupConnection(connectionId);
        vncSocket.end();
      });
      
      ws.on('error', (error) => {
        console.error(`WebSocket error: ${error.message}`);
        this._cleanupConnection(connectionId);
        vncSocket.end();
      });
      
      vncSocket.on('data', (data) => {
        this._forwardToWebSocket(ws, data);
      });
      
      vncSocket.on('end', () => {
        this._cleanupConnection(connectionId);
        ws.close();
      });
      
      vncSocket.on('error', (error) => {
        console.error(`VNC socket error: ${error.message}`);
        this._cleanupConnection(connectionId);
        ws.close(1011, 'VNC server error');
      });
    });
    
    vncSocket.on('error', (error) => {
      console.error(`Failed to connect to VNC server: ${error.message}`);
      ws.close(1011, `VNC connection failed: ${error.message}`);
    });
  }
  
  /**
   * Forward data to VNC server
   */
  _forwardToVNC(vncSocket, data) {
    try {
      vncSocket.write(data);
    } catch (error) {
      console.error(`Failed to forward to VNC: ${error.message}`);
    }
  }
  
  /**
   * Forward data to WebSocket
   */
  _forwardToWebSocket(ws, data) {
    try {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(data);
      }
    } catch (error) {
      console.error(`Failed to forward to WebSocket: ${error.message}`);
    }
  }
  
  /**
   * Cleanup connection
   */
  _cleanupConnection(connectionId) {
    const connection = this.connections.get(connectionId);
    if (connection) {
      // Close WebSocket if still open
      if (connection.ws && connection.ws.readyState === WebSocket.OPEN) {
        connection.ws.close();
      }
      
      // Destroy VNC socket if still open
      if (connection.vncSocket) {
        connection.vncSocket.destroy();
      }
      
      this.connections.delete(connectionId);
      this.connectionCount--;
      
      console.log(`Connection closed: ${connectionId}`);
    }
  }
  
  /**
   * Generate connection ID
   */
  _generateConnectionId() {
    return crypto.randomBytes(8).toString('hex');
  }
  
  /**
   * Extract authentication token from request
   */
  _extractAuthToken(req) {
    const query = url.parse(req.url, true).query;
    return query.token || query.auth || null;
  }
  
  /**
   * Parse target from request
   */
  _parseTarget(req) {
    const query = url.parse(req.url, true).query;
    const path = req.url.split('?')[0].split('/').filter(Boolean);
    
    // Try to extract host and port from path or query
    let host = query.host || query.server || this.options.vncHost;
    let port = parseInt(query.port) || this.options.vncPort;
    
    // If path has host:port format
    if (path.length > 0) {
      const parts = path[0].split(':');
      if (parts.length === 2) {
        host = parts[0];
        port = parseInt(parts[1]);
      } else if (parts.length === 1) {
        host = parts[0];
      }
    }
    
    return { host, port };
  }
  
  /**
   * Get connection count
   */
  getConnectionCount() {
    return this.connectionCount;
  }
  
  /**
   * Get all active connections
   */
  getConnections() {
    return Array.from(this.connections.values());
  }
}

/**
 * Create and start a WebSocket proxy
 * @param {Object} options - Proxy options
 */
function createProxy(options = {}) {
  const proxy = new WebSocketProxy(options);
  return proxy.start().then(() => proxy);
}

/**
 * Command line interface
 */
function main() {
  const yargs = require('yargs/yargs');
  const { hideBin } = require('yargs/helpers');
  
  const argv = yargs(hideBin(process.argv))
    .option('port', {
      alias: 'p',
      description: 'WebSocket proxy port',
      type: 'number',
      default: 6080
    })
    .option('host', {
      alias: 'H',
      description: 'WebSocket proxy host',
      type: 'string',
      default: '0.0.0.0'
    })
    .option('vnc-host', {
      alias: 'h',
      description: 'Default VNC server host',
      type: 'string',
      default: 'localhost'
    })
    .option('vnc-port', {
      alias: 'P',
      description: 'Default VNC server port',
      type: 'number',
      default: 5900
    })
    .option('ssl', {
      description: 'Enable SSL/TLS',
      type: 'boolean',
      default: false
    })
    .option('ssl-cert', {
      description: 'SSL certificate file',
      type: 'string'
    })
    .option('ssl-key', {
      description: 'SSL key file',
      type: 'string'
    })
    .option('auth-token', {
      alias: 't',
      description: 'Authentication token',
      type: 'string'
    })
    .help()
    .argv;
  
  // Load SSL files if needed
  let sslCert = null;
  let sslKey = null;
  
  if (argv.ssl) {
    try {
      const fs = require('fs');
      sslCert = fs.readFileSync(argv.sslCert);
      sslKey = fs.readFileSync(argv.sslKey);
    } catch (error) {
      console.error('Failed to load SSL files:', error.message);
      process.exit(1);
    }
  }
  
  // Create and start proxy
  const proxy = new WebSocketProxy({
    port: argv.port,
    host: argv.host,
    vncHost: argv.vncHost,
    vncPort: argv.vncPort,
    ssl: argv.ssl,
    sslCert,
    sslKey,
    authToken: argv.authToken
  });
  
  proxy.start().then(() => {
    console.log('DeathVNC WebSocket Proxy');
    console.log(`Listening on ${argv.host}:${argv.port}`);
    console.log(`Default VNC target: ${argv.vncHost}:${argv.vncPort}`);
    
    if (argv.ssl) {
      console.log('SSL/TLS enabled');
    }
    
    if (argv.authToken) {
      console.log('Authentication required');
    }
  }).catch((error) => {
    console.error('Failed to start proxy:', error);
    process.exit(1);
  });
}

// Export for use as a module
module.exports = {
  WebSocketProxy,
  createProxy
};

// Run as command line if main module
if (require.main === module) {
  main();
}
