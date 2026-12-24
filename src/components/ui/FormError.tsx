interface FormErrorProps {
  message: string | null;
}

function FormError({ message }: FormErrorProps) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-control bg-danger/10 px-3 py-2.5 text-sm text-danger">
      {message}
    </p>
  );
}

export { FormError };
