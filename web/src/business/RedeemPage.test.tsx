import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Outlet, Route, Routes } from 'react-router';
import { expect, it } from 'vitest';
import { failure, fakeServer, makeUser, type Reply, Wrapper } from '../test-helpers';
import RedeemPage from './RedeemPage';

const coupon = {
  code: 'SWAS-1234',
  offerTitle: 'Half price pizza',
  discountLabel: '50% OFF',
  minBillAmount: 300,
  terms: ['Dine-in only'],
  customerName: 'Asha',
  problem: null,
};

function open(check: Reply, redeem: Reply = { status: 201, data: coupon }) {
  const calls = fakeServer(({ url }) => (url.endsWith('/check') ? check : redeem));
  render(
    <Wrapper user={makeUser(['business.operate'])} path="/">
      <Routes>
        <Route element={<Outlet context={{ business: { id: 'b1' } }} />}>
          <Route index element={<RedeemPage />} />
        </Route>
      </Routes>
    </Wrapper>,
  );
  return calls;
}

async function enterCode() {
  await userEvent.type(screen.getByLabelText('Coupon code'), 'swas-1234');
  await userEvent.click(screen.getByRole('button', { name: 'Check coupon' }));
}

it('checks first, enforces the minimum bill, then redeems once', async () => {
  const calls = open({ status: 200, data: coupon });
  await enterCode();
  expect(await screen.findByText('50% OFF')).toBeInTheDocument();
  expect(calls).toHaveLength(1);

  await userEvent.type(screen.getByLabelText(/Bill amount/), '299');
  await userEvent.click(screen.getByRole('button', { name: 'Redeem now' }));
  expect(screen.getByText(/must be at least ₹300/)).toBeInTheDocument();
  expect(calls).toHaveLength(1);

  await userEvent.type(
    screen.getByLabelText(/Bill amount/),
    '{Backspace}{Backspace}{Backspace}640',
  );
  await userEvent.dblClick(screen.getByRole('button', { name: 'Redeem now' }));
  expect(await screen.findByText('Coupon redeemed.')).toBeInTheDocument();
  expect(calls.slice(1)).toEqual([
    {
      method: 'post',
      url: '/business/businesses/b1/coupons/redeem',
      body: { code: 'SWAS-1234', billAmount: 640 },
    },
  ]);
});

it('shows why a coupon cannot be used and offers no redeem button', async () => {
  open({ status: 200, data: { ...coupon, problem: 'This coupon was already used' } });
  await enterCode();
  expect(await screen.findByText('This coupon was already used')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Redeem now' })).not.toBeInTheDocument();
});

it('shows an unknown code as an error and stays on the first step', async () => {
  open(failure(404, 'NOT_FOUND', 'Coupon not found'));
  await enterCode();
  expect(await screen.findByText('Coupon not found')).toBeInTheDocument();
  expect(screen.getByLabelText('Coupon code')).toHaveValue('swas-1234');
});
