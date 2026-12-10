export async function renderShippingAdmin(host, client, { esc, toast, errorText }) {
  const results = await Promise.all([
    client.from('products').select('id,title,status').order('title'),
    client.from('shipping_product_profiles').select('*'),
    client.from('shipping_boxes').select('*').order('name')
  ]);
  const error = results.find(result => result.error)?.error;
  if (error) throw error;
  if (!host.isConnected) return;

  const [products, profiles, boxes] = results.map(result => result.data);
  host.innerHTML = `
    <div class="page-heading"><div><h2>Expedição</h2>
      <p>Os cadastros ativos são usados nas próximas cotações de frete.</p></div></div>
    <section class="panel">
      <h3>Produtos embalados</h3>
      <p>Meça cada item com a proteção individual e mantenha a orientação usada na caixa.</p>
      <div class="field"><label for="shipping-product">Produto</label>
        <select id="shipping-product">
          <option value="">Selecione um produto</option>
          ${products.map(p => `<option value="${esc(p.id)}">${esc(p.title)}${p.status === 'archived' ? ' (arquivado)' : ''}</option>`).join('')}
        </select>
      </div>
      <div id="shipping-product-form"></div>
    </section>
    <section class="panel">
      <h3>Modelos de caixa</h3>
      <div class="field"><label for="shipping-box">Modelo</label>
        <select id="shipping-box">
          <option value="">Novo modelo</option>
          ${boxes.map(box => `<option value="${esc(box.id)}">${esc(box.name)}</option>`).join('')}
        </select>
      </div>
      <div id="shipping-box-form"></div>
    </section>`;

  const axes = ['Comprimento', 'Largura', 'Altura'];
  const numberField = (prefix, suffix, label, value, max = 2147483647) => `
    <div class="field">
      <label for="${prefix}-${suffix}">${label}</label>
      <input id="${prefix}-${suffix}" name="${suffix}" type="number"
        value="${esc(value)}" min="1" max="${max}" step="1" required>
    </div>`;
  const sizeFields = (prefix, key, label, values = []) => axes.map((axis, index) =>
    numberField(prefix, key + index, `${axis} ${label} (mm)`, values[index], 1000)
  ).join('');
  const readSize = (data, key) => axes.map((_, index) => Number(data.get(key + index)));
  const checkbox = (prefix, key, label, checked) => `
    <div class="button-row">
      <input id="${prefix}-${key}" type="checkbox" name="${key}" ${checked ? 'checked' : ''}>
      <label for="${prefix}-${key}">${label}</label>
    </div>`;

  function bindForm(selector, formHost, table, buttonLabel, fields, getPayload, saved) {
    const select = host.querySelector(selector);
    const container = host.querySelector(formHost);
    let selected = select.value;

    function render() {
      const markup = fields(selected);
      if (!markup) {
        container.replaceChildren();
        return;
      }
      container.innerHTML = `
        <form class="admin-form shipping-admin-form">
          <div class="fields-grid">${markup}</div>
          <div class="button-row"><button class="btn btn-primary" type="submit">${buttonLabel}</button></div>
        </form>`;
      const form = container.querySelector('form');
      form.addEventListener('input', () => { form.dataset.shippingDirty = ''; });
      form.addEventListener('submit', async event => {
        event.preventDefault();
        const button = form.querySelector('button');
        const fieldGrid = form.querySelector('.fields-grid');
        const payload = getPayload(new FormData(form), selected, form);
        if (!payload) return;
        button.disabled = true;
        select.disabled = true;
        fieldGrid.inert = true;
        try {
          const { data, error } = await client.from(table).upsert(payload).select().single();
          if (error) throw error;
          saved(data, select);
          delete form.dataset.shippingDirty;
          selected = select.value;
          if (container.isConnected) render();
          toast('Cadastro de expedição salvo.');
        } catch (error) {
          toast(errorText(error));
        } finally {
          button.disabled = false;
          fieldGrid.inert = false;
          select.disabled = false;
        }
      });
    }

    select.addEventListener('change', () => {
      if (container.querySelector('[data-shipping-dirty]') && !confirm('Descartar as alterações de expedição não salvas?')) {
        select.value = selected;
        return;
      }
      selected = select.value;
      render();
    });
    render();
  }

  const profileByProduct = new Map(profiles.map(profile => [profile.product_id, profile]));
  bindForm('#shipping-product', '#shipping-product-form', 'shipping_product_profiles', 'Salvar produto embalado', id => {
    if (!id) return '';
    const profile = profileByProduct.get(id) || {};
    return sizeFields('ship-product', 'size', 'embalado', profile.size_mm) +
      numberField('ship-product', 'weight', 'Peso embalado (g)', profile.weight_g) +
      checkbox('ship-product', 'alone', 'Viaja sozinho', profile.ships_alone) +
      checkbox('ship-product', 'active', 'Usar na cotação', profile.is_active ?? true);
  }, (data, id) => ({
    product_id: id, size_mm: readSize(data, 'size'), weight_g: Number(data.get('weight')),
    ships_alone: data.has('alone'), is_active: data.has('active')
  }), data => profileByProduct.set(data.product_id, data));

  const boxById = new Map(boxes.map(box => [box.id, box]));
  bindForm('#shipping-box', '#shipping-box-form', 'shipping_boxes', 'Salvar modelo de caixa', id => {
    const box = boxById.get(id) || {};
    return `<div class="field full"><label for="ship-box-name">Nome do modelo</label>
      <input id="ship-box-name" name="name" maxlength="120" value="${esc(box.name)}" required>
      </div>` + sizeFields('ship-box', 'inside', 'interno', box.inside_mm) +
      sizeFields('ship-box', 'outside', 'externo', box.outside_mm) +
      numberField('ship-box', 'tare', 'Tara com materiais de embalagem (g)', box.tare_g) +
      numberField('ship-box', 'gross', 'Peso bruto máximo (g)', box.max_gross_g) +
      checkbox('ship-box', 'active', 'Usar na cotação', box.is_active ?? true);
  }, (data, id, form) => {
    const name = data.get('name').trim();
    const inside = readSize(data, 'inside');
    const outside = readSize(data, 'outside');
    const tare = Number(data.get('tare'));
    const gross = Number(data.get('gross'));
    if (!name || inside.some((size, index) => size > outside[index]) || gross <= tare) {
      toast('Informe o nome, medidas externas iguais ou maiores que as internas e peso máximo maior que a tara.');
      return null;
    }
    form.dataset.boxId ||= id || crypto.randomUUID();
    return {
      id: form.dataset.boxId, name, inside_mm: inside, outside_mm: outside,
      tare_g: tare, max_gross_g: gross, is_active: data.has('active')
    };
  }, (data, select) => {
    boxById.set(data.id, data);
    const option = [...select.options].find(item => item.value === data.id);
    if (option) option.text = data.name;
    else select.add(new Option(data.name, data.id));
    select.value = data.id;
  });
}
