export const productIdPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const cepPattern = /^(?!0{8}$)\d{8}$/;
const maxItems = 50;

export function validateQuoteRequest(body) {
  if (typeof body?.cep !== 'string' || !cepPattern.test(body.cep) ||
      !Array.isArray(body.items) || !body.items.length || body.items.length > maxItems) return null;

  const quantities = new Map();
  let total = 0;
  for (const item of body.items) {
    if (typeof item?.productId !== 'string' || !productIdPattern.test(item.productId) ||
        !Number.isSafeInteger(item.quantity) || item.quantity < 1) return null;
    total += item.quantity;
    if (total > maxItems) return null;
    const id = item.productId.toLowerCase();
    quantities.set(id, (quantities.get(id) || 0) + item.quantity);
  }
  return { cep: body.cep, quantities };
}

const positiveInteger = value => Number.isSafeInteger(value) && value > 0;
const dimensions = value => Array.isArray(value) && value.length === 3 &&
  value.every(dimension => positiveInteger(dimension) && dimension <= 1000);

export function readPackingConfig(raw) {
  const { products, boxes } = JSON.parse(raw);
  if (!products || typeof products !== 'object' || Array.isArray(products) ||
      !Array.isArray(boxes) || !boxes.length) {
    throw new Error('Invalid packing configuration');
  }

  const profiles = new Map(Object.entries(products).map(([id, product]) => {
    if (!productIdPattern.test(id) || !dimensions(product?.sizeMm) ||
        !positiveInteger(product.weightG) ||
        (product.shipsAlone !== undefined && typeof product.shipsAlone !== 'boolean')) {
      throw new Error('Invalid shipping product');
    }
    return [id.toLowerCase(), product];
  }));

  const availableBoxes = boxes.map(box => {
    if (!dimensions(box?.insideMm) || !dimensions(box.outsideMm) ||
        !box.insideMm.every((side, index) => side <= box.outsideMm[index]) ||
        !positiveInteger(box.tareG) || !positiveInteger(box.maxGrossG) || box.tareG >= box.maxGrossG) {
      throw new Error('Invalid shipping box');
    }
    return box;
  }).sort((a, b) => a.outsideMm.reduce((volume, side) => volume * side, 1) -
    b.outsideMm.reduce((volume, side) => volume * side, 1));

  if (!profiles.size) throw new Error('Missing shipping products');
  return { profiles, availableBoxes };
}

function fitBox(stack, boxes) {
  return boxes.find(box => stack.sizeMm.every((side, index) => side <= box.insideMm[index]) &&
    stack.weightG <= box.maxGrossG - box.tareG);
}

export function packItems(quantities, { profiles, availableBoxes }) {
  const units = [];
  for (const [id, quantity] of quantities) {
    const profile = profiles.get(id);
    if (!profile) return null;
    for (let unit = 0; unit < quantity; unit++) units.push(profile);
  }
  units.sort((a, b) => b.sizeMm[0] * b.sizeMm[1] - a.sizeMm[0] * a.sizeMm[1] ||
    b.sizeMm[2] - a.sizeMm[2] || b.weightG - a.weightG);

  const stacks = [];
  for (const item of units) {
    const ownBox = fitBox(item, availableBoxes);
    if (!ownBox) return null;
    let packed = false;

    // The measured orientation is preserved. Shared boxes only stack products vertically.
    for (const stack of stacks) {
      if (item.shipsAlone || stack.shipsAlone) continue;
      const combined = {
        sizeMm: [
          Math.max(stack.sizeMm[0], item.sizeMm[0]),
          Math.max(stack.sizeMm[1], item.sizeMm[1]),
          stack.sizeMm[2] + item.sizeMm[2]
        ],
        weightG: stack.weightG + item.weightG
      };
      const box = fitBox(combined, availableBoxes);
      if (box) {
        Object.assign(stack, combined, { box });
        packed = true;
        break;
      }
    }
    if (!packed) stacks.push({ ...item, box: ownBox });
  }

  return stacks.map(({ box, weightG }) => ({
    weightG: weightG + box.tareG,
    sizeCm: box.outsideMm.map(side => Math.ceil(side / 10))
  }));
}
