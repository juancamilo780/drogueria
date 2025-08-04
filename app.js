// ========= Almacenamiento & Estado =========
const store = {
  load: (k, fb) => {
    try {
      return JSON.parse(localStorage.getItem(k)) ?? fb;
    } catch {
      return fb;
    }
  },
  save: (k, v) => localStorage.setItem(k, JSON.stringify(v)),
};
let products = store.load('inv_products', []); // {id, code, name, unit, minStock, price, batches:[{id, lot, expiry, qty}]}
let sales = store.load('inv_sales', []);
let pendings = store.load('inv_pendings', []);
let cart = []; // carrito para descargue

const $ = (id) => document.getElementById(id);
const todayStr = () => {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
};
const toast = (msg) => {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  t.classList.remove('hidden');
  setTimeout(() => t.classList.remove('show'), 1400);
  setTimeout(() => t.classList.add('hidden'), 1600);
};

const expiryOrMax = (e) => (e && e.length ? e : '9999-12-31');
const totalStock = (p) => (p.batches || []).reduce((s, b) => s + Number(b.qty || 0), 0);
const earliestExpiry = (p) =>
  p.batches && p.batches.length
    ? [...p.batches].sort((a, b) => expiryOrMax(a.expiry).localeCompare(expiryOrMax(b.expiry)))[0].expiry
    : '';

function daysBetween(fromISO, toISO) {
  const from = new Date(fromISO + 'T00:00:00');
  const to = new Date(toISO + 'T00:00:00');
  return Math.round((to - from) / (1000 * 60 * 60 * 24));
}
function daysUntil(expISO) {
  if (!expISO) return null;
  const today = todayStr();
  return daysBetween(today, expISO);
}

// ========= Tabs (con activo) =========
document.querySelectorAll('.tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    const tab = btn.dataset.tab;
    document.querySelectorAll('.tab').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');

    document.querySelectorAll('.tabpane').forEach((p) => p.classList.add('hidden'));
    $(tab).classList.remove('hidden');

    if (tab === 'inventario') renderInventory();
    if (tab === 'entradas') {
      fillProductsSelects();
    }
    if (tab === 'descargue') {
      fillProductsSelects();
      renderCart();
      $('saleDate').value = $('saleDate').value || todayStr();
    }
    if (tab === 'pendientes') renderPendings();
    if (tab === 'vencimientos') renderExpiring();
  });
});
// Marcar Inventario como activo al cargar
document.querySelector('.nav .tab[data-tab="inventario"]')?.classList.add('active');

