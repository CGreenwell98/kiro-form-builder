# React Form Builder

A modern, accessible form builder application built with React, TypeScript, and drag-and-drop functionality.

## Features

- 🎨 **Modern UI**: Clean, responsive design with three-panel layout
- ♿ **Accessible**: WCAG 2.1 AA compliant with full keyboard navigation
- 🌍 **Internationalization**: Multi-language support with RTL layout
- 🎭 **Theming**: CSS custom properties for complete theme customization
- 📱 **Responsive**: Works seamlessly on desktop, tablet, and mobile
- 🧪 **Well-tested**: Comprehensive unit and property-based testing

## Tech Stack

- **React 18** with TypeScript
- **Vite** for fast development and building
- **React DnD** for drag-and-drop functionality
- **React Router** for navigation
- **React i18next** for internationalization
- **Jest** and **React Testing Library** for testing
- **fast-check** for property-based testing

## Getting Started

### Prerequisites

- Node.js 16+ 
- npm or yarn

### Installation

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Run tests
npm test

# Run linting
npm run lint
```

## Project Structure

```
src/
├── components/     # React components
├── services/       # Business logic and API services
├── types/          # TypeScript type definitions
├── utils/          # Utility functions
├── locales/        # Translation files
├── themes/         # Theme definitions
├── i18n.ts         # Internationalization setup
└── main.tsx        # Application entry point
```

## Development

The application is built following the spec-driven development methodology with:

- **Requirements-first approach**: Clear user stories and acceptance criteria
- **Component-based architecture**: Modular, reusable React components
- **Property-based testing**: Formal correctness properties with fast-check
- **Accessibility-first**: Built with screen readers and keyboard navigation in mind

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run test` - Run test suite
- `npm run test:watch` - Run tests in watch mode
- `npm run lint` - Run ESLint

## Contributing

This project follows strict accessibility and internationalization guidelines. Please ensure all contributions maintain WCAG 2.1 AA compliance and include appropriate translations.

## License

MIT License - see LICENSE file for details.