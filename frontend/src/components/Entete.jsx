import { Link, NavLink } from "react-router-dom";

// Le nom du site est écrit ici, et seulement ici
export const NOM_SITE = "Marée.";

export default function Entete({ onNouvelleCapture }) {
  return (
    <header className="entete">
      <Link to="/" className="entete-marque">{NOM_SITE}</Link>

      <div className="entete-droite">
        <nav className="entete-nav" aria-label="Navigation principale">
          <NavLink to="/" end>Tableau de bord</NavLink>
          <NavLink to="/membres">Membres</NavLink>
          <NavLink to="/captures">Captures</NavLink>
          <NavLink to="/repartitions">Répartitions</NavLink>
        </nav>

        <button className="btn-primary" onClick={onNouvelleCapture}>
          Nouvelle capture
        </button>
      </div>
    </header>
  );
}