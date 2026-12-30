<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'name',
    'slug',
    'description',
    'is_active',
    'sort_order',
])]
class LetterCategory extends Model
{
    /** @return HasMany<IncomingLetter, $this> */
    public function incomingLetters(): HasMany
    {
        return $this->hasMany(IncomingLetter::class, 'letter_category_id');
    }

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
            'sort_order' => 'integer',
        ];
    }
}
