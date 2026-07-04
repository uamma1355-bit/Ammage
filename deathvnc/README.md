# DeathVNC - Browser-based VNC Client

**DeathVNC** is a modern, lightweight, browser-based VNC client that allows you to connect to remote desktops from any modern browser, including phones and tablets. Built by the DeathLegion Team, it provides a smooth remote desktop experience with comprehensive features.

## Features

### Core Features
- ✅ **WebSocket Support**: Works with VNC servers that support WebSockets natively
- ✅ **Proxy Support**: Includes a WebSocket-to-TCP proxy for servers without WebSocket support
- ✅ **Multiple Authentication Types**: Supports VNC password, VeNCrypt, Tight, and more
- ✅ **Multiple Encodings**: Supports Raw, CopyRect, RRE, Hextile, Zlib, Tight, ZRLE, and more
- ✅ **Clipboard Support**: Copy and paste text between local and remote systems
- ✅ **Unicode Support**: Full Unicode support for clipboard operations

### User Experience
- ✅ **Responsive Design**: Works on desktop, tablet, and mobile devices
- ✅ **Scaling & Resizing**: Remote screen can be scaled to fit the browser window
- ✅ **Optional Clipping**: Clip the remote screen to fit the viewport
- ✅ **Local Cursor Rendering**: Smooth local cursor rendering
- ✅ **Mouse Buttons**: Support for all mouse buttons including back and forward
- ✅ **Touch Gestures**: Intuitive touch controls for mobile devices

### Advanced Features
- ✅ **Embeddable Library**: Easy to integrate into other web applications
- ✅ **Cloud Integration**: Plugin system for cloud-based VNC services
- ✅ **AI/Skill Integration**: Integration with AI assistants and skill systems
- ✅ **Quality & Compression Control**: Adjustable quality and compression levels
- ✅ **View-Only Mode**: Option to disable input for presentation mode
- ✅ **Session Management**: Support for shared and exclusive sessions

## Quick Start

### Standalone Usage

1. **Clone the repository**:
   ```bash
   git clone https://github.com/uamma1355-bit/Ammage.git
   cd Ammage/deathvnc
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Run the development server**:
   ```bash
   npm run dev
   ```

4. **Open in browser**:
   Navigate to `https://localhost:3000` in your browser.

5. **Connect to a VNC server**:
   - Enter the WebSocket URL (e.g., `ws://localhost:6080`)
   - Enter password if required
   - Click Connect

### Using the Proxy Server

For VNC servers that don't support WebSockets natively, use the included proxy:

1. **Install dependencies**:
   ```bash
   cd deathvnc/proxy
   npm install
   ```

2. **Run the proxy**:
   ```bash
   node server.js --vnc-host localhost --vnc-port 5900 --port 6080
   ```

3. **Connect via browser**:
   Use `ws://your-proxy-server:6080` as the server address.

### As an Embedded Library

```html
<!DOCTYPE html>
<html>
<head>
    <script type="module">
        import { DeathVNC, createDeathVNC } from './deathvnc/src/index.js';
    </script>
</head>
<body>
    <div id="vnc-container" style="width: 100%; height: 500px;"></div>
    
    <script>
        // Create DeathVNC instance
        const deathvnc = createDeathVNC('#vnc-container', {
            qualityLevel: 6,
            compressionLevel: 2,
            viewOnly: false,
            shared: true
        });
        
        // Connect to VNC server
        deathvnc.connect('ws://localhost:6080', {
            password: 'your-password'
        });
        
        // Handle events
        deathvnc.addEventListener('connect', (event) => {
            console.log('Connected:', event.detail);
        });
        
        deathvnc.addEventListener('disconnect', (event) => {
            console.log('Disconnected');
        });
        
        deathvnc.addEventListener('error', (event) => {
            console.error('Error:', event.detail.message);
        });
    </script>
</body>
</html>
```

## API Reference

### DeathVNC Class

#### Constructor
```javascript
const deathvnc = new DeathVNC(target, options);
// or
const deathvnc = createDeathVNC(target, options);
```

