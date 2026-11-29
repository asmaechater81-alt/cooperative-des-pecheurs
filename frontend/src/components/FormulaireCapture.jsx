import { useState } from "react";

export default function FormulaireCapture({
  capture, membres, especes, erreur, onAjouter, onModifier, onAjouterEspece, onAnnuler,
}) {
  // Si "capture" existe, on est en modification : on pré-remplit le formulaire
  const [form, setForm] = useState({
    membreId: capture ? capture.membreId : "",
    date: capture ? capture.date : new Date().toISOString().slice(0, 10),
    espece: capture ? capture.espece : "",
    quantiteKg: capture ? capture.quantiteKg : "",
    prixUnitaire: capture ? capture.prixUnitaire : "",
  });

  // Ajout d'une nouvelle espèce
  const [ajoutEspece, setAjoutEspece] = useState(false);
  const [nouvelleEspece, setNouvelleEspece] = useState("");
  const [erreurEspece, setErreurEspece] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  // Montant affiché en direct (règle du diagramme de classes)
  const montant = (Number(form.quantiteKg) || 0) * (Number(form.prixUnitaire) || 0);

  const fermerAjoutEspece = () => {
    setAjoutEspece(false);
    setNouvelleEspece("");
    setErreurEspece("");
  };

  const validerNouvelleEspece = async () => {
    if (!nouvelleEspece.trim()) {
      setErreurEspece("Saisissez le nom de l'espèce.");
      return;
    }
    const resultat = await onAjouterEspece(nouvelleEspece);
    if (resultat.erreur) {
      setErreurEspece(resultat.erreur);
      return;
    }
    // L'espèce créée est sélectionnée automatiquement
    setForm((prev) => ({ ...prev, espece: resultat.nom }));
    fermerAjoutEspece();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const donnees = {
      membreId: Number(form.membreId),
      date: form.date,
      espece: form.espece,
      quantiteKg: Number(form.quantiteKg),
      prixUnitaire: Number(form.prixUnitaire),
    };
    if (capture) {
      onModifier(capture.id, donnees);
    } else {
      onAjouter(donnees);
    }
  };

  return (
    <section>
      <h2>{capture ? "Modifier la capture" : "Nouvelle capture"}</h2>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="membreId">Membre</label>
          <select id="membreId" name="membreId" value={form.membreId} onChange={handleChange} required>
            <option value="">Sélectionnez un membre</option>
            {membres.map((m) => (
              <option key={m.id} value={m.id}>{m.prenom} {m.nom}</option>
            ))}
          </select>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="date">Date</label>
            <input id="date" type="date" name="date" value={form.date} onChange={handleChange} required />
          </div>
          <div className="form-group">
            <label htmlFor="espece">Espèce</label>
            <select id="espece" name="espece" value={form.espece} onChange={handleChange} required>
              <option value="">Sélectionnez une espèce</option>
              {especes.map((e) => (
                <option key={e.id} value={e.nom}>{e.nom}</option>
              ))}
            </select>
            {!ajoutEspece && (
              <button type="button" className="lien-ajout" onClick={() => setAjoutEspece(true)}>
                + Nouvelle espèce
              </button>
            )}
          </div>
        </div>

        {ajoutEspece && (
          <div className="ajout-espece">
            <label htmlFor="nouvelleEspece">Nom de la nouvelle espèce</label>
            <div className="ajout-espece-ligne">
              <input
                id="nouvelleEspece"
                value={nouvelleEspece}
                onChange={(e) => setNouvelleEspece(e.target.value)}
                onKeyDown={(e) => {
                  // Entrée ajoute l'espèce, sans envoyer tout le formulaire
                  if (e.key === "Enter") {
                    e.preventDefault();
                    validerNouvelleEspece();
                  }
                }}
                placeholder="ex : Daurade"
              />
              <button type="button" onClick={validerNouvelleEspece}>Ajouter l'espèce</button>
              <button type="button" onClick={fermerAjoutEspece}>Annuler</button>
            </div>
            {erreurEspece && <p className="erreur">{erreurEspece}</p>}
          </div>
        )}

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="quantiteKg">Quantité (kg)</label>
            <input id="quantiteKg" type="number" name="quantiteKg" min="1" step="any"
              value={form.quantiteKg} onChange={handleChange} placeholder="ex : 120" required />
          </div>
          <div className="form-group">
            <label htmlFor="prixUnitaire">Prix unitaire (MAD/kg)</label>
            <input id="prixUnitaire" type="number" name="prixUnitaire" min="0.01" step="any"
              value={form.prixUnitaire} onChange={handleChange} placeholder="ex : 6" required />
          </div>
        </div>

        <p className="montant-direct">Montant de la capture : <b>{montant} MAD</b></p>

        {erreur && <p className="erreur">{erreur}</p>}

        <div className="form-actions">
          <button type="submit" className="btn-primary">
            {capture ? "Enregistrer les modifications" : "Ajouter la capture"}
          </button>
          <button type="button" onClick={onAnnuler}>Annuler</button>
        </div>
      </form>
    </section>
  );
}