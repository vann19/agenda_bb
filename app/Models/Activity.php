<?php

namespace App\Models;

use Database\Factories\ActivityFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Carbon;

/**
 * @property string $kategori
 * @property Carbon $waktu_kegiatan
 */
#[Fillable(['kategori', 'nama_kegiatan', 'tempat', 'waktu_kegiatan', 'catatan', 'created_by'])]
class Activity extends Model
{
    /** @use HasFactory<ActivityFactory> */
    use HasFactory;

    use SoftDeletes;

    public const CATEGORIES = ['kunjungan', 'permintaan_layanan', 'koordinasi'];

    protected function casts(): array
    {
        return ['waktu_kegiatan' => 'datetime'];
    }

    /** @return BelongsTo<User, $this> */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /** @return BelongsToMany<Employee, $this> */
    public function employees(): BelongsToMany
    {
        return $this->belongsToMany(Employee::class, 'activity_recipients')
            ->withPivot(['status_wa', 'sent_at', 'response_log'])
            ->withTimestamps();
    }

    /** @return HasMany<ActivityRecipient, $this> */
    public function recipients(): HasMany
    {
        return $this->hasMany(ActivityRecipient::class);
    }

    /** @return HasMany<WhatsappLog, $this> */
    public function whatsappLogs(): HasMany
    {
        return $this->hasMany(WhatsappLog::class);
    }

    public function getKategoriLabelAttribute(): string
    {
        $kategori = (string) $this->getAttribute('kategori');

        return match ($kategori) {
            'kunjungan' => 'Kunjungan',
            'permintaan_layanan' => 'Permintaan Layanan',
            'koordinasi' => 'Koordinasi',
            default => ucfirst($kategori),
        };
    }

    public function getStatusWaAttribute(): string
    {
        $statuses = $this->relationLoaded('recipients')
            ? $this->recipients->pluck('status_wa')
            : $this->recipients()->pluck('status_wa');

        if ($statuses->isEmpty()) {
            return 'menunggu';
        }

        if ($statuses->every(fn (string $status) => $status === 'terkirim')) {
            return 'terkirim';
        }

        return $statuses->contains('gagal') ? 'gagal' : 'menunggu';
    }

    public function getWaktuKegiatanLabelAttribute(): string
    {
        /** @var Carbon $waktu */
        $waktu = $this->waktu_kegiatan->locale('id');

        return ucfirst($waktu->translatedFormat('l, j F Y, H.i')).' WITA';
    }
}
