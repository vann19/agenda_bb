<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

#[Fillable([
    'incoming_letter_id',
    'changed_by',
    'status_type',
    'old_status',
    'new_status',
    'notes',
])]
class LetterStatusHistory extends Model
{
    /** @return BelongsTo<IncomingLetter, $this> */
    public function incomingLetter(): BelongsTo
    {
        return $this->belongsTo(IncomingLetter::class, 'incoming_letter_id');
    }

    /** @return BelongsTo<User, $this> */
    public function changedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'changed_by');
    }

    /** @return HasOne<LetterNotification, $this> */
    public function notification(): HasOne
    {
        return $this->hasOne(
            LetterNotification::class,
            'letter_status_history_id'
        );
    }
}
