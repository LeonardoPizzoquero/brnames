import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from './App.tsx';
import brazil from './generated/brazil.json';

const row = (peak: number) => [0, 0, 0, 50, 100, 200, 400, peak, 900];
const shard = {
  GABRIEL: { country: row(150_000), states: brazil.states.map((state) => row(state.id === 'RJ' ? 90_000 : 2_000)) },
  GAEL: { country: row(27_000), states: brazil.states.map(() => row(1_000)) },
};

beforeEach(() => {
  history.replaceState(null, '', '/');
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) => Promise.resolve(new Response(JSON.stringify(url.startsWith('/names/') ? shard : [])))),
  );
});
afterEach(() => vi.unstubAllGlobals());

const map = () => screen.findByRole('group', { name: /^Mapa do Brasil/ });

describe('App', () => {
  it('opens with an example, in Portuguese, at the peak of the name', async () => {
    render(<App />);
    expect(await map()).toHaveAccessibleName('Mapa do Brasil: GABRIEL, nascidos nos anos 1990');
    expect(screen.getByText(/pessoas chamadas GABRIEL/)).toBeInTheDocument();
  });

  it('shows the name that was typed and gives it an address', async () => {
    render(<App />);
    const user = userEvent.setup();
    const field = screen.getByLabelText('Digite um nome');
    await user.clear(field);
    await user.type(field, 'gaël silva{Enter}');
    expect(await screen.findByText(/pessoas chamadas GAEL/)).toBeInTheDocument();
    expect(location.pathname).toBe('/nome/gael');
    expect(field).toHaveValue('GAEL');
    expect(document.title).toBe('O nome GAEL no mapa do Brasil');
  });

  it('changes the map with the decade and tells the number of a state', async () => {
    render(<App />);
    await map();
    const user = userEvent.setup();
    await user.click(screen.getByRole('radio', { name: /nascidos nos anos 1980/ }));
    const brazilMap = screen.getByRole('group', { name: 'Mapa do Brasil: GABRIEL, nascidos nos anos 1980' });
    await user.click(within(brazilMap).getByRole('button', { name: /^Bahia/ }));
    expect(screen.getByText(/400 pessoas/)).toBeInTheDocument();
  });

  it('says that a name is not published', async () => {
    history.replaceState(null, '', '/nome/xyzabc');
    render(<App />);
    expect(await screen.findByText(/não divulga XYZABC/)).toBeInTheDocument();
  });

  it('offers another try after a failure', async () => {
    vi.mocked(fetch).mockRejectedValueOnce(new TypeError('offline'));
    render(<App />);
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Tentar de novo' }));
    expect(await map()).toBeInTheDocument();
  });

  it('switches to English and keeps the name', async () => {
    history.replaceState(null, '', '/nome/gael');
    render(<App />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'English' }));
    expect(await screen.findByText(/people called GAEL/)).toBeInTheDocument();
    expect(location.search).toBe('?lang=en');
    await waitFor(() => expect(document.documentElement.lang).toBe('en-US'));
  });

  it('goes back to the previous name', async () => {
    render(<App />);
    const user = userEvent.setup();
    await map();
    await user.clear(screen.getByLabelText('Digite um nome'));
    await user.type(screen.getByLabelText('Digite um nome'), 'gael{Enter}');
    await screen.findByText(/pessoas chamadas GAEL/);
    history.back();
    expect(await screen.findByText(/pessoas chamadas GABRIEL/)).toBeInTheDocument();
  });

  it('shows how far ahead a state is', async () => {
    render(<App />);
    const lead = screen.getByRole('group', { name: 'Onde os nomes chegam primeiro' });
    await userEvent.setup().click(within(lead).getByRole('button', { name: /^Rondônia/ }));
    expect(screen.getByText('4,6 anos depois do resto do país')).toBeInTheDocument();
  });
});
