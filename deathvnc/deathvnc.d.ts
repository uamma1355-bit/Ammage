/**
 * DeathVNC - TypeScript Definitions
 * 
 * By DeathLegion Team
 */

// Core types
declare interface DeathVNCOptions {
  viewOnly?: boolean;
  shared?: boolean;
  qualityLevel?: number;
  compressionLevel?: number;
  resizeSession?: boolean;
  background?: string;
  logLevel?: number;
  logHandler?: (level: string, message: string, ...args: any[]) => void;
  wsProtocols?: string[];
}

declare interface DeathVNCCredentials {
  password?: string;
  username?: string;
  token?: string;
}

declare interface ConnectionEventDetail {
  width: number;
  height: number;
  name: string;
}

declare interface DisconnectEventDetail {
  clean: boolean;
}

declare interface ErrorEventDetail {
  message: string;
  code: number;
}

declare interface FramebufferUpdateEventDetail {
  rectangles: number;
}

declare interface ClipboardEventDetail {
  text: string;
}

declare interface GestureEventDetail {
  type: string;
  data: any;
}

// Main DeathVNC class
declare class DeathVNC {
  constructor(target: HTMLElement | string, options?: DeathVNCOptions);
  
  // Connection methods
  connect(url: string, credentials?: DeathVNCCredentials): Promise<void>;
  disconnect(): Promise<void>;
  sendCredentials(credentials: DeathVNCCredentials): void;
  
  // Input methods
  sendClipboardText(text: string): void;
  sendCtrlAltDel(): void;
  focus(): void;
  blur(): void;
  
  // Settings methods
  setViewOnly(viewOnly: boolean): void;
  setQualityLevel(level: number): void;
  setCompressionLevel(level: number): void;
  setShared(shared: boolean): void;
  setResizeSession(resize: boolean): void;
  
  // Utility methods
  getCanvas(): HTMLCanvasElement | null;
  getContainer(): HTMLElement | null;
  getRFB(): any | null;
  destroy(): void;
  
  // Cloud integration
  setCloudPlugin(plugin: CloudPlugin): void;
  connectCloud(options?: any): Promise<any>;
  disconnectCloud(): Promise<void>;
  
  // Skill integration
  setSkillHandler(handler: Function): void;
  sendSkillCommand(command: string, data?: any): void;
  handleSkillResponse(response: any): void;
  
  // Properties
  readonly connected: boolean;
  readonly connecting: boolean;
  readonly cloudConnected: boolean;
  readonly viewOnly: boolean;
  readonly qualityLevel: number;
  readonly compressionLevel: number;
  readonly shared: boolean;
  readonly resizeSession: boolean;
  readonly clipboardText: string;
  
  // Event listeners
  addEventListener(type: string, listener: (event: CustomEvent) => void, options?: any): void;
  removeEventListener(type: string, listener: (event: CustomEvent) => void): void;
  dispatchEvent(event: CustomEvent): void;
}

// Cloud Plugin types
declare interface CloudPluginOptions {
  name?: string;
  apiUrl?: string;
  authUrl?: string;
}

declare interface CloudConnectOptions {
  serverId?: string;
  host?: string;
  port?: number;
}

declare interface CloudConnectionResult {
  url: string;
  credentials?: DeathVNCCredentials;
}

declare class CloudPlugin {
  constructor(options?: CloudPluginOptions);
  
  connect(options?: CloudConnectOptions): Promise<CloudConnectionResult>;
  disconnect(): Promise<void>;
  authenticate(credentials: DeathVNCCredentials): Promise<any>;
  getServers(): Promise<any[]>;
  getConnectionUrl(serverId: string): Promise<CloudConnectionResult>;
  startSession(serverId: string): Promise<any>;
  endSession(sessionId: string): Promise<void>;
  
  readonly connected: boolean;
  readonly authenticated: boolean;
  readonly session: any;
  readonly token: string | null;
  readonly name: string;
  
