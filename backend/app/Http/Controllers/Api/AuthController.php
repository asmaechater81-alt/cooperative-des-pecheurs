<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Membre;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    // Ce que le frontend a le droit de savoir sur l'utilisateur (jamais le mot de passe)
    private function formater(User $user): array
    {
        $user->loadMissing('membre');

        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role,
            'membre_id' => $user->membre?->id,
        ];
    }

    private function reponse(User $user, int $code = 200)
    {
        return response()->json([
            'token' => $user->createToken('auth')->plainTextToken,
            'user' => $this->formater($user),
        ], $code);
    }

    // POST /api/register
    public function register(Request $request)
    {
        $request->merge(['cin' => strtoupper(trim((string) $request->input('cin')))]);

        $v = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255|unique:users,email',
            'password' => 'required|string|min:8|confirmed',
            'cin' => 'required|string|max:20',
        ]);

        $membre = Membre::where('cin', $v['cin'])->first();

        if (! $membre) {
            throw ValidationException::withMessages([
                'cin' => "Aucun membre n'est enregistré avec ce CIN. Contactez l'administrateur de la coopérative.",
            ]);
        }
        if ($membre->user_id) {
            throw ValidationException::withMessages(['cin' => 'Ce membre a déjà un compte.']);
        }
        if ($membre->statut !== 'ACTIF') {
            throw ValidationException::withMessages(['cin' => "Ce membre n'est pas actif."]);
        }

        // Compte et liaison sont créés ensemble, ou pas du tout
        $user = DB::transaction(function () use ($v, $membre) {
            $user = User::create([
                'name' => $v['name'],
                'email' => $v['email'],
                'password' => $v['password'],
            ]);

            $membre->user_id = $user->id;
            $membre->save();

            return $user->fresh(); // recharge le rôle MEMBRE donné par défaut par MySQL
        });

        return $this->reponse($user, 201);
    }

    // POST /api/login
    public function login(Request $request)
    {
        $v = $request->validate([
            'email' => 'required|email',
            'password' => 'required|string',
        ]);

        $user = User::where('email', $v['email'])->first();

        // Même message pour "email inconnu" et "mauvais mot de passe" : on ne révèle rien
        if (! $user || ! Hash::check($v['password'], $user->password)) {
            throw ValidationException::withMessages(['email' => 'Email ou mot de passe incorrect.']);
        }
        if (! $user->actif) {
            throw ValidationException::withMessages(['email' => 'Ce compte est désactivé.']);
        }

        return $this->reponse($user);
    }

    // GET /api/me
    public function me(Request $request)
    {
        return $this->formater($request->user());
    }

    // POST /api/logout
    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->noContent();
    }
}