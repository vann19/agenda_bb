<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property Carbon|null $received_at
 * @property Carbon|null $verified_at
 */
#[Fillable([
    'registration_number',
    'tracking_code',
    'letter_number',
    'received_at',
    'sender_name',
    'sender_agency',
    'sender_phone',
    'notification_consent',
    'subject',
    'description',
    'letter_category_id',
    'source',
    'administrative_status',
    'follow_up_status',
    'verified_by',
    'verified_at',
    'created_by',
    'notes',
])]
class IncomingLetter extends Model
{
    /** @return BelongsTo<LetterCategory, $this> */
    public function category(): BelongsTo
    {
        return $this->belongsTo(LetterCategory::class, 'letter_category_id');
    }

    /** @return HasMany<LetterAttachment, $this> */
    public function attachments(): HasMany
    {
        return $this->hasMany(LetterAttachment::class, 'incoming_letter_id');
    }

    /** @return HasMany<LetterForwarding, $this> */
    public function forwardings(): HasMany
    {
        return $this->hasMany(LetterForwarding::class, 'incoming_letter_id');
    }

    /** @return HasMany<LetterStatusHistory, $this> */
    public function statusHistories(): HasMany
    {
        return $this->hasMany(LetterStatusHistory::class, 'incoming_letter_id');
    }

    /** @return BelongsTo<User, $this> */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /** @return BelongsTo<User, $this> */
    public function verifier(): BelongsTo
    {
        return $this->belongsTo(User::class, 'verified_by');
    }

    /** @return HasMany<LetterNotification, $this> */
    public function notifications(): HasMany
    {
        return $this->hasMany(LetterNotification::class, 'incoming_letter_id');
    }

    protected function casts(): array
    {
        return [
            'received_at' => 'datetime',
            'verified_at' => 'datetime',
            'notification_consent' => 'boolean',
        ];
    }
}
