<?php
// examples/php/send-email.php

$data = json_encode([
    'template' => 'welcome',
    'to' => 'customer@example.com',
    'variables' => [
        'name' => 'John',
        'company_name' => 'Acme Inc'
    ]
]);

$ch = curl_init('https://your-mail-engine.com/api/v1/emails/send');
curl_setopt($ch, CURLOPT_POST, true);
curl_setopt($ch, CURLOPT_POSTFIELDS, $data);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_HTTPHEADER, [
    'Authorization: Bearer sk_live_your_key',
    'Content-Type: application/json'
]);

$response = curl_exec($ch);
curl_close($ch);

echo $response;