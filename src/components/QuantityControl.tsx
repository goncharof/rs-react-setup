import { MAX_QUANTITY } from '../store/cart';

interface QuantityControlProps {
  title: string;
  quantity: number;
  onChange: (quantity: number) => void;
}

export function QuantityControl({ title, quantity, onChange }: QuantityControlProps) {
  return (
    <div className="quantity">
      <button
        type="button"
        className="quantity__button"
        aria-label={`Decrease quantity of ${title}`}
        disabled={quantity <= 1}
        onClick={() => {
          onChange(quantity - 1);
        }}
      >
        −
      </button>
      <output className="quantity__value" aria-label={`Quantity of ${title}`}>
        {quantity}
      </output>
      <button
        type="button"
        className="quantity__button"
        aria-label={`Increase quantity of ${title}`}
        disabled={quantity >= MAX_QUANTITY}
        onClick={() => {
          onChange(quantity + 1);
        }}
      >
        +
      </button>
    </div>
  );
}
