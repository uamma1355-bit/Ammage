/**
 * DeathVNC - Browser-based VNC Client
 * CopyRect encoding decoder
 * 
 * By DeathLegion Team
 */

import { ENCODINGS } from '../core/constants.js';
import { Log } from '../util/logging.js';

/**
 * CopyRect encoding decoder
 * 
 * The CopyRect encoding copies a rectangle from one part of the framebuffer
 * to another. This is very efficient for moving windows or other large blocks
 * of pixels that haven't changed.
 */
export class CopyRectDecoder {
  
  constructor() {
    this.encoding = ENCODINGS.COPY_RECT;
    this.name = 'copyrect';
  }
  
  /**
   * Decode CopyRect rectangle data
   * @param {Object} rect - Rectangle header
   * @param {ArrayBuffer} data - CopyRect data
   * @param {ImageData} imageData - ImageData to write to
   */
  decode(rect, data, pixelFormat, imageData) {
    const view = new DataView(data);
    
    // Read source position
    const srcX = view.getUint16(0, false);
    const srcY = view.getUint16(2, false);
    
    Log.debug(`CopyRect: ${rect.x},${rect.y} ${rect.width}x${rect.height} from ${srcX},${srcY}`);
    
    // Copy pixels from source to destination
    for (let y = 0; y < rect.height; y++) {
      for (let x = 0; x < rect.width; x++) {
        const srcOffset = ((srcY + y) * imageData.width + (srcX + x)) * 4;
        const dstOffset = ((rect.y + y) * imageData.width + (rect.x + x)) * 4;
        
        // Copy RGBA
        imageData.data[dstOffset] = imageData.data[srcOffset];
        imageData.data[dstOffset + 1] = imageData.data[srcOffset + 1];
        imageData.data[dstOffset + 2] = imageData.data[srcOffset + 2];
        imageData.data[dstOffset + 3] = imageData.data[srcOffset + 3];
      }
    }
  }
}

export default CopyRectDecoder;