**Parameters:**
- `target`: DOM element or CSS selector string
- `options`: Configuration options
  - `viewOnly`: Boolean - Enable view-only mode (default: false)
  - `shared`: Boolean - Enable shared session (default: true)
  - `qualityLevel`: Number (0-9) - Quality level (default: 6)
  - `compressionLevel`: Number (0-9) - Compression level (default: 2)
  - `resizeSession`: Boolean - Enable session resizing (default: false)
  - `background`: String - Background color (default: '#282828')
  - `logLevel`: Number - Logging level (0-4)
  - `logHandler`: Function - Custom log handler

#### Methods

**Connection Management:**
- `connect(url, credentials)`: Connect to VNC server
- `disconnect()`: Disconnect from VNC server
- `sendCredentials(credentials)`: Send authentication credentials

**Input:**
- `sendClipboardText(text)`: Send text to remote clipboard
- `sendCtrlAltDel()`: Send Ctrl+Alt+Del key combination
- `focus()`: Focus the VNC canvas
- `blur()`: Blur the VNC canvas

**Settings:**
- `setViewOnly(viewOnly)`: Enable/disable view-only mode
- `setQualityLevel(level)`: Set quality level (0-9)
- `setCompressionLevel(level)`: Set compression level (0-9)
- `setShared(shared)`: Enable/disable shared session
- `setResizeSession(resize)`: Enable/disable session resizing

**Cleanup:**
- `destroy()`: Cleanup resources and disconnect

#### Properties

- `connected`: Boolean - Whether currently connected
- `connecting`: Boolean - Whether currently connecting
- `viewOnly`: Boolean - Current view-only mode
- `qualityLevel`: Number - Current quality level
- `compressionLevel`: Number - Current compression level
- `shared`: Boolean - Current shared mode
- `resizeSession`: Boolean - Current resize session mode
- `clipboardText`: String - Current clipboard text from remote

#### Events

- `connect`: Fired when connected to server
- `disconnect`: Fired when disconnected from server
- `error`: Fired when an error occurs
- `framebufferupdate`: Fired when framebuffer is updated
- `clipboard`: Fired when clipboard text is received
- `bell`: Fired when a bell signal is received
- `gesture`: Fired when a touch gesture is detected

### Cloud Integration

```javascript
import { CloudPlugin, CloudPluginManager, createCloudPluginManager } from './src/plugins/cloud.js';

// Create a cloud plugin
class MyCloudPlugin extends CloudPlugin {
    async connect(options) {
        // Implement cloud connection
        return {
            url: 'ws://cloud-server:6080',
            credentials: { token: 'your-token' }
        };
    }
    
    async authenticate(credentials) {
        // Implement authentication
        return { token: 'auth-token' };
    }
    
    async getServers() {
        // Return available servers
        return [{ id: 'server-1', name: 'My Server', host: 'server.example.com' }];
    }
}

// Use with DeathVNC
const deathvnc = createDeathVNC('#vnc-container');
const cloudPlugin = new MyCloudPlugin();

deathvnc.setCloudPlugin(cloudPlugin);

// Connect via cloud
await deathvnc.connectCloud({ serverId: 'server-1' });
```

### Skill Integration

```javascript
import { DeathVNCSkillHandler, SkillManager, createSkillManager } from './src/plugins/skill.js';

// Create DeathVNC instance
const deathvnc = createDeathVNC('#vnc-container');

// Create skill handler
const skillHandler = new DeathVNCSkillHandler(deathvnc);

// Execute commands
skillHandler.executeCommand('connect', {
    url: 'ws://localhost:6080',
    password: 'your-password'
});

skillHandler.executeCommand('send-keys', {
    text: 'Hello, World!'
});

skillHandler.executeCommand('mouse-click', {
    x: 100,
    y: 100,
    button: 'left'
});

// Listen for responses
skillHandler.addEventListener('skill:response', (event) => {
    console.log('Command response:', event.detail);
});
```

## Proxy Server

The proxy server allows browsers to connect to VNC servers that don't support WebSockets natively.

