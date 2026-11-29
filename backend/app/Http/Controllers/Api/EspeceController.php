<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Capture;
use App\Models\Espece;
use Illuminate\Http\Request;

class EspeceController extends Controller
{
    // GET /api/especes
    public function index()
    {
        return Espece::orderBy('nom')->get();
    }

    // POST /api/especes  { "nom": "daurade" }
    public function store(Request $request)
    {
        // Nettoyage avant la validation : espaces retirés, "daurade" -> "Daurade"
        $nom = mb_convert_case(trim((string) $request->input('nom')), MB_CASE_TITLE, 'UTF-8');
        $request->merge(['nom' => $nom]);

        $validated = $request->validate(
            ['nom' => 'required|string|max:100|unique:especes,nom'],
            [
                'nom.required' => "Saisissez le nom de l'espèce.",
                'nom.unique' => 'Cette espèce existe déjà.',
            ]
        );

        return response()->json(Espece::create($validated), 201);
    }

    // DELETE /api/especes/{espece}
    public function destroy(Espece $espece)
    {
        if (Capture::where('espece', $espece->nom)->exists()) {
            return response()->json([
                'message' => 'Impossible de supprimer cette espèce : elle est utilisée par des captures.',
            ], 409);
        }

        $espece->delete();

        return response()->noContent();
    }
}