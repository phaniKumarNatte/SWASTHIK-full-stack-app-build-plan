import { render, screen } from '@testing-library/react';
import { Route, Routes } from 'react-router';
import { expect, it } from 'vitest';
import type { User } from '../auth/access';
import { fakeServer, makeUser, Wrapper } from '../test-helpers';
import AdminArea from './AdminArea';

const open = (user: User | null, path: string) =>
  render(
    <Wrapper user={user} path={path}>
      <Routes>
        <Route path="/admin/*" element={<AdminArea />} />
        <Route path="/login" element={<p>Login page</p>} />
      </Routes>
    </Wrapper>,
  );

it('shows only the permitted sections and starts on the first of them', async () => {
  fakeServer(() => ({ status: 200, data: { items: [], nextCursor: null } }));
  open(makeUser(['redemptions.view', 'offers.moderate']), '/admin');
  expect(await screen.findByRole('heading', { name: 'Offers' })).toBeInTheDocument();
  const links = screen.getAllByRole('link').map((link) => link.textContent);
  expect(links).toEqual(expect.arrayContaining(['Offers', 'Redemptions', 'Account']));
  expect(links).not.toContain('Users');
});

it('blocks a typed address without permission, and requests nothing', async () => {
  const calls = fakeServer(() => ({ status: 200, data: { items: [], nextCursor: null } }));
  open(makeUser(['redemptions.view']), '/admin/users');
  expect(await screen.findByText('You do not have access to this page')).toBeInTheDocument();
  expect(calls).toHaveLength(0);
});

it('keeps out business owners and guests', () => {
  open(makeUser(['business.operate']), '/admin');
  expect(screen.getByText('This area is for administrators')).toBeInTheDocument();
  open(null, '/admin/users');
  expect(screen.getByText('Login page')).toBeInTheDocument();
});
