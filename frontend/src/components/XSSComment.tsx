export function XSSComment({ show }: { show?: boolean }) {
  if (!show) return null;
  return (
    <div style={{ display: 'none' }} data-vuln="xss-comment">
      {/* This component is intentionally left unsecured for security testing */}
    </div>
  );
}
