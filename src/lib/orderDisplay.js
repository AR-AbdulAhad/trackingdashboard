// Never label a payment UUID or a tracking-table row ID as the actual order ID.
export function orderLabel(order) {
  if (order.sourceOrderId) return `Order #${order.sourceOrderId}`;
  if (order.sourceOrderNumber) return `Order ${order.sourceOrderNumber}`;
  return 'Order ID awaiting sync';
}

export function uniquePurchasedOrders(orders = []) {
  const seen = new Set();
  return [...orders].filter(order => order.status === 'purchased').sort((a, b) => Number(Boolean(b.sourceOrderId)) - Number(Boolean(a.sourceOrderId))).filter(order => {
    const prefix = order.configurator || 'unknown';
    const aliases = [order.sourceOrderId && `${prefix}:source:${order.sourceOrderId}`, order.transactionId && `${prefix}:transaction:${order.transactionId}`, order.orderRef && `${prefix}:ref:${order.orderRef}`].filter(Boolean);
    const duplicate = aliases.some(key => seen.has(key));
    aliases.forEach(key => seen.add(key));
    return !duplicate;
  });
}
