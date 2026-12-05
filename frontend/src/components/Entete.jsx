import { Link, NavLink } from "react-router-dom";

// Le nom du site est écrit ici, et seulement ici
export const NOM_SITE = "CDP";

export default function Entete() {
  return (
    <header className="entete">
      <Link to="/" className="entete-marque">
        <span className="entete-logo" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d="M2 9c2-2 4-2 6 0s4 2 6 0 4-2 6 0" />
            <path d="M2 15c2-2 4-2 6 0s4 2 6 0 4-2 6 0" />
          </svg>
        </span>
        <span className="entete-textes">
          <span className="entete-nom">{NOM_SITE}</span>
          <span className="entete-slogan">Coopérative Des Pêcheurs</span>
        </span>
      </Link>

      <div className="entete-droite">
        <nav className="entete-nav" aria-label="Navigation principale">
          <NavLink to="/" end>Tableau de bord</NavLink>
          <NavLink to="/membres">Membres</NavLink>
          <NavLink to="/captures">Captures</NavLink>
          <NavLink to="/repartitions">Répartitions</NavLink>
        </nav>
      </div>
    </header>
  );
}