import { describe, it, expect } from 'vitest';
import {
  isValidImageFile,
  calculateResizedDimensions,
  calculateSavings,
  formatCompressedFilename,
} from '../image-compressor.js';

describe('Image Compressor & Converter Helpers', () => {
  it('validates supported raster image files', () => {
    expect(isValidImageFile({ type: 'image/png' })).toBe(true);
    expect(isValidImageFile({ type: 'image/jpeg' })).toBe(true);
    expect(isValidImageFile({ type: 'image/webp' })).toBe(true);
    expect(isValidImageFile({ type: 'image/svg+xml' })).toBe(false);
    expect(isValidImageFile({ type: 'application/pdf' })).toBe(false);
    expect(isValidImageFile(null)).toBe(false);
  });

  it('calculates aspect-ratio-preserving resized dimensions', () => {
    expect(calculateResizedDimensions(4000, 2000, 1920)).toEqual({
      width: 1920,
      height: 960,
    });
    expect(calculateResizedDimensions(800, 600, 1280)).toEqual({
      width: 800,
      height: 600,
    });
    expect(calculateResizedDimensions(1600, 900, 0)).toEqual({
      width: 1600,
      height: 900,
    });
  });

  it('calculates percentage savings accurately', () => {
    expect(calculateSavings(1000, 250)).toBe(75);
    expect(calculateSavings(1000, 1200)).toBe(-20);
    expect(calculateSavings(0, 100)).toBe(0);
  });

  it('formats compressed output filenames for WebP, JPEG, and PNG', () => {
    expect(formatCompressedFilename('photo.jpg', 'image/webp')).toBe(
      'photo-compressed.webp'
    );
    expect(formatCompressedFilename('screenshot.png', 'image/jpeg')).toBe(
      'screenshot-compressed.jpg'
    );
    expect(formatCompressedFilename('banner', 'image/png')).toBe(
      'banner-compressed.png'
    );
  });
});