### Usage

```bash
# Basic usage
node deathvnc/proxy/server.js --vnc-host localhost --vnc-port 5900 --port 6080

# With SSL
node deathvnc/proxy/server.js --vnc-host localhost --vnc-port 5900 --port 6080 --ssl --ssl-cert cert.pem --ssl-key key.pem

# With authentication
node deathvnc/proxy/server.js --vnc-host localhost --vnc-port 5900 --port 6080 --auth-token your-secret-token
```

### Command Line Options

- `--port, -p`: WebSocket proxy port (default: 6080)
- `--host, -H`: WebSocket proxy host (default: 0.0.0.0)
- `--vnc-host, -h`: Default VNC server host (default: localhost)
- `--vnc-port, -P`: Default VNC server port (default: 5900)
- `--ssl`: Enable SSL/TLS
- `--ssl-cert`: SSL certificate file
- `--ssl-key`: SSL key file
- `--auth-token, -t`: Authentication token

## Browser Compatibility

DeathVNC works with all modern browsers that support:
- WebSockets
- HTML5 Canvas
- ES6 Modules
- ResizeObserver API

**Supported Browsers:**
- Chrome 60+
- Firefox 55+
- Safari 11+
- Edge 79+
- Mobile browsers (iOS Safari, Chrome for Android)

## Security

### Authentication
DeathVNC supports multiple authentication methods:
- No authentication
- VNC password authentication
- VeNCrypt (TLS-based authentication)
- Tight authentication
- UltraVNC MS-Logon II

### Encryption
- WebSocket connections can be secured with SSL/TLS
- The proxy server supports SSL/TLS encryption
- VNC protocol encryption is handled by the server

### Best Practices
1. Always use SSL/TLS for WebSocket connections
2. Use strong passwords for VNC authentication
3. Consider using VeNCrypt for enhanced security
4. Run the proxy server behind a firewall
5. Use authentication tokens for the proxy

## Project Structure

```
deathvnc/
├── src/
│   ├── index.js              # Main entry point
│   ├── deathvnc.js           # Main DeathVNC class
│   ├── core/
│   │   ├── constants.js      # Protocol constants
│   │   ├── messages.js       # RFB message handlers
│   │   └── rfb.js            # RFB protocol implementation
│   ├── decoders/
│   │   ├── raw.js            # Raw encoding decoder
│   │   ├── copyrect.js       # CopyRect encoding decoder
│   │   └── ...
│   ├── input/
│   │   └── keyboard.js       # Keyboard input handler
│   ├── plugins/
│   │   ├── cloud.js          # Cloud integration
│   │   └── skill.js          # Skill/AI integration
│   └── util/
│       ├── eventtarget.js    # Event target mixin
│       ├── int.js            # Integer utilities
│       ├── logging.js        # Logging utilities
│       └── strings.js        # String utilities
├── proxy/
│   └── server.js            # WebSocket proxy server
├── examples/
│   └── standalone/
│       └── index.html        # Standalone example
├── package.json
├── rollup.config.js
├── vite.config.js
└── README.md
```

## Building

### Development Build
```bash
npm run dev
```

### Production Build
```bash
npm run build
npm run build:prod
```

### Running Tests
```bash
npm test
```

### Linting
```bash
npm run lint
```

## Contributing

Contributions are welcome! Please follow these guidelines:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/your-feature`)
3. Commit your changes (`git commit -am 'Add some feature'`)
4. Push to the branch (`git push origin feature/your-feature`)
5. Open a Pull Request

## License

MIT License - see [LICENSE](LICENSE) for details.

## Credits

- **DeathLegion Team**: Project development
- **noVNC Project**: Inspiration and protocol reference
- **TightVNC, RealVNC, UltraVNC**: VNC protocol implementations

## Support

For support, issues, or feature requests:
- Open an issue on [GitHub](https://github.com/uamma1355-bit/Ammage/issues)
- Join our community discussions

---

**DeathVNC** - Remote desktop access from anywhere, by DeathLegion Team.
