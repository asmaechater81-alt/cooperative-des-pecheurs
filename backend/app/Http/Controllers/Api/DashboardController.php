<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Capture;
use Carbon\Carbon;
use Carbon\CarbonPeriod;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    // GET /api/dashboard?debut=2026-11-01&fin=2026-11-30
    // Sans paramètres : les 30 derniers jours, aujourd'hui compris.
    public function __invoke(Request $request)
    {
        $v = $request->validate(
            [
                'debut' => 'nullable|date_format:Y-m-d',
                'fin' => 'nullable|date_format:Y-m-d',
            ],
            [
                'debut.date_format' => 'La date de début est invalide.',
                'fin.date_format' => 'La date de fin est invalide.',
            ]
        );

        $fin = isset($v['fin']) ? Carbon::parse($v['fin'])->startOfDay() : Carbon::today();
        $debut = isset($v['debut'])
            ? Carbon::parse($v['debut'])->startOfDay()
            : $fin->copy()->subDays(29);

        if ($debut->gt($fin)) {
            return response()->json(['message' => 'La date de début doit précéder la date de fin.'], 422);
        }
        if ((int) $debut->diffInDays($fin) > 91) {
            return response()->json(['message' => 'Choisissez une période de 92 jours au maximum.'], 422);
        }

        $taux = config('cooperative.taux_frais');

        // Captures validées de la période : seules elles comptent dans les recettes
        $validees = Capture::with('membre')
            ->where('statut', 'VALIDEE')
            ->whereBetween('date', [$debut->toDateString(), $fin->toDateString()])
            ->get();

        // Part de chaque membre : brut, frais, net (arrondis membre par membre,
        // comme dans RepartitionController)
        $parts = $validees->groupBy('membre_id')->map(function ($captures) use ($taux) {
            $membre = $captures->first()->membre;
            $brut = round($captures->sum('montant_total'), 2);
            $frais = round($brut * $taux, 2);

            return [
                'membre_id' => $membre->id,
                'nom' => $membre->prenom . ' ' . $membre->nom,
                'kg' => round($captures->sum('quantite_kg'), 2),
                'brut' => $brut,
                'frais' => $frais,
                'net' => round($brut - $frais, 2),
            ];
        })->sortByDesc('net')->values();

        // Totaux = somme des parts : le net à distribuer égale la somme des montantNet
        $brut = round($parts->sum('brut'), 2);
        $frais = round($parts->sum('frais'), 2);
        $net = round($parts->sum('net'), 2);

        // Recettes de chaque jour de la période (0 les jours sans capture validée)
        $parDate = $validees
            ->groupBy(fn ($c) => $c->date->toDateString())
            ->map(fn ($captures) => round($captures->sum('montant_total'), 2));

        $jours = [];
        foreach (CarbonPeriod::create($debut, $fin) as $jour) {
            $cle = $jour->toDateString();
            $jours[] = ['date' => $cle, 'montant' => $parDate->get($cle, 0)];
        }

        // Prises par espèce, de la plus rentable à la moins rentable
        $especes = $validees->groupBy('espece')->map(function ($captures, $nom) {
            return [
                'espece' => $nom,
                'kg' => round($captures->sum('quantite_kg'), 2),
                'montant' => round($captures->sum('montant_total'), 2),
            ];
        })->sortByDesc('montant')->values();

        // Captures en attente : toutes périodes confondues (ce sont des tâches à faire)
        $aValider = Capture::with('membre')
            ->where('statut', 'EN_ATTENTE')
            ->orderBy('date')
            ->orderBy('id')
            ->get()
            ->map(fn ($c) => [
                'id' => $c->id,
                'membre_id' => $c->membre_id,
                'membre' => $c->membre->prenom . ' ' . $c->membre->nom,
                'date' => $c->date->toDateString(),
                'espece' => $c->espece,
                'quantite_kg' => $c->quantite_kg,
                'montant_total' => $c->montant_total,
            ]);

        return [
            'periode' => ['debut' => $debut->toDateString(), 'fin' => $fin->toDateString()],
            'taux_frais' => $taux,
            'montant_brut' => $brut,
            'frais_retenus' => $frais,
            'montant_net' => $net,
            'moyenne' => $validees->count() ? round($brut / $validees->count(), 2) : 0,
            'en_attente' => $aValider->count(),
            'par_jour' => $jours,
            'par_espece' => $especes,
            'parts_membres' => $parts,
            'a_valider' => $aValider,
        ];
    }
}