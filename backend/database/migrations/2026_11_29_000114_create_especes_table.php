<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('especes', function (Blueprint $table) {
            $table->id();
            $table->string('nom', 100)->unique();
            $table->timestamps();
        });

        // Espèces de départ + celles déjà utilisées par des captures existantes
        $noms = collect(['Sardine', 'Pageot', 'Sole', 'Poulpe', 'Thon', 'Merlu'])
            ->merge(DB::table('captures')->distinct()->pluck('espece'))
            ->unique(fn ($nom) => mb_strtolower($nom));

        foreach ($noms as $nom) {
            DB::table('especes')->insert([
                'nom' => $nom,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('especes');
    }
};