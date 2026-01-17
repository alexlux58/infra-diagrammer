# Contributing to InfraDiagrammer

Thank you for your interest in contributing to InfraDiagrammer! This document provides guidelines and instructions for contributing.

## Code of Conduct

By participating in this project, you agree to maintain a respectful and inclusive environment for all contributors.

## How to Contribute

### Reporting Bugs

If you find a bug, please open an issue with:
- A clear, descriptive title
- Steps to reproduce the issue
- Expected vs. actual behavior
- Screenshots if applicable
- Your environment (OS, browser, Node.js version)

### Suggesting Features

Feature suggestions are welcome! Please open an issue with:
- A clear description of the feature
- Use cases and examples
- Potential implementation approach (if you have ideas)

### Pull Requests

1. **Fork the repository** and create a feature branch
   ```bash
   git checkout -b feature/your-feature-name
   ```

2. **Make your changes**
   - Follow the existing code style
   - Add tests if applicable
   - Update documentation as needed

3. **Test your changes**
   ```bash
   npm run typecheck
   npm run lint
   npm run test
   ```

4. **Commit your changes**
   ```bash
   git commit -m "Add: description of your feature"
   ```
   Use clear, descriptive commit messages following conventional commits:
   - `Add:` for new features
   - `Fix:` for bug fixes
   - `Update:` for updates to existing features
   - `Refactor:` for code refactoring
   - `Docs:` for documentation changes

5. **Push and create a Pull Request**
   - Push to your fork
   - Create a PR with a clear description
   - Reference any related issues

## Development Setup

### Prerequisites

- Node.js 18+
- npm or yarn

### Setup

```bash
# Clone your fork
git clone https://github.com/yourusername/infra-diagrammer.git
cd infra-diagrammer

# Install dependencies
npm install

# Start development server
npm run dev
```

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint
- `npm run lint:fix` - Fix linting issues
- `npm run format` - Format code with Prettier
- `npm run typecheck` - Run TypeScript type checking
- `npm run test` - Run unit tests
- `npm run test:ui` - Run tests with UI
- `npm run test:coverage` - Run tests with coverage

## Code Style

### TypeScript

- Use TypeScript for all new code
- Follow existing type patterns
- Avoid `any` types when possible
- Use interfaces for object shapes

### React

- Use functional components with hooks
- Keep components focused and small
- Extract reusable logic into custom hooks
- Use TypeScript for props

### Styling

- Use Tailwind CSS for styling
- Follow existing design patterns
- Keep styles consistent with the dark theme

### File Structure

```
src/
├── components/     # React components
├── core/          # Core business logic
├── hooks/         # Custom React hooks
├── types/         # TypeScript type definitions
└── lib/           # Utility functions
```

## Adding New Features

### Adding a New Resource Type

1. Add the type to `src/types/graph.ts`:
   ```typescript
   export type ResourceType = 
     | 'existing-types'
     | 'your-new-type';
   ```

2. Add to the palette in `src/components/Sidebar.tsx`:
   ```typescript
   { type: 'your-new-type', name: 'Display Name', category: 'compute' }
   ```

3. Add default properties in `src/core/store.ts`:
   ```typescript
   case 'your-new-type':
     return {
       dimensions: { width: 100, height: 100 },
       label: 'Your Resource',
       props: { /* default properties */ },
     };
   ```

4. Optionally create a custom node component in `src/components/nodes/`

5. Add export/import mappings in `src/core/export.ts` and `src/core/import.ts`

### Adding Validation Rules

Add new rules to `src/core/validation.ts` following the existing pattern.

## Testing

- Write tests for new features
- Ensure existing tests pass
- Aim for good test coverage

## Documentation

- Update README.md for user-facing changes
- Add JSDoc comments for new functions
- Update architecture docs if needed

## Questions?

Feel free to open an issue for questions or reach out to maintainers.

Thank you for contributing! 🎉
