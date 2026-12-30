<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Resend, Postmark, AWS, and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'whatsapp_provider' => env('WHATSAPP_PROVIDER', 'log'),
    'admin_whatsapp_number' => env('ADMIN_WHATSAPP_NUMBER', '6282239841198'),

    'agenda_user_email' => env('AGENDA_USER_EMAIL'),
    'agenda_user_password' => env('AGENDA_USER_PASSWORD'),

    'fonnte' => [
        'token' => env('FONNTE_TOKEN'),
        'base_url' => env('FONNTE_BASE_URL', 'https://api.fonnte.com'),
    ],

    'waha' => [
        'url' => env('WAHA_URL', env('WAHA_BASE_URL', 'http://10.10.152.3:3000')),
        'api_key' => env('WAHA_API_KEY'),
        'session' => env('WAHA_SESSION', 'sekretaris'),
        'send_delay_seconds' => (int) env('WAHA_SEND_DELAY_SECONDS', 7),
    ],

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

];
