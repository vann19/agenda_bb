<?php

namespace App\Services\WhatsApp;

interface WhatsAppSender
{
    public function send(string $nomor, string $pesan): SendResult;
}
