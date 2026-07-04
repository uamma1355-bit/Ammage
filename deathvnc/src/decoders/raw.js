/**
 * DeathVNC - Browser-based VNC Client
 * Raw encoding decoder
 * 
 * By DeathLegion Team
 */

import { ENCODINGS } from '../core/constants.js';
import { Log } from '../util/logging.js';

/**
 * Raw encoding decoder
 * 
 * The raw encoding sends pixel data directly without compression.
 * This is the simplest encoding but also the least efficient.
 */
export class RawDecoder {
  
  constructor() {
    this.encoding = ENCODINGS.RAW;
    this.name = 'raw';
  }
  
  /**
   * Decode raw rectangle data
   * @param {Object} rect - Rectangle header
   * @param {ArrayBuffer} data - Raw pixel data
   * @param {Object} pixelFormat - Pixel format
   * @param {ImageData} imageData - ImageData to write to
   */
  decode(rect, data, pixelFormat, imageData) {
    const view = new DataView(data);
    const bytesPerPixel = pixelFormat.bitsPerPixel / 8;
    
    // Calculate offsets
    const startX = rect.x;
    const startY = rect.y;
    const width = rect.width;
    const height = rect.height;
    
    // Validate dimensions
    if (startX + width > imageData.width || startY + height > imageData.height) {
      Log.warn(`Raw rectangle out of bounds: ${startX},${startY} ${width}x${height}`);
      return;
    }
    
    // Convert pixel data based on pixel format
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const srcOffset = (y * width + x) * bytesPerPixel;
        const dstOffset = ((startY + y) * imageData.width + (startX + x)) * 4;
        
        // Read pixel based on format
        const pixel = this._readPixel(view, srcOffset, pixelFormat);
        
        // Write RGBA to image data
        imageData.data[dstOffset] = pixel.r;
        imageData.data[dstOffset + 1] = pixel.g;
        imageData.data[dstOffset + 2] = pixel.b;
        imageData.data[dstOffset + 3] = 255; // Alpha
      }
    }
  }
  
  /**
   * Read a pixel from raw data
   */
  _readPixel(view, offset, pixelFormat) {
    if (pixelFormat.bitsPerPixel === 32) {
      // 32-bit pixel
      const value = view.getUint32(offset, pixelFormat.bigEndian);
      return this._unpack32BitPixel(value, pixelFormat);
    } else if (pixelFormat.bitsPerPixel === 16) {
      // 16-bit pixel
      const value = view.getUint16(offset, pixelFormat.bigEndian);
      return this._unpack16BitPixel(value, pixelFormat);
    } else if (pixelFormat.bitsPerPixel === 8) {
      // 8-bit pixel (color map index)
      const value = view.getUint8(offset);
      return { r: value, g: value, b: value, a: 255 };
    }
    
    // Default to black
    return { r: 0, g: 0, b: 0, a: 255 };
  }
  
  /**
   * Unpack 32-bit pixel
   */
  _unpack32BitPixel(value, pixelFormat) {
    let r, g, b, a = 255;
    
    if (pixelFormat.trueColor) {
      // True color format
      r = (value >> pixelFormat.redShift) & pixelFormat.redMax;
      g = (value >> pixelFormat.greenShift) & pixelFormat.greenMax;
      b = (value >> pixelFormat.blueShift) & pixelFormat.blueMax;
      
      // Scale to 8-bit
      r = Math.round(r * 255 / pixelFormat.redMax);
      g = Math.round(g * 255 / pixelFormat.greenMax);
      b = Math.round(b * 255 / pixelFormat.blueMax);
    } else {
      // Non-true color (shouldn't happen with raw encoding)
      r = g = b = (value >> 16) & 0xFF;
    }
    
    return { r, g, b, a };
  }
  
  /**
   * Unpack 16-bit pixel
   */
  _unpack16BitPixel(value, pixelFormat) {
    let r, g, b, a = 255;
    
    if (pixelFormat.trueColor) {
      // True color format
      r = (value >> pixelFormat.redShift) & pixelFormat.redMax;
      g = (value >> pixelFormat.greenShift) & pixelFormat.greenMax;
      b = (value >> pixelFormat.blueShift) & pixelFormat.blueMax;
      
      // Scale to 8-bit
      r = Math.round(r * 255 / pixelFormat.redMax);
      g = Math.round(g * 255 / pixelFormat.greenMax);
      b = Math.round(b * 255 / pixelFormat.blueMax);
    } else {
      // Non-true color
      r = g = b = value & 0xFF;
    }
    
    return { r, g, b, a };
  }
}

export default RawDecoder;
