# 🎵 EchoPlayer
> A beautiful, premium, completely offline music player built for high-fidelity local audio listening.

EchoPlayer was engineered from the ground up to provide a distraction-free, privacy-first listening experience. It completely drops the bloat of modern streaming services to give you pure, unadulterated access to your own local media library.

## ✨ Features
- **Privacy First, Always Offline:** No accounts, no data tracking, and no internet connection required. Your library never leaves your device.
- **Glassmorphic Premium UI:** A stunning, native-feeling interface built with deep shadows, smooth blurs, and careful micro-interactions.
- **Dynamic Playlists:** Create custom playlists, upload your own cover art, or let the app automatically generate dynamic gradient covers.
- **True Physical Shuffle:** A custom-built shuffle engine that truly randomizes your queue without repeating tracks prematurely.
- **Smart Analytics:** Automatically tracks your most played songs and total listening hours in a beautifully designed statistics dashboard.
- **Flawless Search & Sort:** Instantly search through thousands of tracks, and sort your library by Artist, Album, Duration, or Date Added.

## 🚀 Installation (Android)

1. Navigate to the [Releases page](../../releases/latest).
2. Download the `app-release.apk` file from the latest v1.0.0 release.
3. Open the APK file on your Android device. 
4. *(If prompted, allow your browser or file manager to "Install from unknown sources".)*
5. Launch EchoPlayer, grant media storage permissions, and watch your library instantly sync!

## 🛠️ Developer Setup
If you are cloning this repository to build it yourself, please note that the `assets/` folder is intentionally ignored to protect proprietary branding. 
To run the project, you must create an `assets/` folder in the root directory and provide your own images:
- `icon.png` (1024x1024)
- `adaptive-icon.png` (1024x1024)
- `splash-icon.png` (1024x1024)
- `favicon.png` (48x48)

## 📸 Screenshots

| Home Screen | Player Screen | Queue & Modals |
| :---: | :---: | :---: |
| <img src="readme_assets/home.jpg" width="250" /> | <img src="readme_assets/player.jpg" width="250" /> | <img src="readme_assets/queue.jpg" width="250" /> |

## 🛠️ Technical Details
- **Architecture:** React Native / Expo SDK 54
- **Audio Engine:** React Native Track Player
- **State Management:** Zustand
- **Target OS:** Android 

---
*Crafted locally for pure high-fidelity listening.*
