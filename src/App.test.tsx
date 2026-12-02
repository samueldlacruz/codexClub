import { render, screen } from '@testing-library/react';
import React from 'react';
import { expect, test } from 'vitest';

import App from './App';

test('renders the welcome screen', async () => {
  render(<App />);
  expect(await screen.findByText(/Tu club, sus reglas/i)).toBeInTheDocument();
});
