interface LoadingStatusProps {
  label: string;
}

export function LoadingStatus({ label }: LoadingStatusProps) {
  return (
    <output className="status">
      <span className="spinner" aria-hidden="true" />
      {label}
    </output>
  );
}
