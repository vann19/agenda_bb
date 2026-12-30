<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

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
    public function category(): BelongsTo
    {
        return $this->belongsTo(LetterCategory::class, 'letter_category_id');
    }

    public function attachments(): HasMany
    {
        return $this->hasMany(LetterAttachment::class, 'incoming_letter_id');
    }

    public function forwardings(): HasMany
    {
        return $this->hasMany(LetterForwarding::class, 'incoming_letter_id');
    }

    public function statusHistories(): HasMany
    {
        return $this->hasMany(LetterStatusHistory::class, 'incoming_letter_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function verifier(): BelongsTo
    {
        return $this->belongsTo(User::class, 'verified_by');
    }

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
