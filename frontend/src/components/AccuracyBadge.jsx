export default function AccuracyBadge({ result, paper, accuracy, unit = "" }) {
  if (paper === null || paper === undefined || accuracy === null || accuracy === undefined) {
    return <div className="accuracy-chip">Result: {result}{unit} | Paper baseline unavailable</div>;
  }

  return (
    <div className="accuracy-chip">
      Result: {result}{unit} | Paper: {paper}{unit} | Acc: {accuracy}%
    </div>
  );
}
