import Link from "next/link";

const products = [
  {
    eyebrow: "ASSET OPERATIONS",
    title: "AssetPass App",
    description: "Your Individual, Organisation and Platform workspaces.",
    href: "https://app.assetpass.nexushubgroup.co.ke/",
    linkLabel: "Open App",
  },
  {
    eyebrow: "ASSET MARKETPLACE",
    title: "AssetPass Marketplace",
    description: "Discover assets and manage your Marketplace participation.",
    href: "https://marketplace.assetpass.nexushubgroup.co.ke/",
    linkLabel: "Explore Marketplace",
  },
];

const accountAreas = [
  {
    number: "01",
    title: "Personal profile",
    description: "Your central identity details and contact information.",
    status: "Integration pending",
  },
  {
    number: "02",
    title: "Account security",
    description: "Password, active sessions and account recovery.",
    status: "Integration pending",
  },
  {
    number: "03",
    title: "Privacy and memberships",
    description: "Central consent information and links to product relationships.",
    status: "Integration pending",
  },
];

export default function HomePage() {
  return (
    <main className="page-shell">
      <header className="topbar">
        <Link className="wordmark" href="/" aria-label="AssetPass Account Center home">
          <span className="brand-symbol" aria-hidden="true">A</span>
          <span>Asset<span className="wordmark-accent">Pass</span></span>
          <span className="brand-divider" />
          <span className="product-name">ACCOUNT CENTER</span>
        </Link>
        <span className="topbar-note">One identity. Separate product experiences.</span>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">YOUR CENTRAL ASSETPASS ACCOUNT</p>
          <h1>One place for your <span>account.</span></h1>
          <p className="hero-description">
            The Account Center is the dedicated home for central identity and account
            security, separate from your App workspaces and Marketplace dashboard.
          </p>
          <div className="hero-note">
            <span className="status-dot" />
            <span>Foundation in progress — account services are not connected yet.</span>
          </div>
        </div>
        <div className="identity-visual" aria-hidden="true">
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          <div className="identity-core">
            <span className="identity-mark">A</span>
            <span className="identity-label">ASSETPASS ID</span>
            <span className="identity-caption">Central identity</span>
          </div>
          <span className="orbit-node node-one" />
          <span className="orbit-node node-two" />
          <span className="orbit-node node-three" />
        </div>
      </section>

      <section className="section-block" aria-labelledby="account-heading">
        <div className="section-heading">
          <div>
            <p className="eyebrow">ACCOUNT MANAGEMENT</p>
            <h2 id="account-heading">Your account, centrally managed</h2>
          </div>
          <span className="section-caption">Capabilities will connect to the existing AssetPass identity service.</span>
        </div>
        <div className="account-grid">
          {accountAreas.map((area) => (
            <article className="account-card" key={area.number}>
              <span className="card-number">{area.number}</span>
              <h3>{area.title}</h3>
              <p>{area.description}</p>
              <span className="pending-label">{area.status}</span>
            </article>
          ))}
        </div>
      </section>

      <section className="section-block products-section" aria-labelledby="products-heading">
        <div className="section-heading">
          <div>
            <p className="eyebrow">CONNECTED EXPERIENCES</p>
            <h2 id="products-heading">Continue to AssetPass</h2>
          </div>
          <span className="section-caption">Each product keeps its own responsibilities and permissions.</span>
        </div>
        <div className="product-grid">
          {products.map((product) => (
            <article className="product-card" key={product.title}>
              <p className="eyebrow">{product.eyebrow}</p>
              <h3>{product.title}</h3>
              <p>{product.description}</p>
              <a href={product.href}>{product.linkLabel}<span aria-hidden="true"> ↗</span></a>
            </article>
          ))}
        </div>
      </section>

      <footer className="footer">
        <span>© 2026 AssetPass</span>
        <span>Central identity · Independent product experiences</span>
      </footer>
    </main>
  );
}
