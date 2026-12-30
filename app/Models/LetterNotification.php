<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'incoming_letter_id',
    'letter_status_history_id',
    'parent_notification_id',
    'phone_number',
    'message',
    'type',
    'provider',
    'status',
    'response',
    'sent_at',
])]
class LetterNotification extends Model
{
    /** @return BelongsTo<IncomingLetter, $this> */
    public function incomingLetter(): BelongsTo
    {
        return $this->belongsTo(IncomingLetter::class);
    }

    /** @return BelongsTo<LetterStatusHistory, $this> */
    public function statusHistory(): BelongsTo
    {
        return $this->belongsTo(
            LetterStatusHistory::class,
            'letter_status_history_id'
        );
    }

    /** @return BelongsTo<LetterNotification, $this> */
    public function parentNotification(): BelongsTo
    {
        return $this->belongsTo(
            LetterNotification::class,
            'parent_notification_id'
        );
    }

    /** @return HasMany<LetterNotification, $this> */
    public function resendAttempts(): HasMany
    {
        return $this->hasMany(
            LetterNotification::class,
            'parent_notification_id'
        );
    }

    protected function casts(): array
    {
        return [
            'sent_at' => 'datetime',
        ];
    }
}
