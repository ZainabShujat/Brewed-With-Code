export function About({ onBack }: { onBack: () => void }) {
  return (
    <div className="panel text about-panel" onClick={(e) => e.stopPropagation()}>
      <div className="about-head">
        <div className="logo small">About</div>
        <span className="about-badge">Web Free Version</span>
      </div>

      <p>
        <b>Brewed With Code</b> is a cozy 3D café-management game set inside a giant teapot café in a town of
        marshmallows and notebooks. Grind beans, pull shots, steam milk, bake layer cakes, and stroll down the
        street to restock from six local shops.
      </p>

      <h3>Why I made it</h3>
      <p>
        I wanted to build a warm, tactile café world you can open in one click — no downloads, no accounts — where
        making a drink or exploring the town feels calm and handcrafted.
      </p>

      <h3>Navigation &amp; controls</h3>
      <div className="about-nav">
        <div><b>Top bar</b><span>Switch between Café, Coffee, Kitchen, and Cakes</span></div>
        <div><b>Views (1 / 2 / 3)</b><span>Explore, First person, or Dollhouse cutaway</span></div>
        <div><b>Move &amp; interact</b><span>WASD / Arrows to walk · Mouse drag to look &amp; pour · E to use</span></div>
        <div><b>Town shops &amp; HUD</b><span>T to chat · F to buy · P for Pantry · Esc for Menu</span></div>
      </div>

      <div className="about-cta">
        <div className="about-cta-title">Version 2 is in the making!</div>
        <p>
          If you enjoyed this free web version and want a fuller experience, a much bigger <b>Version 2</b> is
          currently in development in <b>Godot</b> — featuring expanded world-building, <b>Build Mode</b>,
          employees, a delivery system, and more — planned for release on <b>Steam</b> and <b>itch.io</b>.
        </p>
      </div>

      <button onClick={onBack}>Back</button>
    </div>
  )
}
