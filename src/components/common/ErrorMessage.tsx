type ErrorMessageProps = {
  title?: string;
  message: string;
};

export default function ErrorMessage({ title = "오류가 발생했습니다", message }: ErrorMessageProps) {
  return (
    <div role="alert">
      <p>{title}</p>
      <p>{message}</p>
    </div>
  );
}
