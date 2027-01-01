import {sha256} from '@noble/hashes/sha256';
import {bytesToHex} from '@noble/hashes/utils';

// Synchronous SHA-256 interface used by the shared engine.
export function createHash(algorithm) {
  if (algorithm !== 'sha256') throw Error('Unsupported digest');
  return {update(input) {
    const bytes = sha256(new TextEncoder().encode(input));
    return {digest(format) {
      if (format === 'hex') return bytesToHex(bytes);
      const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
      return {readUInt32LE: offset => view.getUint32(offset, true)};
    }};
  }};
}
