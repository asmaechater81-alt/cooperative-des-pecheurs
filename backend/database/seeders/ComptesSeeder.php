<?php

namespace Database\Seeders;

use App\Models\Membre;
use App\Models\User;
use Illuminate\Database\Seeder;

class ComptesSeeder extends Seeder
{
    public function run(): void
    {
        // Compte administrateur : seul moyen d'obtenir le rôle ADMIN
        $this->compte('Administrateur', 'admin@coop.ma', 'Admin12345', 'ADMIN');

        // Compte de test lié à Hassan Alaoui (Said n'a pas de compte : il sert à tester l'inscription)
        $hassan = $this->compte('Hassan Alaoui', 'hassan@coop.ma', 'Membre12345', 'MEMBRE');
        Membre::where('cin', 'JA12345')->whereNull('user_id')->update(['user_id' => $hassan->id]);
    }

    // Crée le compte, ou le met à jour s'il existe déjà (on peut relancer le seeder)
    private function compte(string $name, string $email, string $motDePasse, string $role): User
    {
        $user = User::firstOrNew(['email' => $email]);
        $user->name = $name;
        $user->password = $motDePasse; // haché automatiquement par le modèle
        $user->role = $role;
        $user->actif = true;
        $user->save();

        return $user;
    }
}