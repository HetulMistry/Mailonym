import { Icon } from "../icon";

export function Tag({
  label,
  selected,
  onSelect,
  onRemove,
}: {
  label: string;
  selected: boolean;
  onSelect: () => void;
  onRemove?: () => void;
}) {
  return (
    <li className="tag">
      <button type="button" aria-pressed={selected} onClick={onSelect}>
        {label}
      </button>
      {onRemove && (
        <button type="button" aria-label={`Remove ${label}`} onClick={onRemove}>
          <Icon name="x" size={14} />
        </button>
      )}
    </li>
  );
}
