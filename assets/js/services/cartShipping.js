const shippingErrors = {
  invalid_request: 'Confira o CEP. A consulta aceita até 50 itens na sacola.',
  items_unavailable: 'A cotação está indisponível para um ou mais itens da sua sacola.',
  too_many_packages: 'A sacola precisa de vários volumes. Reduza a quantidade para consultar o frete.'
};
const unavailable = 'Não foi possível consultar o frete dos Correios agora. Tente novamente mais tarde.';

export function bindCartShipping(getCart, formatCurrency, pay) {
  const form = document.getElementById('cart-shipping-form');
  const cepInput = document.getElementById('cart-cep-input');
  const button = document.getElementById('btn-quote-shipping');
  const status = document.getElementById('cart-cep-status-msg');
  const methods = document.getElementById('cart-shipping-methods');
  const optionsList = document.getElementById('cart-shipping-options');
  const paySummary = document.getElementById('cart-pay-summary');
  const shippingPrice = document.getElementById('cart-summary-shipping');
  const total = document.getElementById('cart-summary-total');
  const payButton = document.getElementById('btn-cart-page-checkout');
  let activeRequest;
  let cartSignature;
  let totalCents = null;

  function setShippingPrice(priceCents = null) {
    totalCents = null;
    if (priceCents !== null) {
      const subtotalCents = getCart().reduce((sum, { price, qty }) => sum + Math.round(price * 100) * qty, 0);
      totalCents = subtotalCents + priceCents;
    }
    shippingPrice.textContent = priceCents === null ? 'A calcular' : formatCurrency(priceCents / 100);
    total.textContent = totalCents === null ? '—' : formatCurrency(totalCents / 100);
    payButton.disabled = totalCents === null;
  }

  function reset() {
    activeRequest?.abort();
    activeRequest = undefined;
    button.disabled = false;
    status.textContent = '';
    status.className = 'cart-cep-status';
    optionsList.replaceChildren();
    methods.hidden = true;
    setShippingPrice();
  }

  payButton.addEventListener('click', () => {
    if (totalCents !== null) pay(totalCents);
  });

  cepInput.addEventListener('input', () => {
    const digits = cepInput.value.replace(/\D/g, '').slice(0, 8);
    cepInput.value = digits.length > 5 ? digits.slice(0, 5) + '-' + digits.slice(5) : digits;
    cepInput.removeAttribute('aria-invalid');
    reset();
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (activeRequest) return;
    reset();
    const cep = cepInput.value.replace(/-/g, '');
    if (!/^(?!0{8}$)\d{8}$/.test(cep)) {
      cepInput.setAttribute('aria-invalid', 'true');
      status.classList.add('error');
      status.textContent = 'Informe um CEP válido com 8 dígitos.';
      cepInput.focus();
      return;
    }

    const items = getCart().map(item => ({ productId: String(item.id), quantity: item.qty }));
    if (!items.length) return;
    const request = new AbortController();
    activeRequest = request;
    button.disabled = true;
    status.textContent = 'Consultando o frete…';

    try {
      const response = await fetch('/api/shipping-quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cep, items }),
        signal: request.signal
      });
      const quote = await response.json();
      if (activeRequest !== request) return;
      if (!response.ok) {
        status.classList.add('error');
        status.textContent = Object.hasOwn(shippingErrors, quote.error) ? shippingErrors[quote.error] : unavailable;
        return;
      }

      quote.options.forEach((option, index) => {
        const row = document.createElement('li');
        const label = document.createElement('label');
        label.className = 'cart-shipping-option';
        const input = document.createElement('input');
        input.type = 'radio';
        input.name = 'cart-shipping-service';
        input.checked = index === 0;
        input.addEventListener('change', () => setShippingPrice(option.priceCents));
        const service = document.createElement('strong');
        service.textContent = option.name + ' · ' + formatCurrency(option.priceCents / 100);
        const estimate = document.createElement('span');
        estimate.textContent = option.days === 0
          ? 'Entrega no dia da postagem'
          : option.days + (option.days === 1 ? ' dia útil' : ' dias úteis') + ' após a postagem';
        label.append(input, service, estimate);
        row.append(label);
        optionsList.append(row);
      });

      if (quote.options.length) {
        setShippingPrice(quote.options[0].priceCents);
        methods.hidden = false;
        const count = quote.volumeCount;
        status.textContent = count === 1 ? 'Cotação para 1 volume.' : 'Cotação para ' + count + ' volumes.';
        if (quote.sandbox) status.textContent = 'Simulação de teste. ' + status.textContent;
      } else {
        status.textContent = 'Os Correios não retornaram opções para este CEP e esta sacola.';
      }
    } catch {
      if (activeRequest !== request) return;
      optionsList.replaceChildren();
      methods.hidden = true;
      setShippingPrice();
      status.classList.add('error');
      status.textContent = unavailable;
    } finally {
      if (activeRequest === request) {
        activeRequest = undefined;
        button.disabled = false;
      }
    }
  });

  return function syncCart() {
    const items = getCart();
    const nextSignature = JSON.stringify(items.map(({ id, qty, price }) => [id, qty, price]));
    if (cartSignature === nextSignature) return;
    cartSignature = nextSignature;
    reset();
    form.hidden = !items.length;
    paySummary.hidden = !items.length;
  };
}
