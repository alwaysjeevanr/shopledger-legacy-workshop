const test = require('node:test');
const assert = require('node:assert/strict');
const inventory = require('../lib/inventory');
const orders = require('../lib/orders');

test('checkout at the sellable stock boundary', () => {
  const products = [
    { id: 1, sku: 'DRY-001', name: 'Ghee', stock: 1 },
    { id: 2, sku: 'SPC-001', name: 'Chilli powder', stock: 4, reserved: 3 }
  ];

  for (const product of products) {
    const items = [{ id: product.id, qty: 1 }];
    const outOfStock = {
      ok: false,
      msg: product.name + ' is out of stock (1 sellable available)'
    };
    assert.deepEqual(inventory.check(products, [{ id: product.id, qty: 2 }]), outOfStock);
    assert.deepEqual(inventory.check(products, items), { ok: true });
    assert.deepEqual(inventory.check(products, [...items, ...items]), outOfStock);
    inventory.reserve(products, items);
    assert.equal(inventory.getSellableStock(product), 0);
  }
});

test('cancelling a pending order and retrying the cancellation', () => {
  const products = [
    { id: 1, stock: 5 },
    { id: 2, stock: 4, reserved: 3 }
  ];
  const items = [{ id: 1, qty: 2 }, { id: 2, qty: 1 }];
  const db = { products, orders: [], nextOrderId: 1007 };

  inventory.reserve(products, items);
  const order = orders.add(db, { items, status: 'pending' });
  assert.deepEqual(products.map(product => product.stock), [3, 3]);

  assert.equal(orders.cancel(db, '1007').ok, true);
  assert.equal(order.status, 'cancelled');
  assert.deepEqual(products.map(product => product.stock), [5, 4]);
  assert.equal(products[1].reserved, 3);

  assert.equal(orders.cancel(db, '1007').ok, false);
  assert.deepEqual(products.map(product => product.stock), [5, 4]);
});