// ========= INVENTARIO (solo ver) =========
function renderInventory(filter = '') {
  const f = (filter || $('invSearch').value || '').trim().toLowerCase();
  const tbody = $('invTbody');
  tbody.innerHTML = '';
  products
    .filter((p) => (p.name || '').toLowerCase().includes(f) || (p.code || '').toLowerCase().includes(f))
    .sort((a, b) => (a.name || '').localeCompare(b.name || ''))
    .forEach((p) => {
      const stock = totalStock(p);
      const low = Number(p.minStock || 0) > 0 && stock <= Number(p.minStock || 0);
      const earliest = earliestExpiry(p);
      let expiryCell = '';
      if (earliest) {
        const du = daysUntil(earliest);
        const label = du < 0 ? 'vencido' : `${du} d`;
        const cls = du < 0 ? 'badge-red' : du <= 30 ? 'badge-warn' : 'badge-ok';
        expiryCell = `<span class="badge ${cls}">${earliest} • ${label}</span>`;
      }
      const tr = document.createElement('tr');
      if (low) tr.classList.add('low');
      tr.innerHTML = `
        <td>${p.code || ''}</td>
        <td>${p.name || ''}</td>
        <td>${p.unit || ''}</td>
        <td class="right">${stock}</td>
        <td class="right">${p.minStock || 0}</td>
        <td>${expiryCell}</td>
        <td>${p.batches?.length || 0} <button class="btn" style="margin-left:6px" onclick="toggleBatchesView('${
        p.id
      }', this)">Ver</button></td>
      `;
      tbody.appendChild(tr);

      const trb = document.createElement('tr');
      trb.id = `invb_${p.id}`;
      trb.classList.add('hidden');
      trb.innerHTML = `
        <td colspan="7">
          <div class="table-wrap">
            <table class="table">
              <thead><tr><th>Lote</th><th>Vence</th><th class="right">Cantidad</th></tr></thead>
              <tbody>
                ${(p.batches || [])
                  .sort((a, b) => expiryOrMax(a.expiry).localeCompare(expiryOrMax(b.expiry)))
                  .map(
                    (b) => `
                  <tr><td>${b.lot || ''}</td><td>${b.expiry || ''}</td><td class="right">${b.qty || 0}</td></tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </td>`;
      tbody.appendChild(trb);
    });
}
window.toggleBatchesView = (pid, btn) => {
  const row = $(`invb_${pid}`);
  if (!row) return;
  row.classList.toggle('hidden');
  btn.textContent = row.classList.contains('hidden') ? 'Ver' : 'Ocultar';
};
$('invSearch').addEventListener('input', () => renderInventory());

// ========= ENTRADAS (crear y/o agregar lotes) =========
function fillProductsSelects() {
  const selSale = $('saleProduct');
  const selEntry = $('entryProduct');

  if (selEntry) {
    selEntry.innerHTML = '<option value="">Seleccione…</option>';
    products
      .slice()
      .sort((a, b) => (a.name || '').localeCompare(b.name || ''))
      .forEach((p) => {
        const opt = document.createElement('option');
        opt.value = p.id;
        opt.textContent = `${p.name} — Stock: ${totalStock(p)}${
          earliestExpiry(p) ? ` — Vence: ${earliestExpiry(p)}` : ''
        }`;
        selEntry.appendChild(opt);
      });
  }

  if (selSale) {
    selSale.innerHTML = '<option value="">Seleccione…</option>';
    products
      .slice()
      .sort((a, b) => (a.name || '').localeCompare(b.name || ''))
      .forEach((p) => {
        const opt = document.createElement('option');
        opt.value = p.id;
        opt.textContent = `${p.name} — Stock: ${totalStock(p)}${
          earliestExpiry(p) ? ` — Vence: ${earliestExpiry(p)}` : ''
        }`;
        selSale.appendChild(opt);
      });
  }
}

$('addEntryBtn').addEventListener('click', () => {
  const selectedPid = $('entryProduct').value;

  // Datos de posible nuevo producto
  const code = $('newCode').value.trim();
  const name = $('newName').value.trim();
  const unit = $('newUnit').value.trim();
  const minStock = Number($('newMinStock').value || 0);
  const newPrice = $('newPrice').value ? Number($('newPrice').value) : null;

  // Datos de lote
  const lot = $('entryLot').value.trim();
  const expiry = $('entryExpiry').value;
  const qty = Number($('entryQty').value || 0);
  const entryPrice = $('entryPrice').value ? Number($('entryPrice').value) : null;

  if (!lot) return alert('Lote es obligatorio');
  if (!expiry) return alert('Fecha de vencimiento es obligatoria');
  if (qty <= 0) return alert('Cantidad inválida');

  let product;

  if (name) {
    // Crear nuevo producto
    product = { id: crypto.randomUUID(), code, name, unit, minStock, price: newPrice, batches: [] };
    products.push(product);
  } else if (selectedPid) {
    // Usar existente
    product = products.find((p) => p.id === selectedPid);
    if (!product) return alert('Producto seleccionado no existe');
    if (entryPrice != null && product.price == null) product.price = entryPrice;
  } else {
    return alert('Selecciona un producto existente o ingresa el nombre para crear uno nuevo');
  }

  // Agregar lote
  product.batches = product.batches || [];
  product.batches.push({ id: crypto.randomUUID(), lot, expiry, qty });

  store.save('inv_products', products);

  // Limpiar campos
  $('entryProduct').value = '';
  $('newCode').value = '';
  $('newName').value = '';
  $('newUnit').value = '';
  $('newMinStock').value = '';
  $('newPrice').value = '';
  $('entryLot').value = '';
  $('entryExpiry').value = '';
  $('entryQty').value = '';
  $('entryPrice').value = '';

  renderInventory($('invSearch').value);
  fillProductsSelects();
  toast('Entrada registrada');
});

// ========= DESCARGUE (FEFO) =========
function renderCart() {
  const tbody = $('cartTbody');
  tbody.innerHTML = '';
  let items = 0;
  cart.forEach((i, idx) => {
    const p = products.find((x) => x.id === i.productId);
    const stock = p ? totalStock(p) : 0;
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${i.name}</td>
      <td class="right">${i.qty}</td>
      <td class="right">${stock}</td>
      <td>
        <button class="btn" onclick="incItem(${idx},1)">+1</button>
        <button class="btn" onclick="incItem(${idx},-1)">-1</button>
        <button class="btn" onclick="removeItem(${idx})">Quitar</button>
      </td>`;
    tbody.appendChild(tr);
    items += i.qty;
  });
  $('cartSummary').textContent = `${items} ítems`;
}
window.incItem = (idx, d) => {
  cart[idx].qty += d;
  if (cart[idx].qty <= 0) cart.splice(idx, 1);
  renderCart();
};
window.removeItem = (idx) => {
  cart.splice(idx, 1);
  renderCart();
};

