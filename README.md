# Gestion d'une coopérative de pêcheurs

Application web de gestion d'une coopérative de pêcheurs : membres, captures et répartition des recettes.

Projet du module **Programmation Web Dynamique** (S5, filière IL) — Faculté des Sciences d'Agadir, Université Ibn Zohr.

## Équipe

| Membre | Rôle |
|---|---|
| [Nom Prénom 1] | [ex. backend Laravel et base de données] |
| [Nom Prénom 2] | [ex. frontend React et UML] |

## Technologies

| Couche | Technologie |
|---|---|
| Frontend | React 18, React Router, Axios |
| Backend | Laravel (API REST, réponses JSON) |
| Base de données | MySQL |
| Versions | Git et GitHub |

## Fonctionnalités

- **Membres** : ajouter, modifier, supprimer, rechercher (nom, prénom ou CIN).
- **Captures** : enregistrer une capture (espèce, quantité en kg, prix unitaire), avec le montant calculé automatiquement, la modifier, la supprimer et la valider.
- **Tableau de bord** : recettes brutes, frais retenus, montant net à distribuer, captures en attente, montant moyen.
- **Répartition des recettes** : calcul par membre et par période, validation de la répartition, enregistrement du paiement avec sa date.
- Tri, pagination et navigation entre les pages.

### Règles de calcul

```
montantTotal (capture) = quantiteKg x prixUnitaire
montantBrut            = somme des captures VALIDEES du membre sur la période
fraisRetenus           = montantBrut x tauxFrais        (10 % par défaut)
montantNet             = montantBrut - fraisRetenus
Montant à distribuer   = somme des montantNet de toutes les répartitions de la période
```

### Règles métier (appliquées par le serveur)

- Le CIN d'un membre est unique et enregistré en majuscules.
- Un membre qui a des captures ne peut pas être supprimé (on le passe en `INACTIF`).
- Seule une capture `EN_ATTENTE` peut être modifiée ou validée.
- Une capture comprise dans une répartition validée ne peut pas être supprimée.
- Une période qui chevauche une répartition déjà validée ne peut pas être recalculée (pas de double paiement).
- Une répartition doit être validée avant d'être payée.

## Structure du dépôt

```
cooperative-des-pecheurs/
├── backend/                  Laravel (API REST)
│   ├── app/Models/           Membre, Capture, Repartition
│   ├── app/Http/Controllers/Api/
│   ├── config/cooperative.php   taux de frais
│   ├── database/migrations/
│   ├── database/seeders/     données de départ
│   └── routes/api.php
├── frontend/                 React
│   └── src/
│       ├── components/       interface (tableaux, formulaires)
│       ├── api.js            client Axios
│       ├── convertir.js      snake_case <-> camelCase
│       └── App.js            pages et routes
├── docs/                     diagrammes UML
└── README.md
```

## Installation

### Prérequis

PHP 8.2 ou plus, Composer, Node.js 18 ou plus, MySQL (XAMPP convient) et Git.

Dans `php.ini`, les extensions `pdo_mysql`, `mysqli`, `mbstring`, `openssl`, `fileinfo` et `curl` doivent être activées.

### 1. Cloner le dépôt

```bash
git clone <url-du-depot>
cd cooperative-des-pecheurs
```

### 2. Backend (Laravel)

Démarrer MySQL, puis créer une base nommée `cooperative_peche` (interclassement `utf8mb4_unicode_ci`) avec phpMyAdmin.

```bash
cd backend
composer install
copy .env.example .env          # sous Linux ou macOS : cp .env.example .env
php artisan key:generate
```

Dans `backend/.env`, régler la base de données (décommenter ces lignes, la valeur par défaut est SQLite) :

```
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=cooperative_peche
DB_USERNAME=root
DB_PASSWORD=
```

Puis créer les tables et charger les données de départ (3 membres, 8 captures) :

```bash
php artisan migrate
php artisan db:seed --class=CooperativeSeeder
php artisan serve
```

L'API répond sur `http://localhost:8000/api`.

### 3. Frontend (React)

Dans un **second terminal** :

```bash
cd frontend
npm install
npm start
```

Le site est disponible sur `http://localhost:3000`.

> Le serveur Laravel (port 8000) et le serveur React (port 3000) doivent tourner en même temps. Le CORS de l'API n'autorise que `localhost:3000` (voir `backend/config/cors.php`).

## Vérifier l'installation

Ouvrir `http://localhost:8000/api/statistiques` : avec les données de départ, la réponse doit contenir `montantBrut` 6430, `fraisRetenus` 643, `montantNet` 5787 et `enAttente` 2.

## API REST

| Méthode | Route | Rôle |
|---|---|---|
| GET, POST | `/api/membres` | Lister, créer |
| GET, PUT, DELETE | `/api/membres/{id}` | Lire, modifier, supprimer |
| GET, POST | `/api/captures` | Lister, créer |
| GET, PUT, DELETE | `/api/captures/{id}` | Lire, modifier, supprimer |
| POST | `/api/captures/{id}/valider` | Valider une capture |
| GET | `/api/repartitions` | Lister les répartitions |
| POST | `/api/repartitions/generer` | Calculer pour une période (`debut`, `fin`) |
| POST | `/api/repartitions/{id}/valider` | Valider une répartition |
| POST | `/api/repartitions/{id}/payer` | Enregistrer le paiement |
| DELETE | `/api/repartitions/{id}` | Supprimer une répartition non validée |
| GET | `/api/statistiques` | Chiffres du tableau de bord |

Codes de réponse : `200` et `201` succès, `409` opération refusée par une règle métier, `422` données invalides.

## Remise à zéro des données de test

```bash
cd backend
php artisan migrate:fresh
php artisan db:seed --class=CooperativeSeeder
```

## Modélisation UML

Les diagrammes sont dans le dossier `docs/` : cas d'utilisation, classes, séquence et modèle de données.

## Gestion de version

Un commit par fonctionnalité, avec un message qui dit ce qui a été ajouté. Le dossier `frontend/` contient le code React, `backend/` le code Laravel.

## Perspectives d'amélioration

- Authentification (inscription, connexion, déconnexion) avec deux rôles : administrateur et membre.
- Espace membre : consulter ses captures et ses parts de recettes.
- Gestion des espèces de poisson dans une table dédiée.
- Taux de frais modifiable depuis l'interface.
- Tests automatisés (PHPUnit côté Laravel).