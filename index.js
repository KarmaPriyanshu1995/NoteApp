/**
 * @format
 */

// Import URL polyfill first to fix Supabase realtime compatibility
import 'react-native-url-polyfill/auto';
import 'react-native-gesture-handler';

// Fix for Supabase realtime protocol error in React Native
// Make URL.protocol writable to prevent "Cannot assign to property 'protocol'" error
if (typeof URL !== 'undefined') {
  const OriginalURL = URL;
  const originalDescriptor = Object.getOwnPropertyDescriptor(OriginalURL.prototype, 'protocol');
  
  if (originalDescriptor && !originalDescriptor.writable && !originalDescriptor.set) {
    try {
      Object.defineProperty(OriginalURL.prototype, 'protocol', {
        get: function() {
          if (this._protocol !== undefined) {
            return this._protocol;
          }
          const match = this.href.match(/^([^:]+):/);
          return match ? match[1] + ':' : '';
        },
        set: function(value) {
          this._protocol = value;
        },
        configurable: true,
        enumerable: true,
      });
    } catch (e) {
      // Property might already be defined or not configurable, ignore
      console.warn('Could not patch URL.protocol:', e);
    }
  }
}

import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';

AppRegistry.registerComponent(appName, () => App);
