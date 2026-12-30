<?php

namespace App\Services\WhatsApp;

final readonly class SendResult
{
    public function __construct(public bool $successful, public string $response = '') {}
}