  addEventListener(type: string, listener: (event: CustomEvent) => void, options?: any): void;
  removeEventListener(type: string, listener: (event: CustomEvent) => void): void;
  dispatchEvent(event: CustomEvent): void;
}

declare class CloudPluginManager {
  constructor();
  
  registerPlugin(name: string, plugin: CloudPlugin): void;
  unregisterPlugin(name: string): void;
  setCurrentPlugin(name: string): void;
  getCurrentPlugin(): CloudPlugin | null;
  getPlugin(name: string): CloudPlugin | undefined;
  getPlugins(): CloudPlugin[];
  getPluginNames(): string[];
  
  connect(options?: CloudConnectOptions): Promise<CloudConnectionResult>;
  disconnect(): Promise<void>;
  authenticate(credentials: DeathVNCCredentials): Promise<any>;
  getServers(): Promise<any[]>;
  getConnectionUrl(serverId: string): Promise<CloudConnectionResult>;
  
  addEventListener(type: string, listener: (event: CustomEvent) => void, options?: any): void;
  removeEventListener(type: string, listener: (event: CustomEvent) => void): void;
  dispatchEvent(event: CustomEvent): void;
}

// Skill Handler types
declare interface SkillHandlerOptions {
  name?: string;
  description?: string;
}

declare interface SkillCommandOptions {
  description?: string;
  parameters?: SkillCommandParameter[];
}

declare interface SkillCommandParameter {
  name: string;
  type: string;
  required?: boolean;
  description?: string;
}

declare class SkillHandler {
  constructor(options?: SkillHandlerOptions);
  
  registerCommand(name: string, handler: Function, options?: SkillCommandOptions): void;
  unregisterCommand(name: string): void;
  executeCommand(name: string, data?: any): Promise<any>;
  setContext(context: any): void;
  getContext(): any;
  getCommands(): string[];
  getCommandInfo(name: string): SkillCommandOptions | null;
  
  readonly name: string;
  readonly description: string;
  
  addEventListener(type: string, listener: (event: CustomEvent) => void, options?: any): void;
  removeEventListener(type: string, listener: (event: CustomEvent) => void): void;
  dispatchEvent(event: CustomEvent): void;
}

declare class DeathVNCSkillHandler extends SkillHandler {
  constructor(deathvnc: DeathVNC);
}

declare class SkillManager {
  constructor();
  
  registerHandler(name: string, handler: SkillHandler): void;
  unregisterHandler(name: string): void;
  setCurrentHandler(name: string): void;
  getCurrentHandler(): SkillHandler | null;
  getHandler(name: string): SkillHandler | undefined;
  getHandlers(): SkillHandler[];
  getHandlerNames(): string[];
  
  executeCommand(command: string, data?: any): Promise<any>;
  executeCommandWithHandler(handlerName: string, command: string, data?: any): Promise<any>;
  
  addEventListener(type: string, listener: (event: CustomEvent) => void, options?: any): void;
  removeEventListener(type: string, listener: (event: CustomEvent) => void): void;
  dispatchEvent(event: CustomEvent): void;
}

// Factory functions
declare function createDeathVNC(target: HTMLElement | string, options?: DeathVNCOptions): DeathVNC;
declare function createCloudPluginManager(): CloudPluginManager;
declare function createSkillManager(): SkillManager;

// Export everything
export {
  DeathVNC,
  DeathVNCOptions,
  DeathVNCCredentials,
  ConnectionEventDetail,
  DisconnectEventDetail,
  ErrorEventDetail,
  FramebufferUpdateEventDetail,
  ClipboardEventDetail,
  GestureEventDetail,
  CloudPlugin,
  CloudPluginOptions,
  CloudConnectOptions,
  CloudConnectionResult,
  CloudPluginManager,
  SkillHandler,
  SkillHandlerOptions,
  SkillCommandOptions,
  SkillCommandParameter,
  DeathVNCSkillHandler,
  SkillManager,
  createDeathVNC,
  createCloudPluginManager,
  createSkillManager
};
