type TokenEmptyStateProps = {
  message: string;
};

export function TokenEmptyState({ message }: TokenEmptyStateProps) {
  return <p className="empty-state token-empty-state">{message}</p>;
}