$('addToCartBtn').addEventListener('click', () => {
  const pid = $('saleProduct').value;
  const qty = Number($('saleQty').value || 0);
  if (!pid) return alert('Selecciona un producto');
  if (qty <= 0) return alert('Cantidad inválida');
  const p = products.find((x) => x.id === pid);
  if (!p) return;
  const existing = cart.find((i) => i.productId === pid);
  if (existing) existing.qty += qty;
  else cart.push({ productId: pid, name: p.name, qty });
  $('saleQty').value = '';
  renderCart();
});
$('clearCartBtn').addEventListener('click', () => {
  cart = [];
  renderCart();
});

$('confirmSaleBtn').addEventListener('click', () => {
  const customer = $('saleCustomer').value.trim();
  const date = $('saleDate').value || todayStr();
  if (!customer) return alert('Cliente es obligatorio');
  if (cart.length === 0) return alert('Agrega ítems');

  const saleItems = [];
  cart.forEach((i) => {
    const p = products.find((x) => x.id === i.productId);
    if (!p) return;
    const want = Number(i.qty || 0);
    const fulfilled = withdrawFEFO(p, want);
    saleItems.push({ productId: p.id, name: p.name, qty: want, fulfilled });
    if (fulfilled < want) {
      pendings.push({
        id: crypto.randomUUID(),
        date,
        customer,
        productId: p.id,
        productName: p.name,
        qtyPending: want - fulfilled,
      });
    }
  });
  store.save('inv_products', products);
  store.save('inv_pendings', pendings);
  sales.push({ id: crypto.randomUUID(), date, customer, items: saleItems });
  store.save('inv_sales', sales);

  cart = [];
  renderCart();
  fillProductsSelects();
  renderInventory($('invSearch').value);
  toast('Descarga registrada');
});

function withdrawFEFO(p, qty) {
  let remaining = qty;
  p.batches = (p.batches || []).sort((a, b) => expiryOrMax(a.expiry).localeCompare(expiryOrMax(b.expiry)));
  for (const b of p.batches) {
    if (remaining <= 0) break;
    const take = Math.min(Number(b.qty || 0), remaining);
    b.qty = Number(b.qty || 0) - take;
    remaining -= take;
  }
  p.batches = p.batches.filter((b) => Number(b.qty) > 0);
  return qty - remaining;
}

