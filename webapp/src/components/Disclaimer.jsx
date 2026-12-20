export default function Disclaimer() {
  return (
    <section className="disclaimer" aria-label="Disclaimer">
      <p>
        <strong>Disclaimer:</strong> This tool is for educational and demonstration
        purposes only and is not medical advice. Always consult a qualified healthcare
        professional about any health concerns.
      </p>
      <p>
        <strong>Dataset note:</strong> In this small dataset, resting blood pressure
        (<code>trestbps</code>) has a slight negative correlation with <code>target</code>{' '}
        (−0.146). That can produce counterintuitive effects for extreme blood-pressure
        inputs, and the model may extrapolate unreliably outside the observed ranges.
      </p>
    </section>
  );
}
