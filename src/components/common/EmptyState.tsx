type EmptyStateProps = {
  title: string;
  description?: string;
};

export default function EmptyState({ title, description }: EmptyStateProps) {
  return (
    <div role="status">
      <p>{title}</p>
      {description && <p>{description}</p>}
    </div>
  );
}
