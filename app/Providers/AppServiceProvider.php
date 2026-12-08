<?php

namespace App\Providers;

use App\Services\WhatsApp\FonnteSender;
use App\Services\WhatsApp\LogSender;
use App\Services\WhatsApp\WahaSender;
use App\Services\WhatsApp\WhatsAppSender;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->bind(WhatsAppSender::class, fn () => match (config('services.whatsapp_provider', env('WHATSAPP_PROVIDER', 'log'))) {
            'fonnte' => new FonnteSender,
            'waha' => new WahaSender,
            default => new LogSender,
        });
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureDefaults();
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    protected function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        Password::defaults(fn (): ?Password => app()->isProduction()
            ? Password::min(12)
                ->mixedCase()
                ->letters()
                ->numbers()
                ->symbols()
                ->uncompromised()
            : null,
        );
    }
}
