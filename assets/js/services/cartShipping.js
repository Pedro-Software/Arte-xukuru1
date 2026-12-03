const shippingErrors = {
  invalid_request: 'Confira o CEP. A consulta aceita até 50 itens na sacola.',
  items_unavailable: 'A cotação está indisponível para um ou mais itens da sua sacola.',
  too_many_packages: 'A sacola precisa de vários volumes. Reduza a quantidade para consultar o frete.'
};
const unavailable = 'Não foi possível consultar o frete dos Correios agora. Tente novamente mais tarde.';

export function bindCartShipping(getCart, formatCurrency) {
  const form = document.getElementById('cart-shipping-form');
  const cepInput = document.getElementById('cart-cep-input');
  const button = document.getElementById('btn-quote-shipping');
  const status = document.getElementById('cart-cep-status-msg');
  const optionsList = document.getElementById('cart-shipping-options');
  let activeRequest;
  let cartSignature;

  function reset() {
    activeRequest?.abort();
    activeRequest = undefined;
    button.disabled = false;
    status.textContent = '';
    status.className = 'cart-cep-status';
    optionsList.replaceChildren();
  }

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

      for (const option of quote.options) {
        const row = document.createElement('li');
        const service = document.createElement('strong');
        service.textContent = option.name + ' · ' + formatCurrency(option.priceCents / 100);
        const estimate = document.createElement('span');
        estimate.textContent = option.days === 0
          ? 'Entrega no dia da postagem'
          : option.days + (option.days === 1 ? ' dia útil' : ' dias úteis') + ' após a postagem';
        row.append(service, estimate);
        optionsList.append(row);
      }

      if (quote.options.length) {
        const count = quote.volumeCount;
        status.textContent = count === 1 ? 'Cotação para 1 volume.' : 'Cotação para ' + count + ' volumes.';
        if (quote.sandbox) status.textContent = 'Simulação de teste. ' + status.textContent;
      } else {
        status.textContent = 'Os Correios não retornaram opções para este CEP e esta sacola.';
      }
    } catch {
      if (activeRequest !== request) return;
      optionsList.replaceChildren();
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
    const nextSignature = JSON.stringify(items.map(({ id, qty }) => [id, qty]));
    if (cartSignature === nextSignature) return;
    cartSignature = nextSignature;
    reset();
    form.hidden = !items.length;
  };
}
