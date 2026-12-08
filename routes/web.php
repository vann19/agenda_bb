<?php

use App\Http\Controllers\ActivityController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\EmployeeController;
use App\Http\Controllers\EmployeeMessageController;
use App\Http\Controllers\WhatsappLogController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use Laravel\Fortify\Features;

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
