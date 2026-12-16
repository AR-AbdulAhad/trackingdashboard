import { test } from 'node:test';
import assert from 'node:assert/strict';
import { orderLabel, uniquePurchasedOrders } from '../src/lib/orderDisplay.js';
test('shows the customer-facing order number, not payment reference or tracker ID', () => {
  assert.equal(orderLabel({ id: 8, orderRef: 'CAP-1765', sourceOrderId: '1234', sourceOrderNumber: 'CAP-1765' }), 'Order #CAP-1765');
  assert.equal(orderLabel({ id: 8, orderRef: 'CAP-1765' }), 'Order #CAP-1765');
  assert.equal(orderLabel({ id: 8, orderRef: 'a95aad03-d03b-4a6a-a8ce-c0d7d7b713d1', sourceOrderId: '1234' }), 'Order #1234');
  assert.equal(orderLabel({ id: 8, orderRef: 'a95aad03-d03b-4a6a-a8ce-c0d7d7b713d1' }), 'Order #a95aad03-d03b-4a6a-a8ce-c0d7d7b713d1');
  assert.equal(orderLabel({ id: 8, orderRef: 'cs_live_abc' }), 'Order #cs_live_abc');
  assert.equal(orderLabel({ id: 8 }), 'Order #8');
});
test('historical duplicate cards count once in history and revenue', () => {
  const orders = uniquePurchasedOrders([1, 2].map(id => ({ id, orderRef: 'same-ref', status: 'purchased', value: 656 })));
  assert.equal(orders.length, 1);
  assert.equal(orders.reduce((sum, row) => sum + row.value, 0), 656);
});
