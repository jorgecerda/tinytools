import { describe, it, expect } from 'vitest';
import {
  escapeWifiField,
  buildWifiPayload,
  formatQrFilename,
} from '../qr-generator.js';

describe('QR Code Generator Helpers', () => {
  it('escapes special ZXing Wi-Fi characters', () => {
    expect(escapeWifiField('My;Net:work,Name\\"1')).toBe(
      'My\\;Net\\:work\\,Name\\\\\\"1'
    );
  });

  it('builds valid Wi-Fi payloads for WPA, WEP, open, and hidden networks', () => {
    expect(
      buildWifiPayload({ ssid: 'HomeWiFi', password: 'secret', security: 'WPA' })
    ).toBe('WIFI:T:WPA;S:HomeWiFi;P:secret;;');

    expect(
      buildWifiPayload({
        ssid: 'GuestNet',
        password: 'ignored',
        security: 'nopass',
      })
    ).toBe('WIFI:T:nopass;S:GuestNet;;');

    expect(
      buildWifiPayload({
        ssid: 'Office;5G',
        password: 'a:b',
        security: 'WPA',
        hidden: true,
      })
    ).toBe('WIFI:T:WPA;S:Office\\;5G;P:a\\:b;H:true;;');

    expect(buildWifiPayload({ ssid: '   ', password: '123' })).toBe('');
  });

  it('formats clean download filenames for PNG and SVG exports', () => {
    expect(formatQrFilename('text', 'https://tt.crda.dev', 'png')).toBe(
      'qr-tt-crda-dev.png'
    );
    expect(formatQrFilename('wifi', 'My Home WiFi', 'svg')).toBe(
      'qr-my-home-wifi.svg'
    );
    expect(formatQrFilename('text', '', 'png')).toBe('qr-code.png');
    expect(formatQrFilename('wifi', '', 'svg')).toBe('qr-wifi.svg');
  });
});
