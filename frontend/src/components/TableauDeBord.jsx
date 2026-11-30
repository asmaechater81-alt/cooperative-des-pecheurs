import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { messageErreur } from "../api";
import { versCamel } from "../convertir";
import "./TableauDeBord.css";

// Formats français : 5 787 / 1 071,67
const formatNombre = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });
const nombre = (n) => formatNombre.format(n);
const mad = (n) => `${nombre(n)} MAD`;

// "2026-11-09" -> "09/11" et "09/11/2026" (sans passer par Date : pas de décalage de fuseau)
const jourMois = (iso) => {
  const [, m, j] = iso.split("-");
  return `${j}/${m}`;
};
const dateComplete = (iso) => {
  const [a, m, j] = iso.split("-");
  return `${j}/${m}/${a}`;
};

export default function TableauDeBord({ onModification }) {
  const [donnees, setDonnees] = useState(null);
  const [erreur, setErreur] = useState("");
  // Choix de l'utilisateur ; vide = période par défaut renvoyée par l'API
  const [debut, setDebut] = useState("");
  const [fin, setFin] = useState("");
  // Incrémenté pour recharger après une validation
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let annule = false;
    api
      .get("/dashboard", { params: { debut: debut || undefined, fin: fin || undefined } })
      .then((res) => {
        if (!annule) {
          setDonnees(versCamel(res.data));
          setErreur("");
        }
      })
      .catch((e) => {
        if (!annule) setErreur(messageErreur(e));
      });
    return () => {
      annule = true;
    };
  }, [debut, fin, version]);

  const recharger = () => setVersion((v) => v + 1);

  const valider = async (id) => {
    try {
      await api.post(`/captures/${id}/valider`);
      recharger();
      if (onModification) await onModification(); // garde les autres pages à jour
    } catch (e) {
      window.alert(messageErreur(e));
    }
  };

  // Premier chargement, ou échec avant d'avoir reçu la moindre donnée
  if (!donnees) {
    return (
      <section>
        {erreur ? (
          <>
            <p className="erreur">{erreur}</p>
            <button onClick={recharger}>Réessayer</button>
          </>
        ) : (
          <p>Chargement du tableau de bord...</p>
        )}
      </section>
    );
  }

  const {
    periode, tauxFrais, montantBrut, fraisRetenus, montantNet, moyenne, enAttente,
    parJour, parEspece, partsMembres, aValider,
  } = donnees;

  const pctFrais = Math.round(tauxFrais * 10000) / 100;
  const maxJour = Math.max(0, ...parJour.map((j) => j.montant));
  const iMax = maxJour > 0 ? parJour.findIndex((j) => j.montant === maxJour) : -1;
  const premiereEspece = parEspece[0];
  const partPremiere = premiereEspece && montantBrut > 0 ? (premiereEspece.montant / montantBrut) * 100 : 0;
  const nbMembres = partsMembres.length;

  return (
    <>
      {/* 1. Le chiffre principal : ce qu'il reste à distribuer */}
      <section className="bande-sombre tb-resume">
        <h2>Net à distribuer</h2>
        <p className="tb-net" aria-live="polite">
          {nombre(montantNet)}
          <span className="tb-unite">MAD</span>
        </p>
        <p className="tb-note">
          Somme des parts nettes des membres, captures validées uniquement.
        </p>

        <form className="tb-filtre" onSubmit={(e) => e.preventDefault()}>
          <div className="tb-champ">
            <label htmlFor="tb-debut">Du</label>
            <input
              id="tb-debut"
              type="date"
              value={debut || periode.debut}
              max={fin || periode.fin}
              onChange={(e) => setDebut(e.target.value)}
            />
          </div>
          <div className="tb-champ">
            <label htmlFor="tb-fin">Au</label>
            <input
              id="tb-fin"
              type="date"
              value={fin || periode.fin}
              min={debut || periode.debut}
              onChange={(e) => setFin(e.target.value)}
            />
          </div>
          <button
            type="button"
            onClick={() => {
              setDebut("");
              setFin("");
            }}
          >
            30 derniers jours
          </button>
        </form>

        {erreur && <p className="erreur">{erreur}</p>}

        {/* 2. Le reste : une rangée, sans cartes */}
        <dl className="tb-chiffres">
          <div>
            <dt>Recettes brutes</dt>
            <dd>{mad(montantBrut)}</dd>
          </div>
          <div>
            <dt>Frais retenus ({nombre(pctFrais)} %)</dt>
            <dd>{mad(fraisRetenus)}</dd>
          </div>
          <div>
            <dt>Captures en attente</dt>
            <dd>{enAttente}</dd>
          </div>
          <div>
            <dt>Montant moyen par capture</dt>
            <dd>{mad(moyenne)}</dd>
          </div>
        </dl>
      </section>

      {/* Quel jour a-t-on le plus encaissé ? */}
      <section>
        <h2>Recettes par jour</h2>
        {iMax >= 0 ? (
          <p className="tb-reponse">
            Meilleur jour : <b>{jourMois(parJour[iMax].date)}</b>, {mad(maxJour)} de recettes.
          </p>
        ) : (
          <p className="tb-reponse">Aucune recette validée sur cette période.</p>
        )}
        <ol className="tb-jours" aria-label="Recettes validées par jour">
          {parJour.map((j, i) => (
            <li key={j.date} title={`${jourMois(j.date)} : ${mad(j.montant)}`}>
              <span className="tb-sr">
                {jourMois(j.date)} : {mad(j.montant)}
              </span>
              {j.montant > 0 && (
                <span
                  className={"tb-barre" + (i === iMax ? " tb-barre-max" : "")}
                  style={{ height: `${(j.montant / maxJour) * 100}%` }}
                />
              )}
            </li>
          ))}
        </ol>
        <p className="tb-axe">
          <span>{dateComplete(periode.debut)}</span>
          <span>{dateComplete(periode.fin)}</span>
        </p>
      </section>

      {/* Quelle espèce pèse le plus ? et Combien revient à chaque pêcheur ? */}
      <section className="tb-deux">
        <article>
          <h2>Prises par espèce</h2>
          {premiereEspece ? (
            <>
              <p className="tb-reponse">
                <b>{premiereEspece.espece}</b> représente {Math.round(partPremiere)} % des recettes.
              </p>
              <ul className="tb-especes">
                {parEspece.map((e) => {
                  const part = montantBrut > 0 ? (e.montant / montantBrut) * 100 : 0;
                  return (
                    <li key={e.espece}>
                      <span className="tb-ligne">
                        <span>{e.espece}</span>
                        <span>
                          {nombre(e.kg)} kg · <b>{mad(e.montant)}</b>
                        </span>
                      </span>
                      <span className="tb-trait">
                        <span style={{ width: `${part}%` }} />
                      </span>
                    </li>
                  );
                })}
              </ul>
            </>
          ) : (
            <p className="tb-reponse">Aucune prise validée sur cette période.</p>
          )}
        </article>

        <article>
          <h2>Parts par membre</h2>
          {nbMembres > 0 ? (
            <>
              <p className="tb-reponse">
                {nbMembres} membre{nbMembres > 1 ? "s" : ""} à payer, pour un total de{" "}
                <b>{mad(montantNet)}</b>.
              </p>
              <div className="table-scroll">
                <table className="tb-membres">
                  <thead>
                    <tr>
                      <th>Membre</th>
                      <th className="num">Brut</th>
                      <th className="num">Frais</th>
                      <th className="num">Net</th>
                    </tr>
                  </thead>
                  <tbody>
                    {partsMembres.map((p) => (
                      <tr key={p.membreId}>
                        <td>{p.nom}</td>
                        <td className="num">{mad(p.brut)}</td>
                        <td className="num">{mad(p.frais)}</td>
                        <td className="num"><b>{mad(p.net)}</b></td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td><b>Total</b></td>
                      <td className="num"><b>{mad(montantBrut)}</b></td>
                      <td className="num"><b>{mad(fraisRetenus)}</b></td>
                      <td className="num"><b>{mad(montantNet)}</b></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </>
          ) : (
            <p className="tb-reponse">Aucune part à répartir sur cette période.</p>
          )}
        </article>
      </section>

      {/* Qu'est-ce qui attend une validation ? */}
      <section id="a-valider">
        <div className="entete-section">
          <h2>Captures à valider ({aValider.length})</h2>
          <Link to="/captures" className="tb-lien">Toutes les captures</Link>
        </div>
        {aValider.length === 0 ? (
          <p className="tb-reponse">Aucune capture en attente : tout est validé.</p>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Membre</th>
                  <th>Date</th>
                  <th>Espèce</th>
                  <th className="num">Kg</th>
                  <th className="num">Montant</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {aValider.map((c) => (
                  <tr key={c.id}>
                    <td>{c.membre}</td>
                    <td>{dateComplete(c.date)}</td>
                    <td>{c.espece}</td>
                    <td className="num">{nombre(c.quantiteKg)}</td>
                    <td className="num">{mad(c.montantTotal)}</td>
                    <td>
                      <div className="actions">
                        <button onClick={() => valider(c.id)}>Valider</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}