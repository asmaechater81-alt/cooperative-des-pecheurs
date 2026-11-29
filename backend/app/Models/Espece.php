<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Espece extends Model
{
    protected $table = 'especes';

    protected $fillable = ['nom'];
}