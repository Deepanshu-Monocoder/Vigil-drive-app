# 🚗 Vigil Drive

<div align="center">

![Vigil Drive Banner](https://img.shields.io/badge/Vigil_Drive-AI_Safety_Assistant-00AEEF?style=for-the-badge)

**AI-Powered Driving Safety Application with Real-Time Camera Monitoring**

[![React](https://img.shields.io/badge/React-18.3.1-61DAFB?style=flat&logo=react&logoColor=white)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6.2-3178C6?style=flat&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6.3.5-646CFF?style=flat&logo=vite&logoColor=white)](https://vitejs.dev/)
[![License](https://img.shields.io/badge/License-MIT-green.svg?style=flat)](LICENSE)

[Features](#-features) • [Demo](#-demo) • [Installation](#-installation) • [Usage](#-usage) • [Tech Stack](#-tech-stack) • [Contributing](#-contributing)

</div>

---

## 📖 Overview

**Vigil Drive** is a modern, AI-powered driving safety application designed to enhance road safety through real-time camera monitoring and intelligent alerts. Built with React and TypeScript, it provides drivers with a comprehensive safety assistance system featuring customizable camera settings, alert management, and an intuitive dark-themed interface.

### 🎯 Purpose

- **Enhance Driver Safety**: Real-time monitoring and AI-powered alerts
- **Prevent Accidents**: Detect drowsiness, distractions, and hazards
- **Customizable Experience**: Adjustable camera frame sizes and alert settings
- **Mobile-First Design**: Responsive across all devices

---

## ✨ Features

### 🎥 **Camera System**
- **Real-Time Video Monitoring**: Live camera feed with high-quality streaming
- **Frame Size Selector**: Choose from 6 resolution options (VGA to 4K)
  - 640×480 (VGA)
  - 800×600 (SVGA)
  - 1280×720 (HD) - Default
  - 1920×1080 (Full HD)
  - 2560×1440 (2K)
  - 3840×2160 (4K)
- **Camera Compatibility Check**: Automatic validation of supported frame sizes
- **Multi-Connection Options**: USB, Wi-Fi, Bluetooth camera support
- **Session Persistence**: Remembers your camera settings

### 🔔 **Smart Alerts**
- Drowsiness detection alerts
- Distraction warnings
- Speed limit notifications
- Lane departure alerts
- Customizable alert settings with preview

### 🎨 **User Interface**
- **Dark Theme**: Eye-friendly interface for driving conditions
- **Responsive Design**: Works seamlessly on mobile, tablet, and desktop
- **Smooth Animations**: Powered by Framer Motion
- **Intuitive Navigation**: Bottom navigation bar with clear sections

### 📊 **Additional Features**
- Driving history tracking
- Profile management
- Comprehensive settings panel
- Setup wizard for first-time users

---

## 🎬 Demo

> **Note**: Add screenshots or demo video here

### Screenshots

```
Coming soon! 📸
```

### Live Demo

```
Coming soon! 🚀
```

---

## 🚀 Installation

### Prerequisites

- **Node.js**: v18.0.0 or higher
- **npm**: v9.0.0 or higher (or yarn/pnpm)
- **Modern Browser**: Chrome, Firefox, Safari, or Edge with camera access support

### Quick Start

1. **Clone the repository**
   ```bash
   git clone https://github.com/Deepanshu-Monocoder/Vigil-drive-app.git
   cd Vigil-drive-app
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start development server**
   ```bash
   npm run dev
   ```

4. **Open in browser**
   ```
   Navigate to http://localhost:3000
   ```

### Build for Production

```bash
# Create optimized production build
npm run build

# Preview production build
npm run preview
```

---

## 📱 Usage

### Getting Started

1. **Launch the App**: Open Vigil Drive in your browser
2. **Connect Camera**: 
   - Navigate to "Connect Camera" screen
   - Select your preferred frame size
   - Grant camera permissions
   - Tap "Connect Camera"
3. **Configure Alerts**: Customize your safety alerts in Settings
4. **Start Driving**: Monitor your drive with real-time safety assistance

### Camera Setup

```typescript
// Select frame size before connecting
Frame Sizes Available:
├── 640×480 (VGA) - Best for low bandwidth
├── 800×600 (SVGA)
├── 1280×720 (HD) - Recommended default
├── 1920×1080 (Full HD)
├── 2560×1440 (2K)
└── 3840×2160 (4K) - Requires high-performance camera
```

### Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `H` | Navigate to Home |
| `C` | Connect Camera |
| `S` | Open Settings |
| `A` | Alert Settings |
| `Esc` | Close Modals |

---

## 🛠️ Tech Stack

### Frontend Framework
- **React 18.3.1**: Modern UI library with hooks
- **TypeScript 5.6.2**: Type-safe development
- **Vite 6.3.5**: Lightning-fast build tool

### UI Components & Styling
- **Radix UI**: Accessible component primitives
- **Tailwind CSS**: Utility-first styling
- **Framer Motion**: Smooth animations
- **Lucide React**: Beautiful icon library

### Core Dependencies

```json
{
  "react": "^18.3.1",
  "typescript": "~5.6.2",
  "vite": "^6.3.5",
  "@radix-ui/react-select": "^2.1.6",
  "@radix-ui/react-dialog": "^1.1.4",
  "framer-motion": "^11.18.0",
  "tailwindcss": "^4.1.3"
}
```

---

## 📂 Project Structure

```
Vigil-drive-app/
├── src/
│   ├── components/
│   │   ├── ui/                      # Reusable UI components
│   │   ├── DeviceConnectionScreen.tsx  # Camera connection
│   │   ├── HomeScreen.tsx           # Main dashboard
│   │   ├── AlertSettingsScreen.tsx  # Alert configuration
│   │   ├── SettingsScreen.tsx       # App settings
│   │   ├── ProfileScreen.tsx        # User profile
│   │   └── HistoryScreen.tsx        # Driving history
│   ├── styles/
│   │   └── globals.css              # Global styles
│   ├── App.tsx                      # Main app component
│   ├── main.tsx                     # Entry point
│   └── index.css                    # Base styles
├── public/                          # Static assets
├── index.html                       # HTML template
├── package.json                     # Dependencies
├── vite.config.ts                   # Vite configuration
├── tsconfig.json                    # TypeScript config
└── README.md                        # This file
```

---

## 🔧 Configuration

### Camera Settings

Frame size selection is persisted in `sessionStorage`:

```typescript
// Default frame size
const DEFAULT_FRAME_SIZE = '1280x720'; // HD

// Storage key
const FRAME_SIZE_STORAGE_KEY = 'vigildrive_camera_frame_size';
```

### Environment Variables

Create a `.env` file in the root directory:

```env
# API Configuration (if needed)
VITE_API_URL=your_api_url_here

# Feature Flags
VITE_ENABLE_BLUETOOTH=true
VITE_ENABLE_WIFI_CAMERA=true
```

---

## 🧪 Development

### Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server with HMR |
| `npm run build` | Build for production |
| `npm run preview` | Preview production build |
| `npm run lint` | Run ESLint |
| `npm run type-check` | Check TypeScript types |

### Code Style

This project uses:
- **ESLint**: Code linting
- **Prettier**: Code formatting
- **TypeScript**: Type checking

---

## 🐛 Known Issues

- [ ] TypeScript errors due to missing `@types/react` (non-blocking)
  - **Fix**: Run `npm install --save-dev @types/react @types/react-dom`
- [ ] Some cameras may not support all frame sizes
  - **Workaround**: App automatically falls back to closest supported size

---

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. **Fork the repository**
2. **Create a feature branch**
   ```bash
   git checkout -b feature/AmazingFeature
   ```
3. **Commit your changes**
   ```bash
   git commit -m 'Add some AmazingFeature'
   ```
4. **Push to the branch**
   ```bash
   git push origin feature/AmazingFeature
   ```
5. **Open a Pull Request**

### Development Guidelines

- Follow existing code style
- Write meaningful commit messages
- Add tests for new features
- Update documentation as needed

---

## 📄 License

This project is licensed under the **MIT License** - see the [LICENSE](LICENSE) file for details.

---

## 👨‍💻 Author

**Deepanshu** ([@Deepanshu-Monocoder](https://github.com/Deepanshu-Monocoder))
**Vishal** ([@VishInCode]((https://github.com/VishInCode))

- GitHub: [Deepanshu-Monocoder](https://github.com/Deepanshu-Monocoder)
- Project Link: [Vigil-drive-app](https://github.com/Deepanshu-Monocoder/Vigil-drive-app)

---

## 🙏 Acknowledgments

- **Radix UI** - For accessible component primitives
- **Shadcn/ui** - For UI component inspiration
- **Lucide** - For beautiful icons
- **Vite Team** - For the amazing build tool
- **Figma Design** - Original design inspiration

---

## 📞 Support

If you encounter any issues or have questions:

1. Check the [Issues](https://github.com/Deepanshu-Monocoder/Vigil-drive-app/issues) page
2. Create a new issue with detailed information
3. Contact: [Create an issue](https://github.com/Deepanshu-Monocoder/Vigil-drive-app/issues/new)

---

## 🗺️ Roadmap

- [ ] Add AI-powered drowsiness detection
- [ ] Implement lane departure warning
- [ ] Add cloud sync for driving history
- [ ] Mobile app version (React Native)
- [ ] Multi-language support
- [ ] Advanced analytics dashboard
- [ ] Integration with vehicle diagnostics

---

<div align="center">

**Made with ❤️ for safer roads**

⭐ Star this repo if you find it helpful!

[Report Bug](https://github.com/Deepanshu-Monocoder/Vigil-drive-app/issues) • [Request Feature](https://github.com/Deepanshu-Monocoder/Vigil-drive-app/issues)

</div>
  
