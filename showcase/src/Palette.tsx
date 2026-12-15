const GRADIENTS = [
  { name: "dusk", stops: ["3.2%", "36.264%", "50.421%"] },
  { name: "volt", stops: ["3.2%", "33.731%", "49.839%"] },
  { name: "dune", stops: ["3.2%", "30.446%", "50.421%"] },
  { name: "tide", stops: ["3.2%", "29.477%", "50.615%"] },
];

const read = (token: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(token).trim();

function Swatch({ token, position }: { token: string; position: string }) {
  return (
    <li className="sc-swatch">
      <span className="sc-swatch__chip" style={{ background: `var(${token})` }} />
      <code>{token}</code>
      <span className="sc-muted">
        {read(token).toUpperCase()} at {position}
      </span>
    </li>
  );
}

function Gradient({ name, stops }: { name: string; stops: string[] }) {
  const token = `--gradient-${name}`;
  return (
    <figure className="sc-gradient" aria-labelledby={`gradient-${name}`}>
      <div className="sc-gradient__fill" style={{ background: `var(${token})` }} />
      <figcaption>
        <code id={`gradient-${name}`}>{token}</code>
        <ul className="sc-gradient__stops">
          {stops.map((position, index) => (
            <Swatch key={position} token={`--palette-${name}-${index + 1}`} position={position} />
          ))}
        </ul>
      </figcaption>
    </figure>
  );
}

/** The wallpaper gradients and their stops, the same in both themes. */
export function Palette() {
  return (
    <div className="sc-palette">
      {GRADIENTS.map((gradient) => (
        <Gradient key={gradient.name} {...gradient} />
      ))}
    </div>
  );
}
