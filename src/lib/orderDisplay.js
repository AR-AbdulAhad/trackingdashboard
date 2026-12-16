// Show the order number the customer saw at checkout (e.g. "CAP-1734…"), never a payment
// session UUID or a tracking-table row ID.
const PAYMENT_REF = /^(cs_|pi_|ch_|sess_)|^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function orderNumber(order = {}) {
  const value = v => (v === undefined || v === null || String(v).trim() === '' ? null : String(v).trim());
  const ref = value(order.orderRef);
  return value(order.sourceOrderNumber) || value(order.orderNumber) || (ref && !PAYMENT_REF.test(ref) ? ref : null) || value(order.sourceOrderId);
}

export function orderLabel(order) {
  const number = orderNumber(order);
  // No real order number synced yet: fall back to what was shown before (payment ref, else tracker row ID).
  const fallback = number || (order?.orderRef ? String(order.orderRef).trim() : null) || order?.transactionId || order?.id;
  return fallback ? `Order #${String(fallback).replace(/^#/, '')}` : 'Order';
}

export function uniquePurchasedOrders(orders = []) {
  const seen = new Set();
  return [...orders].filter(order => order.status === 'purchased').sort((a, b) => Number(Boolean(b.sourceOrderId)) - Number(Boolean(a.sourceOrderId))).filter(order => {
    const prefix = order.configurator || 'unknown';
    const aliases = [order.sourceOrderId && `${prefix}:source:${order.sourceOrderId}`, order.transactionId && `${prefix}:transaction:${order.transactionId}`, order.orderRef && `${prefix}:ref:${order.orderRef}`].filter(Boolean);
    const duplicate = aliases.some(key => seen.has(key));
    aliases.forEach(key => seen.add(key));
    return !duplicate;
  }).sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0));
}
