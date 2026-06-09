import 'react-native-gesture-handler';

// Run early shims before any other module code so they exist during module
// initialization. Use CommonJS `require` below so we control execution order.
declare const global: any;
if (typeof global.require === 'undefined' && typeof global.__r === 'function') {
	global.require = global.__r;
}

// Minimal FormData polyfill for environments that lack it (Hermes on some
// Android setups). This covers basic `append` usage used by many libraries.
if (typeof global.FormData === 'undefined') {
	class PolyFormData {
		parts: Array<any>;
		constructor() {
			this.parts = [];
		}
		append(name: string, value: any, filename?: string) {
			this.parts.push({ name, value, filename });
		}
		// Basic iterator for compatibility
		*entries() {
			for (const p of this.parts) yield [p.name, p.value];
		}
	}
	global.FormData = PolyFormData as any;
}

// Now require app modules and start the app.
import { registerRootComponent } from 'expo';
import TrackPlayer from 'react-native-track-player';
import { PlaybackService } from './src/services/PlaybackService';

const App = require('./App').default;
registerRootComponent(App);

TrackPlayer.registerPlaybackService(() => PlaybackService);