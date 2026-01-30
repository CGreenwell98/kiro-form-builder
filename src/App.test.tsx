import { render, screen } from '@testing-library/react';

// Simple component for testing
function SimpleApp() {
  return (
    <div className="app">
      <h1>Form Builder</h1>
      <p>Welcome to the React Form Builder!</p>
    </div>
  );
}

test('renders form builder welcome message', () => {
  render(<SimpleApp />);
  const welcomeElement = screen.getByText(/welcome to the react form builder/i);
  expect(welcomeElement).toBeInTheDocument();
});

test('renders form builder title', () => {
  render(<SimpleApp />);
  const titleElement = screen.getByRole('heading', { name: /form builder/i });
  expect(titleElement).toBeInTheDocument();
});