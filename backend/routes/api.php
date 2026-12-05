<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CaptureController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\EspeceController;
use App\Http\Controllers\Api\MembreController;
use App\Http\Controllers\Api\RepartitionController;
use App\Http\Controllers\Api\StatistiqueController;
use Illuminate\Support\Facades\Route;

// ---------- Authentification ----------
Route::post('register', [AuthController::class, 'register']);
Route::post('login', [AuthController::class, 'login'])->middleware('throttle:10,1');

Route::middleware('auth:sanctum')->group(function () {
    Route::get('me', [AuthController::class, 'me']);
    Route::post('logout', [AuthController::class, 'logout']);
});

// ---------- Routes métier ----------
// ATTENTION : pas encore protégées. Elles passeront dans un groupe role:ADMIN
// à l'étape 3, quand la page de connexion React fonctionnera.

// Tableau de bord
Route::get('dashboard', DashboardController::class);

// Membres : CRUD complet
Route::apiResource('membres', MembreController::class);

// Captures : CRUD complet + validation
Route::apiResource('captures', CaptureController::class);
Route::post('captures/{capture}/valider', [CaptureController::class, 'valider']);

// Espèces : liste, ajout, suppression
Route::get('especes', [EspeceController::class, 'index']);
Route::post('especes', [EspeceController::class, 'store']);
Route::delete('especes/{espece}', [EspeceController::class, 'destroy']);

// Répartitions
Route::get('repartitions', [RepartitionController::class, 'index']);
Route::post('repartitions/generer', [RepartitionController::class, 'generer']);
Route::post('repartitions/{repartition}/valider', [RepartitionController::class, 'valider']);
Route::post('repartitions/{repartition}/payer', [RepartitionController::class, 'payer']);
Route::delete('repartitions/{repartition}', [RepartitionController::class, 'destroy']);

// Statistiques (ancienne bande « Recettes »)
Route::get('statistiques', StatistiqueController::class);