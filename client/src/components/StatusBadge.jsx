// Coloured pill for an application status. The colour comes from the CSS class,
// e.g. status "Offer" -> class "badge-offer".
export default function StatusBadge({ status }) {
  return <span className={`badge badge-${status.toLowerCase()}`}>{status}</span>;
}
