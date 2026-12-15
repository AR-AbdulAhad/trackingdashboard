import { test } from 'node:test';
import assert from 'node:assert/strict';
import { orderLabel, uniquePurchasedOrders } from '../src/lib/orderDisplay.js';
test('shows actual source ID, not payment reference or tracker ID', () => {
  assert.equal(orderLabel({ id: 8, orderRef: 'payment-uuid', sourceOrderId: '1234' }), 'Order #1234');
  assert.equal(orderLabel({ id: 8, orderRef: 'payment-uuid' }), 'Order ID awaiting sync');
});
test('historical duplicate cards count once in history and revenue', () => {
  const orders = uniquePurchasedOrders([1, 2].map(id => ({ id, orderRef: 'same-ref', status: 'purchased', value: 656 })));
  assert.equal(orders.length, 1);
  assert.equal(orders.reduce((sum, row) => sum + row.value, 0), 656);
});
