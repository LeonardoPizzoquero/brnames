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
  it('opens with an empty field and no name chosen', () => {
    render(<App />);
    expect(screen.getByLabelText('Digite um nome')).toHaveValue('');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('O mapa do seu nome no Brasil');
    expect(screen.queryByText(/pessoas chamadas/)).not.toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
    expect(screen.getByText('SEU NOME')).toBeInTheDocument();
  });

  it('paints the name on the boat while it is typed', async () => {
    render(<App />);
    await userEvent.setup().type(screen.getByLabelText('Digite um nome'), 'joão');
    expect(screen.getAllByText('JOÃO')).toHaveLength(2); // the letters and their shadow
    expect(screen.queryByText('SEU NOME')).not.toBeInTheDocument();
  });

  it('shows the name that was typed, with its accents, and gives it an address', async () => {
    render(<App />);
    const user = userEvent.setup();
    const field = screen.getByLabelText('Digite um nome');
    await user.type(field, 'gaël silva{Enter}');
    expect(await screen.findByText(/pessoas chamadas Gaël/)).toBeInTheDocument();
    expect(decodeURIComponent(location.pathname)).toBe('/nome/gaël');
    expect(field).toHaveValue('Gaël');
    expect(document.title).toBe('O nome Gaël no mapa do Brasil');
  });

  it('ignores an empty field', async () => {
    render(<App />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Ver o mapa' }));
    expect(location.pathname).toBe('/');
  });

  it('shows an example at the peak of the name', async () => {
    render(<App />);
    await userEvent.setup().click(screen.getByRole('link', { name: 'Gabriel' }));
    expect(await map()).toHaveAccessibleName('Mapa do Brasil: Gabriel, nascidos nos anos 1990');
    expect(location.pathname).toBe('/nome/gabriel');
  });

  it('changes the map with the decade and tells the number of a state', async () => {
    history.replaceState(null, '', '/nome/gabriel');
    render(<App />);
    await map();
    const user = userEvent.setup();
    await user.click(screen.getByRole('radio', { name: /nascidos nos anos 1980/ }));
    const brazilMap = screen.getByRole('group', { name: 'Mapa do Brasil: Gabriel, nascidos nos anos 1980' });
    await user.click(within(brazilMap).getByRole('button', { name: /^Bahia/ }));
    expect(screen.getByText(/400 pessoas/)).toBeInTheDocument();
  });

  it('says that a name is not published', async () => {
    history.replaceState(null, '', '/nome/xyzabc');
    render(<App />);
    expect(await screen.findByText(/não divulga Xyzabc/)).toBeInTheDocument();
  });

  it('offers another try after a failure', async () => {
    history.replaceState(null, '', '/nome/gabriel');
    vi.mocked(fetch).mockRejectedValueOnce(new TypeError('offline'));
    render(<App />);
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Tentar de novo' }));
    expect(await map()).toBeInTheDocument();
  });

  it('switches to English and keeps the name', async () => {
    history.replaceState(null, '', '/nome/gael');
    render(<App />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'English' }));
    expect(await screen.findByText(/people called Gael/)).toBeInTheDocument();
    expect(location.search).toBe('?lang=en');
    await waitFor(() => expect(document.documentElement.lang).toBe('en-US'));
  });

  it('goes back to the previous name', async () => {
    render(<App />);
    const user = userEvent.setup();
    await user.click(screen.getByRole('link', { name: 'Gabriel' }));
    await screen.findByText(/pessoas chamadas Gabriel/);
    await user.clear(screen.getByLabelText('Digite um nome'));
    await user.type(screen.getByLabelText('Digite um nome'), 'gael{Enter}');
    await screen.findByText(/pessoas chamadas Gael/);
    history.back();
    expect(await screen.findByText(/pessoas chamadas Gabriel/)).toBeInTheDocument();
    expect(screen.getByLabelText('Digite um nome')).toHaveValue('Gabriel');
  });

  it('shows how far ahead a state is', async () => {
    render(<App />);
    const lead = screen.getByRole('group', { name: 'Onde os nomes chegam primeiro' });
    await userEvent.setup().click(within(lead).getByRole('button', { name: /^Rondônia/ }));
    expect(screen.getByText('4,6 anos depois do resto do país')).toBeInTheDocument();
  });
});
