<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'incoming_letter_id',
    'forwarded_by',
    'forwarded_at',
    'recipient',
    'notes',
    'disposition_received_at',
    'disposition_notes',
])]
class LetterForwarding extends Model
{
    /** @return BelongsTo<IncomingLetter, $this> */
    public function incomingLetter(): BelongsTo
    {
        return $this->belongsTo(IncomingLetter::class, 'incoming_letter_id');
    }

    /** @return BelongsTo<User, $this> */
    public function forwarder(): BelongsTo
    {
        return $this->belongsTo(User::class, 'forwarded_by');
    }

    protected function casts(): array
    {
        return [
            'forwarded_at' => 'datetime',
            'disposition_received_at' => 'datetime',
        ];
    }
}