// ========= PENDIENTES =========
function renderPendings() {
  const tbody = $('pendingTbody');
  tbody.innerHTML = '';
  pendings.forEach((p, idx) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${p.date}</td>
      <td>${p.customer}</td>
      <td>${p.productName}</td>
      <td class="right">${p.qtyPending}</td>
      <td>
        <button class="btn" onclick="deliverPending(${idx})">Entregar</button>
        <button class="btn" onclick="deletePending(${idx})">Eliminar</button>
      </td>`;
    tbody.appendChild(tr);
  });
}
window.deletePending = (idx) => {
  if (!confirm('¿Eliminar pendiente?')) return;
  pendings.splice(idx, 1);
  store.save('inv_pendings', pendings);
  renderPendings();
};
window.deliverPending = (idx) => {
  const pend = pendings[idx];
  const p = products.find((x) => x.id === pend.productId);
  if (!p) return alert('Producto no existe en inventario');
  const fulfilled = withdrawFEFO(p, pend.qtyPending);
  if (fulfilled <= 0) return alert('No hay stock disponible');
  if (fulfilled >= pend.qtyPending) {
    pendings.splice(idx, 1);
    toast('Pendiente entregado');
  } else {
    pend.qtyPending -= fulfilled;
    toast('Entrega parcial realizada');
  }
  store.save('inv_products', products);
  store.save('inv_pendings', pendings);
  sales.push({
    id: crypto.randomUUID(),
    date: todayStr(),
    customer: pend.customer,
    items: [{ productId: p.id, name: p.name, qty: fulfilled, fulfilled, fromPending: true }],
  });
  store.save('inv_sales', sales);
  renderPendings();
  renderInventory($('invSearch').value);
};

// ========= PRÓXIMOS A VENCER =========
function renderExpiring() {
  const days = Number($('expDays').value || 90);
  const onlyExpired = $('onlyExpired').checked;
  const tbody = $('expTbody');
  tbody.innerHTML = '';
  const rows = [];

  products.forEach((p) => {
    (p.batches || []).forEach((b) => {
      const du = daysUntil(b.expiry); // negativo si está vencido
      if (du == null) return;
      const include = onlyExpired ? du < 0 : du <= days;
      if (include) rows.push({ productName: p.name, lot: b.lot, expiry: b.expiry, qty: b.qty, daysLeft: du });
    });
  });
  rows.sort((a, b) => a.expiry.localeCompare(b.expiry));

  rows.forEach((r) => {
    const tr = document.createElement('tr');
    if (r.daysLeft < 0) tr.classList.add('low');
    else tr.classList.add('warn');
    tr.innerHTML = `
      <td>${r.productName}</td>
      <td>${r.lot}</td>
      <td>${r.expiry}</td>
      <td class="right">${r.daysLeft}</td>
      <td class="right">${r.qty}</td>`;
    tbody.appendChild(tr);
  });
}
$('refreshExpBtn').addEventListener('click', renderExpiring);
$('expDays').addEventListener('change', renderExpiring);
$('onlyExpired').addEventListener('change', renderExpiring);

// ========= Respaldo =========
$('exportBtn')?.addEventListener('click', () => {
  const data = { products, sales, pendings, exportedAt: new Date().toISOString() };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'inventario_drogueria.json';
  a.click();
  URL.revokeObjectURL(url);
});
$('importInput')?.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (data.products) products = data.products;
      if (data.sales) sales = data.sales;
      if (data.pendings) pendings = data.pendings;
      store.save('inv_products', products);
      store.save('inv_sales', sales);
      store.save('inv_pendings', pendings);
      renderInventory();
      renderPendings();
      fillProductsSelects();
      renderExpiring();
      toast('Datos importados');
    } catch {
      alert('Archivo inválido');
    }
  };
  reader.readAsText(file);
});
$('wipeBtn')?.addEventListener('click', () => {
  if (!confirm('Esto eliminará TODOS los datos. ¿Continuar?')) return;
  products = [];
  sales = [];
  pendings = [];
  cart = [];
  store.save('inv_products', products);
  store.save('inv_sales', sales);
  store.save('inv_pendings', pendings);
  renderInventory();
  renderPendings();
  renderCart();
  fillProductsSelects();
  renderExpiring();
  toast('Datos eliminados');
});

// ========= Init =========
(function init() {
  renderInventory();
  fillProductsSelects();
  $('saleDate') && ($('saleDate').value = todayStr());
  renderExpiring();
})();
