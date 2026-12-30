<?php

use App\Http\Controllers\ActivityController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\EmployeeController;
use App\Http\Controllers\EmployeeMessageController;
use App\Http\Controllers\WhatsappLogController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use Laravel\Fortify\Features;
use App\Http\Controllers\IncomingLetterController;
use App\Http\Controllers\LetterCategoryController;
use App\Http\Controllers\ReportController;

Route::get('/', function () {
    if (auth()->check()) {
        return to_route('dashboard');
    }

    return Inertia::render('auth/login', [
        'canResetPassword' => Features::enabled(Features::resetPasswords()),
        'status' => session('status'),
    ]);
})->name('home');

Route::middleware(['auth'])->group(function () {
    Route::get('dashboard', DashboardController::class)->name('dashboard');
    /*
    |--------------------------------------------------------------------------
    | Surat Masuk
    |--------------------------------------------------------------------------
    */

    // Akses Admin, Sekretariat, dan Pimpinan
    Route::middleware(['role:admin,sekretariat,pimpinan'])->group(function () {

        Route::get('/surat-masuk', [IncomingLetterController::class, 'index'])
            ->name('incoming-letters.index');

        Route::get('/surat-masuk/arsip', [IncomingLetterController::class, 'archiveIndex'])
            ->name('incoming-letters.archive');

        Route::get('/surat-masuk/{id}', [IncomingLetterController::class, 'show'])
            ->whereNumber('id')
            ->name('incoming-letters.show');

        Route::get('/laporan', [ReportController::class, 'index'])
            ->name('reports.index');
    });

    // Akses Admin dan Sekretariat
    Route::middleware(['role:admin,sekretariat'])->group(function () {

        Route::get('/surat-masuk/tambah', [IncomingLetterController::class, 'create'])
            ->name('incoming-letters.create');

        Route::post('/surat-masuk', [IncomingLetterController::class, 'store'])
            ->name('incoming-letters.store');

        Route::post('/surat-masuk/{id}/verifikasi', [IncomingLetterController::class, 'verify'])
            ->whereNumber('id')
            ->name('incoming-letters.verify');

        Route::post('/surat-masuk/{id}/teruskan', [IncomingLetterController::class, 'forward'])
            ->whereNumber('id')
            ->name('incoming-letters.forward');

        Route::patch('/surat-masuk/{id}/status-tindak-lanjut', [IncomingLetterController::class, 'updateFollowUpStatus'])
            ->whereNumber('id')
            ->name('incoming-letters.update-follow-up-status');

        Route::post('/notifikasi-surat/{notification}/resend', [
            IncomingLetterController::class,
            'resendNotification',
        ])
            ->whereNumber('notification')
            ->name('incoming-letters.notifications.resend');

        Route::get('/lampiran-surat/{id}/unduh', [IncomingLetterController::class, 'downloadAttachment'])
            ->whereNumber('id')
            ->name('incoming-letters.attachments.download');

        Route::get('/surat-masuk/export', [IncomingLetterController::class, 'export'])
            ->name('incoming-letters.export');

        Route::get('/laporan/export', [ReportController::class, 'export'])
            ->name('reports.export');
    });

    // Pengelolaan kategori hanya untuk Admin
    Route::middleware(['role:admin'])->group(function () {

        Route::get('/kategori-surat', [LetterCategoryController::class, 'index'])
            ->name('categories.index');

        Route::post('/kategori-surat', [LetterCategoryController::class, 'store'])
            ->name('categories.store');

        Route::put('/kategori-surat/{category}', [LetterCategoryController::class, 'update'])
            ->name('categories.update');

        Route::patch('/kategori-surat/{category}/toggle', [LetterCategoryController::class, 'toggle'])
            ->name('categories.toggle');
    });
    Route::resource('activities', ActivityController::class)->except(['create', 'show', 'edit']);
    Route::post('activities/{activity}/resend', [ActivityController::class, 'resend'])->withTrashed()->name('activities.resend');
    Route::post('activities/{activity}/recipients/{recipient}/resend', [ActivityController::class, 'resend'])->withTrashed()->name('activities.recipients.resend');
    Route::get('activities/create', [ActivityController::class, 'create'])->name('activities.create');
    Route::get('activities/{activity}', [ActivityController::class, 'show'])->name('activities.show');
    Route::get('activities/{activity}/edit', [ActivityController::class, 'edit'])->name('activities.edit');
    Route::get('activities/{activity}/result', [ActivityController::class, 'result'])->name('activities.result');
    Route::resource('employees', EmployeeController::class)->except(['create', 'edit', 'show']);
    Route::post('employees/{employee}/messages', [EmployeeMessageController::class, 'store'])->name('employees.messages.store');
    Route::get('whatsapp-logs', [WhatsappLogController::class, 'index'])->name('whatsapp-logs.index');
});

require __DIR__.'/settings.php';
