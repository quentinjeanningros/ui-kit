const GRADIENTS = [
  { name: "dusk", stops: ["3.2%", "36.264%", "50.421%"] },
  { name: "volt", stops: ["3.2%", "33.731%", "49.839%"] },
  { name: "dune", stops: ["3.2%", "30.446%", "50.421%"] },
  { name: "tide", stops: ["3.2%", "29.477%", "50.615%"] },
  { name: "berry", stops: ["3.2%", "33%", "50%"] },
];

const LIGHT_SHADES = [
  "dusk-3",
  "volt-1",
  "volt-2",
  "dune-1",
  "dune-2",
  "tide-3",
  "berry-1",
  "berry-2",
  "berry-3",
].map((name) => `--palette-${name}-light`);

const DARK_SHADES = ["dune-1", "tide-3"].map((name) => `--palette-${name}-dark`);

const read = (token: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(token).trim();

function Shades({ tokens }: { tokens: string[] }) {
  return (
    <div className="sc-swatches">
      {tokens.map((token) => (
        <div key={token} className="sc-swatch">
          <span className="sc-swatch__chip" style={{ background: `var(${token})` }} />
          <code>{token}</code>
          <span className="sc-muted">{read(token)}</span>
        </div>
      ))}
    </div>
  );
}

function Swatch({ token, position }: { token: string; position: string }) {
  return (
    <li className="sc-swatch">
      <span className="sc-swatch__chip" style={{ background: `var(${token})` }} />
      <code>{token}</code>
      <span className="sc-muted">
        {read(token)} at {position}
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

/** The wallpaper gradients and their stops, then the darker shades; the same in both themes. */
export function Palette() {
  return (
    <>
      <div className="sc-palette">
        {GRADIENTS.map((gradient) => (
          <Gradient key={gradient.name} {...gradient} />
        ))}
      </div>
      <h3 className="sc-subtitle">Light shades</h3>
      <p className="sc-intro">
        Darker shades of some palette colours, for icons and text on light surfaces.
      </p>
      <Shades tokens={LIGHT_SHADES} />
      <h3 className="sc-subtitle">Dark shades</h3>
      <p className="sc-intro">
        Lighter shades of some palette colours, for icons and text on dark surfaces.
      </p>
      <Shades tokens={DARK_SHADES} />
    </>
  );
}
